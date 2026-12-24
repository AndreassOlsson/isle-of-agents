// A real board, straight from Linear to this browser. It only ever asks (there is not one mutation in here), and it asks again
// every refreshSeconds while the page is in view.
import config from '../../island.config.js';
import { header } from './auth.js';
import { placeOf } from './figure.js';

export async function ask(query, variables = {}) {
  const r = await fetch('https://api.linear.app/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: await header() },
    body: JSON.stringify({ query, variables }),
  });
  const d = await r.json().catch(() => ({})),
    code = d.errors?.[0]?.extensions?.code;
  if (r.status === 429 || code === 'RATELIMITED')
    throw Object.assign(new Error('Linear asks us to slow down.'), { wait: Number(r.headers.get('Retry-After')) || 120 });
  if (r.status === 401 || code === 'AUTHENTICATION_ERROR')
    throw Object.assign(new Error('Linear does not accept that key.'), { auth: true });
  if (d.errors) throw new Error('Linear says: ' + (d.errors[0].extensions?.userPresentableMessage || d.errors[0].message));
  if (!r.ok) throw new Error('Linear cannot be reached right now.');
  return d.data;
}

const FIELDS = `nodes { id identifier title url updatedAt
  state { name type } labels(first: 8) { nodes { name } } assignee { displayName } delegate { displayName } }`;
const BOARD = `query Board($started: IssueFilter, $unstarted: IssueFilter, $backlog: IssueFilter, $completed: IssueFilter, $a: Int, $b: Int, $c: Int, $d: Int) {
  started: issues(first: $a, orderBy: updatedAt, filter: $started) { ${FIELDS} }
  unstarted: issues(first: $b, orderBy: updatedAt, filter: $unstarted) { ${FIELDS} }
  backlog: issues(first: $c, orderBy: updatedAt, filter: $backlog) { ${FIELDS} }
  completed: issues(first: $d, orderBy: updatedAt, filter: $completed) { ${FIELDS} }
}`;
// Linear knows by itself when one of its agents waits for an answer
const WAITING = `query Waiting { agentSessions(first: 50) { nodes { status issue { id } } } }`;
const LAST = `query Last($id: String!) { issue(id: $id) { comments(first: 1) { nodes { body } } } }`;

/** Who this is and which teams there are, the first thing asked. */
export async function whoami() {
  const d = await ask(`query { viewer { name } organization { name } teams(first: 100) { nodes { id key name } } }`);
  return {
    name: d.viewer.name,
    workspace: d.organization.name,
    teams: d.teams.nodes.sort((a, b) => a.name.localeCompare(b.name)),
  };
}

/** The board, read once before this returns. team: a team's id, or null for all. onChange(error) is called after every read. */
export async function Linear({ team = null, onChange = () => {} } = {}) {
  const home = { figures: [] },
    byId = new Map(),
    agents = new Set(config.agentLabels.map((l) => l.toLowerCase())),
    { only, atMost } = config;
  let sessions = true;

  async function read() {
    const midnight = new Date();
    midnight.setHours(0, 0, 0, 0);
    const which = (more) => ({
      ...more,
      ...(team && { team: { id: { eq: team } } }),
      ...(only.label && { labels: { some: { name: { eqIgnoreCase: only.label } } } }),
      ...(only.agentsOnly && {
        or: [
          { delegate: { null: false } },
          ...config.agentLabels.map((l) => ({ labels: { some: { name: { eqIgnoreCase: l } } } })),
        ],
      }),
    });
    const [d, w] = await Promise.all([
      ask(BOARD, {
        started: which({ state: { type: { eq: 'started' } } }),
        unstarted: which({ state: { type: { eq: 'unstarted' } } }),
        backlog: which({ state: { type: { in: ['backlog', 'triage'] } } }),
        completed: which({ completedAt: { gte: midnight.toISOString() } }),
        a: atMost.started,
        b: atMost.unstarted,
        c: atMost.backlog,
        d: atMost.completed,
      }),
      sessions ? ask(WAITING).catch(() => (sessions = false)) : false,
    ]);
    const waiting = new Set(
        (w ? w.agentSessions.nodes : []).filter((s) => s.status === 'awaitingInput' && s.issue).map((s) => s.issue.id),
      ),
      seen = new Set(),
      figures = [];
    for (const i of [d.started, d.unstarted, d.backlog, d.completed].flatMap((l) => l.nodes)) {
      const labels = i.labels.nodes.map((l) => l.name),
        open = i.state.type !== 'completed',
        place = open && waiting.has(i.id) ? 'front' : placeOf(i.state, labels);
      if (!place || seen.has(i.id)) continue;
      seen.add(i.id);
      const f = byId.get(i.id) || {},
        agent = !!i.delegate || labels.some((l) => agents.has(l.toLowerCase())),
        who = i.delegate?.displayName || i.assignee?.displayName,
        updated = Date.parse(i.updatedAt);
      if (f.updated !== updated) f.last = null; // something was said or done: ask again when somebody looks
      Object.assign(f, {
        id: i.identifier,
        uuid: i.id,
        title: i.title,
        url: i.url,
        status: i.state.name,
        place,
        agent,
        updated,
        quietAfter: agent ? config.quietAfter.agents : config.quietAfter.people,
        who: who ? `${who} has it.` : 'Nobody has it yet.',
      });
      f.said = f.last || f.who;
      byId.set(i.id, f);
      figures.push(f);
    }
    for (const id of byId.keys()) if (!seen.has(id)) byId.delete(id);
    home.figures = figures;
  }

  await read();
  let due = config.refreshSeconds,
    at = Date.now(),
    busy = false;
  const stop = setInterval(async () => {
    if (busy || document.hidden || Date.now() - at < due * 1000) return;
    busy = true;
    try {
      await read();
      due = config.refreshSeconds;
      onChange(null);
    } catch (e) {
      due = e.wait || Math.min(600, due * 2); // slower and slower while it does not work
      if (e.auth) clearInterval(stop);
      onChange(e);
    }
    at = Date.now();
    busy = false;
  }, 1000);

  return {
    live: true,
    home,
    now: () => Date.now(),
    tick: () => home, // the island picks up here what read() has found since last time
    /** The latest comment, asked for when somebody looks at a worker. */
    async more(id) {
      const f = home.figures.find((f) => f.id === id);
      if (!f || f.last) return;
      const d = await ask(LAST, { id: f.uuid }).catch(() => null),
        plain = (d?.issue?.comments.nodes[0]?.body || '')
          .replace(/```[\s\S]*?```/g, ' ')
          .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
          .replace(/[*_`#>|]/g, '')
          .replace(/\s+/g, ' ')
          .trim();
      if (plain) f.said = f.last = plain.length > 180 ? plain.slice(0, 180).replace(/\s\S*$/, '') + ' …' : plain;
    },
  };
}
