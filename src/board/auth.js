// Getting at a board, read only. Two ways in: "Continue with Linear" (OAuth with PKCE, needs a client id and no secret), or a
// personal API key. Either stays in this browser: for the tab, or on the computer if one asks for that. There is no server.
import config from '../../island.config.js';

const KEY = 'isle-of-agents.linear',
  PENDING = 'isle-of-agents.pending',
  TOKEN = 'https://api.linear.app/oauth/token',
  here = () => location.origin + location.pathname;

const stores = () => {
  try {
    return [sessionStorage, localStorage];
  } catch {
    return []; // a frame without rights to storage
  }
};
const read = () => {
  for (const s of stores())
    try {
      const v = JSON.parse(s.getItem(KEY));
      if (v?.token) return v;
    } catch {}
  return null;
};
let auth = read();
const save = (v) => {
  auth = v;
  const [tab, computer] = stores();
  tab?.removeItem(KEY);
  computer?.removeItem(KEY);
  if (v) (v.keep ? computer : tab)?.setItem(KEY, JSON.stringify(v));
};

export const connected = () => !!auth;
export const canSignIn = () => !!config.linearClientId;
export const useKey = (key, keep) => save({ kind: 'key', token: key.trim(), keep });
export function disconnect() {
  const was = auth;
  save(null);
  if (was?.kind === 'oauth')
    // hand the token back as well, and do not mind if that fails
    fetch('https://api.linear.app/oauth/revoke', {
      method: 'POST',
      keepalive: true,
      headers: { Authorization: `Bearer ${was.token}` },
    }).catch(() => {});
}

const text = (bytes) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
const random = () => text(crypto.getRandomValues(new Uint8Array(32)));

/** Off to Linear to be asked whether this page may read. */
export async function signIn(keep) {
  const verifier = random(),
    state = random(),
    challenge = text(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
  sessionStorage.setItem(PENDING, JSON.stringify({ verifier, state, keep }));
  location.assign(
    'https://linear.app/oauth/authorize?' +
      new URLSearchParams({
        client_id: config.linearClientId,
        redirect_uri: here(),
        response_type: 'code',
        scope: 'read',
        state,
        code_challenge: challenge,
        code_challenge_method: 'S256',
        prompt: 'consent',
      }),
  );
}

async function token(body, keep) {
  const r = await fetch(TOKEN, { method: 'POST', body: new URLSearchParams({ client_id: config.linearClientId, ...body }) }),
    d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token)
    throw Object.assign(new Error('Linear did not let us in. Try connecting again.'), { auth: r.status < 500 });
  save({ kind: 'oauth', token: d.access_token, refresh: d.refresh_token, until: Date.now() + (d.expires_in - 300) * 1000, keep });
}

/** Back from Linear: there is a code in the address to be exchanged. */
export async function finishSignIn() {
  const q = new URLSearchParams(location.search);
  if (!q.has('state') || !(q.has('code') || q.has('error'))) return;
  history.replaceState(null, '', here());
  let pending = null;
  try {
    pending = JSON.parse(sessionStorage.getItem(PENDING));
    sessionStorage.removeItem(PENDING);
  } catch {}
  if (q.has('error')) throw new Error('Linear says the connection was not approved.');
  if (!pending || pending.state !== q.get('state')) throw new Error('That sign-in did not start here. Try connecting again.');
  await token(
    { grant_type: 'authorization_code', code: q.get('code'), redirect_uri: here(), code_verifier: pending.verifier },
    pending.keep,
  );
}

let renewing = null;
export async function header() {
  if (auth?.kind === 'oauth' && auth.until < Date.now())
    await (renewing ||= token({ grant_type: 'refresh_token', refresh_token: auth.refresh }, auth.keep).finally(
      () => (renewing = null),
    ));
  if (!auth) throw Object.assign(new Error('Not connected.'), { auth: true });
  return auth.kind === 'oauth' ? `Bearer ${auth.token}` : auth.token;
}
