// What the island knows about an issue. Both boards (demo.js and linear.js) make these, and nothing else is read:
//
//   id        what is written over the head, 'ENG-123'
//   title     the issue's title
//   place     where it stands, one of PLACES
//   status    the status in your own words
//   agent     true when an agent has it (a hard hat), false for a person (a cap)
//   updated   when it last changed, in milliseconds
//   quietAfter  minutes without news before a worker sits down
//   said      a sentence for the card
//   url       where it opens, if it is a real one
//   ask       demo only: the answers one can give
import config from '../../island.config.js';

export const PLACES = ['bench', 'queue', 'field', 'camp', 'gate', 'front', 'door', 'done'];

const low = (o) => new Map(Object.entries(o).map(([k, v]) => [k.toLowerCase(), v]));
const STATUSES = low(config.statuses),
  LABELS = low(config.labels),
  WORDS = low(config.words);

for (const [k, v] of [...STATUSES, ...LABELS, ...config.guess, ...Object.entries(config.byType)])
  if (v !== null && !PLACES.includes(v))
    console.error(`island.config.js: "${k}" points to "${v}", which is not a place. The places are ${PLACES.join(', ')}.`);

const guessed = new Set();
/** Where an issue stands, from its status and labels. null: not on the island. */
export function placeOf({ name, type }, labels = []) {
  for (const l of labels) if (LABELS.has(l.toLowerCase())) return LABELS.get(l.toLowerCase());
  if (STATUSES.has(name.toLowerCase())) return STATUSES.get(name.toLowerCase());
  if (!guessed.has(name)) {
    guessed.add(name);
    console.info(`"${name}" is not in island.config.js, so the island guesses where it belongs.`);
  }
  if (type === 'started') for (const [pattern, place] of config.guess) if (pattern.test(name)) return place;
  return config.byType[type] ?? null;
}

/** 'waiting-for-action-from-human' reads better as 'Waiting for action from human'. */
export function wordFor(status) {
  const w = WORDS.get(status.toLowerCase()) ?? status.replaceAll('-', ' ').trim();
  return w ? w[0].toUpperCase() + w.slice(1) : '';
}
