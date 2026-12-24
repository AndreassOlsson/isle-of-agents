// The page round the island: the bar at the bottom, the way in to one's own board, and what may stand in the address:
//   ?season=winter   one season, whatever the day       ?on=2027-04-04   as if it were that day
//   ?n=60 or 110     a larger crew in the demo          #held            stands still, for a picture
import '@fontsource-variable/familjen-grotesk';
import './style.css';
import config from '../island.config.js';
import { mountIsland } from './island/stage.js';
import { SEASONS } from './seasons/index.js';
import { seasonMenu, remembered } from './seasons/menu.js';
import { Demo } from './board/demo.js';
import { Linear, whoami } from './board/linear.js';
import * as auth from './board/auth.js';
import { counting, countVisitor } from './visitors.js';

const $ = (s) => document.querySelector(s),
  query = new URLSearchParams(location.search),
  held = location.hash === '#held',
  calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
  TEAM = 'isle-of-agents.team';
const keep = {
  get: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
};

// ---- which board ---------------------------------------------------------------------------------------------------
let trouble = null,
  me = null;
async function board() {
  await auth.finishSignIn();
  if (!auth.connected()) return null;
  document.body.classList.add('waiting');
  me = await whoami();
  const wanted = keep.get(TEAM),
    team = config.only.team
      ? me.teams.find((t) => t.key.toLowerCase() === config.only.team.toLowerCase())
      : me.teams.find((t) => t.id === wanted);
  me.team = team;
  return Linear({
    team: team?.id,
    onChange: (e) => say(e && (e.auth ? 'Linear signed you out. Connect again to go on.' : e.message)),
  });
}
const say = (text) => {
  $('#trouble').textContent = text || '';
  $('#trouble').hidden = !text;
};
const live = await board().catch((e) => {
  if (e.auth) auth.disconnect();
  me = null;
  trouble = e.message;
  return null;
});
document.body.classList.remove('waiting');
document.body.classList.toggle('live', !!live);
if (!auth.connected()) countVisitor();

// ---- the island ----------------------------------------------------------------------------------------------------
const sky = (n) => {
  for (const w of ['night', 'day']) document.body.style.setProperty('--' + w, SEASONS[n].sky?.[w] || '');
};
const picked =
  query.get('season') === 'automatic' || Object.hasOwn(SEASONS, query.get('season') || '') ? query.get('season') : null;
let menu = () => {};
const S = mountIsland($('#stage'), {
  board: live || Demo(+query.get('n') || 0),
  season: picked || remembered(SEASONS, config.season),
  clock: () => new Date(query.get('on') ? query.get('on') + 'T12:00' : Date.now()),
  behind: () => getComputedStyle(document.body, document.body.classList.contains('day') ? '::after' : '::before').backgroundImage,
  onState: (s) => {
    sky(s.season);
    menu();
    const busy = s.watching || s.zoomed;
    $('#answer').hidden = !s.asks || s.watching;
    $('#answer i').textContent = s.asks;
    $('#new').hidden = !!live || s.watching;
    $('#watch').setAttribute('aria-pressed', s.watching);
    $('#watch').setAttribute('aria-label', s.watching ? 'Stop watching' : 'Watch');
    $('#watch span').textContent = s.watching ? 'Stop watching' : 'Watch';
    $('#watch').hidden = !s.watching && !!s.zoomed;
    $('#back').hidden = s.watching || !s.zoomed;
    $('#sound').setAttribute('aria-pressed', s.sound);
    $('#hide').checked = s.hidden;
    document.body.classList.toggle('day', s.day);
    document.body.classList.toggle('busy', !!busy);
    $('#empty').hidden = s.count > 0;
  },
});
menu = seasonMenu($('#season'), S, SEASONS);
Object.assign(window, { island: S }); // for you and your agent, in the console

// ---- the bar -------------------------------------------------------------------------------------------------------
const show = () => (held || calm) && S.at(3.3);
const form = (open) => {
  $('#form').hidden = !open;
  $('#acts').style.display = open ? 'none' : 'contents';
  if (open) $('#title').focus();
  else {
    $('#title').value = '';
    $('#new').focus();
  }
};
const on = (id, fn) =>
  ($(id).onclick = () => {
    fn();
    show();
  });
if (live) $('#answer span').textContent = 'Needs you';
on('#answer', S.answer);
on('#watch', () => S.watch());
on('#back', S.home);
on('#light', S.light);
$('#new').onclick = () => form(true);
$('#sound').onclick = () => S.sound();
$('#form').onsubmit = (e) => {
  e.preventDefault();
  const t = $('#title').value.trim();
  if (t) S.add(t[0].toUpperCase() + t.slice(1));
  form(false);
  show();
};
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || $('#connect').open || $('#account').open) return;
  $('#form').hidden ? S.home() : form(false);
});

// ---- one's own board -----------------------------------------------------------------------------------------------
document.title = live
  ? `${me.team?.name || me.workspace}, ${config.name}`
  : `${config.name}: your Linear board, as a little island`;
$('#by').textContent = live ? `${config.name} by ${config.by.name}` : `Made by ${config.by.name}`;
$('#by').href = config.by.link;
$('#name').textContent = live ? me.team?.name || me.workspace : config.name;
for (const a of document.querySelectorAll('[data-repo]')) a.href = config.repo + (a.dataset.repo || '');
$('#open').textContent = live ? 'Your board' : 'Connect your Linear';
$('#open').onclick = () => $(live ? '#account' : '#connect').showModal();
for (const d of document.querySelectorAll('dialog'))
  d.addEventListener('click', (e) => (e.target === d || e.target.closest('[data-close]')) && d.close()); // a press beside it closes it
if (live) {
  $('#who').textContent = `${me.workspace}, read by ${me.name}. This page can only look.`;
  const pick = $('#team');
  pick.append(new Option('All teams', ''), ...me.teams.map((t) => new Option(t.name, t.id, false, t.id === me.team?.id)));
  pick.disabled = !!config.only.team;
  pick.onchange = () => {
    keep.set(TEAM, pick.value);
    location.reload();
  };
  $('#leave').onclick = () => {
    auth.disconnect();
    location.reload();
  };
} else {
  $('#counted').hidden = !counting();
  $('#signin').hidden = !auth.canSignIn();
  $('#bykey').open = !auth.canSignIn();
  $('#signin').onclick = () => auth.signIn($('#remember').checked);
  $('#keyform').onsubmit = async (e) => {
    e.preventDefault();
    const go = $('#keyform button'),
      wrong = $('#wrong');
    wrong.textContent = '';
    go.disabled = true;
    auth.useKey($('#key').value, $('#remember').checked);
    try {
      await whoami();
      location.assign(location.pathname);
    } catch (e) {
      auth.disconnect();
      wrong.textContent = e.message;
      go.disabled = false;
    }
  };
}
$('#hide').onchange = (e) => {
  S.hide(e.target.checked);
  show();
};
if (trouble) {
  $('#wrong').textContent = trouble;
  $('#connect').showModal();
}

if (held || calm) {
  S.at(3.3);
  if (calm)
    for (const e of ['pointermove', 'pointerup', 'wheel', 'resize']) addEventListener(e, () => requestAnimationFrame(show));
  if (calm && live) setInterval(() => (S.I.read(S.B.tick()), show()), 5000);
} else S.run();
