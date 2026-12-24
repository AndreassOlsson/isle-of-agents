// The island on a page: turning it, going closer, the tag over a worker's head, and what a person can do about each.
import * as T from 'three';
import { Island } from './island.js';
import { wordFor } from '../board/figure.js';
import { seasonOf } from '../seasons/when.js';
import { Sound } from './sound.js';
import { SEASONS } from '../seasons/index.js';
const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  esc = (s) => String(s).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt() + ';');
// a status as Linear draws it: a ring that fills up
const RING = (c, part) =>
  `<svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.6" fill="none" stroke="${c}" stroke-width="1.6"/>${part ? `<circle cx="7" cy="7" r="1.9" fill="none" stroke="${c}" stroke-width="3.8" stroke-dasharray="${part * 11.94} 20" transform="rotate(-90 7 7)"/>` : ''}</svg>`;
const ICON = {
  bench: `<svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.6" fill="none" stroke="#a3a7b3" stroke-width="1.6" stroke-dasharray="1.9 1.62"/></svg>`,
  queue: RING('#dcdfe6', 0),
  field: RING('#f0bf3a', 0.5),
  gate: RING('#4cb782', 0.75),
  done: `<svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="6.4" fill="#7683e6"/><path d="M4.2 7.2l2 2 3.7-4" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  camp: `<svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.6" fill="none" stroke="#a3a7b3" stroke-width="1.6"/><path d="M7 4v3.2l2 1.3" fill="none" stroke="#a3a7b3" stroke-width="1.5" stroke-linecap="round"/></svg>`,
};
const icon = (f) => ICON[f.place] || RING('#ff9d45', 0.5),
  wantsYou = (f) => f.place === 'front';
const ago = (f, now) => {
  const m = Math.max(0, Math.round((now - f.updated) / 60000)),
    say = (n, w) => `${n} ${w}${n === 1 ? '' : 's'} ago`;
  return (
    'Last news ' +
    (m < 1
      ? 'just now'
      : m < 60
        ? say(m, 'minute')
        : m < 1440
          ? say(Math.round(m / 60), 'hour')
          : say(Math.round(m / 1440), 'day'))
  );
};
/** Puts the island on a page. board is demo.js or linear.js, onState is called whenever something the page shows has changed. */
export function mountIsland(
  host,
  { board: B, onState = () => {}, season = 'automatic', seasons = SEASONS, clock: today = () => new Date(), behind = () => '' },
) {
  const cv = host.querySelector('canvas'),
    layer = document.createElement('div'),
    card = document.createElement('section');
  layer.className = 'chips';
  layer.setAttribute('aria-hidden', 'true');
  card.className = 'card';
  card.hidden = true;
  card.setAttribute('aria-live', 'polite');
  host.append(layer, card);
  const named = (c) => (c === 'automatic' ? seasonOf(today()) : c),
    sky = (n) => {
      host.dataset.season = n;
    };
  let choice = seasons[season] || season === 'automatic' ? season : 'summer',
    now = seasons[named(choice)] ? named(choice) : 'summer';
  sky(now);
  const make = (was) =>
    Island(cv, { home: B.home, now: B.now, shadow: innerWidth < 700 ? 1024 : 2048, season: seasons[now], was });
  let I = make();
  const V = I.view,
    snd = Sound(seasons[now].sound),
    Y0 = Math.PI / 4,
    HOME = 0.52;
  let ratio = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 2 : 1.7),
    W,
    H,
    day = false,
    k = 1,
    yaw = Y0,
    pitch = HOME,
    zoom = 1,
    z = 1,
    look = [0, 0],
    goal = [0, 0],
    mouse = null,
    chosen = null,
    slow = 0,
    watching = false,
    clock = 0,
    hidden = false; // titles and numbers kept off the picture
  const size = () => {
    W = host.clientWidth;
    H = host.clientHeight;
    I.resize(W, H, ratio);
  };
  addEventListener('resize', size);
  size();
  const figs = () => B.home.figures,
    asks = () => figs().filter(wantsYou),
    state = () =>
      onState({
        asks: asks().length,
        zoomed: zoom > 1.05 || chosen,
        watching,
        sound: snd.on,
        day,
        season: now,
        choice,
        count: figs().length,
        hidden,
      }),
    tag = (id) => I.tags.find((t) => t.f.id === id);

  // ---- hands: one finger or the left button turns, always. Two fingers, or the right button, moves. -----------------
  const ps = new Map();
  let grab = null;
  const far = 34,
    R0 = () => 6.2 * I.K;
  const pt = (e) => {
      const r = cv.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    },
    ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0),
    ground = (x, y) => {
      ray.setFromCamera(new T.Vector2((x / W) * 2 - 1, 1 - (y / H) * 2), I.cam);
      return ray.ray.intersectPlane(plane, new T.Vector3());
    };
  const move = (dx, dy) => {
    const q = (V.dist * 0.35) / H,
      a = dx * q,
      b = (dy * q) / Math.sin(V.pitch),
      c = Math.cos(V.yaw),
      s = Math.sin(V.yaw);
    goal = [cl(goal[0] - a * c - b * s, -R0(), R0()), cl(goal[1] + a * s - b * c, -R0(), R0())];
  };
  const closer = (f, x, y) => {
    const was = zoom;
    zoom = cl(zoom * f, 1, 4.2 * I.K);
    if (zoom === 1) {
      goal = [0, 0];
      return;
    }
    const g = x !== undefined && ground(x, y);
    if (g && zoom > was) {
      const q = 1 - was / zoom;
      goal = [cl(goal[0] + (g.x - goal[0]) * q, -R0(), R0()), cl(goal[1] + (g.z - goal[1]) * q, -R0(), R0())];
    }
  };
  const near = (x, y, reach = 1) => {
    let b = null,
      d = 34 * reach * Math.max(1, zoom * 0.7);
    for (const t of I.tags) {
      const [a, c] = I.screen(t.q),
        e = Math.hypot(a - x, c - y);
      if (e < d) {
        d = e;
        b = t;
      }
    }
    return b;
  };
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('pointerdown', (e) => {
    ps.set(e.pointerId, [e.clientX, e.clientY]);
    cv.setPointerCapture(e.pointerId);
    if (ps.size === 1) grab = { x: e.clientX, y: e.clientY, yaw, pitch, moved: 0, pan: e.button === 2 || e.button === 1 };
    else {
      grab = { two: true, moved: 99 };
      const [a, b] = [...ps.values()];
      grab.d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      grab.m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    }
  });
  cv.addEventListener('pointermove', (e) => {
    mouse = e.pointerType === 'mouse' ? pt(e) : null;
    if (!ps.has(e.pointerId) || !grab) return;
    const o = ps.get(e.pointerId);
    ps.set(e.pointerId, [e.clientX, e.clientY]);
    if (grab.two && ps.size > 1) {
      const [a, b] = [...ps.values()],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]),
        m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      closer(d / grab.d);
      move(m[0] - grab.m[0], m[1] - grab.m[1]);
      grab.d = d;
      grab.m = m;
      state();
      return;
    }
    if (grab.two) return;
    grab.moved = Math.max(grab.moved, Math.hypot(e.clientX - grab.x, e.clientY - grab.y));
    if (grab.moved < 6) return;
    if (grab.pan) return move(e.clientX - o[0], e.clientY - o[1]);
    if (watching) watch(false);
    yaw = grab.yaw - (e.clientX - grab.x) * 0.0062;
    pitch = cl(grab.pitch + (e.clientY - grab.y) * 0.003, 0.16, 1.15);
  });
  const up = (e) => {
    if (ps.has(e.pointerId) && grab && !grab.two && grab.moved < 6 && !grab.pan && e.type === 'pointerup') {
      const t = near(...pt(e), e.pointerType === 'mouse' ? 1 : 1.4);
      choose(t ? t.f.id : null);
    }
    ps.delete(e.pointerId);
    if (!ps.size) grab = null;
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', () => (mouse = null));
  cv.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (watching) watch(false);
      closer(Math.exp(-cl(e.deltaY, -160, 160) * 0.0016), ...pt(e));
      state();
    },
    { passive: false },
  );

  // ---- the card: an issue, and the one or two things there are to do about it ----------------------------------------
  const DO = (f) =>
    B.live
      ? f.url && !hidden
        ? [['Open in Linear', f.url]]
        : []
      : f.ask
        ? f.ask.map((a) => [a, () => settle(f, 'field', `You said: ${a}. Back to work.`)])
        : f.place === 'gate'
          ? [
              ['Approve', () => settle(f, 'done')],
              ['Send back', () => settle(f, 'field', 'Sent back. Trying again.')],
            ]
          : f.place === 'queue' || f.place === 'bench'
            ? [['Start now', () => settle(f, 'field')]]
            : f.place === 'field' && I.isl().figures.find((g) => g.id === f.id)?.pose === 'quiet'
              ? [['Wake up', () => settle(f, 'field', 'Awake again.')]]
              : [];
  function settle(f, place, says) {
    const asked = !!f.ask;
    B.put(f.id, place);
    if (says) f.said = says;
    I.read(B.home);
    draw();
    state();
    if (asked) {
      const more = asks()[0];
      clearTimeout(settle.t);
      settle.t = setTimeout(() => {
        if (chosen === f.id) more ? answer() : choose(null);
      }, 2600);
    }
  }
  let shown = '';
  function draw() {
    const f = chosen && figs().find((f) => f.id === chosen);
    card.hidden = !f;
    if (!f) {
      shown = '';
      return;
    }
    const acts = watching ? [] : DO(f),
      said = [hidden ? '' : f.said, B.live ? ago(f, B.now()) : ''].filter(Boolean),
      key = [f.id, f.status, hidden, said, acts.map((a) => a[0])].join();
    if (key === shown) return;
    shown = key;
    card.innerHTML = `<p class="of">${icon(f)}<b>${hidden ? '' : esc(f.id)}</b><span>${esc(wordFor(f.status))}</span></p><h3>${hidden ? 'Title hidden' : esc(f.title)}</h3>${said.map((s) => `<p>${esc(s)}</p>`).join('')}${acts.length ? `<div class="do">${acts.map(([name, go]) => (typeof go === 'string' ? `<a href="${esc(go)}" target="_blank" rel="noopener">${esc(name)}</a>` : `<button type="button">${esc(name)}</button>`)).join('')}</div>` : ''}`;
    card.querySelectorAll('button').forEach((b, i) => (b.onclick = acts[i][1]));
  }
  function choose(id) {
    chosen = id;
    if (id) B.more?.(id).then(() => id === chosen && draw());
    if (!watching) draw();
    state();
  }
  const fly = (t, near = 2.6) => {
    goal = [t.q.x, t.q.z];
    zoom = Math.max(1.5, (near * I.K) / 1.1);
    pitch = 0.42;
  };
  function answer() {
    watch(false);
    const l = asks();
    if (!l.length) return;
    const i = l.findIndex((f) => f.id === chosen),
      f = l[(i + 1) % l.length],
      t = tag(f.id);
    choose(f.id);
    if (t) fly(t);
    state();
  }
  function add(title) {
    watch(false);
    const id = B.add(title);
    I.read(B.home);
    choose(id);
    snd.play('ladder', 0, 0.5);
    zoom = Math.max(1.35, Math.min(zoom, 1.6));
    goal = [(3.2 * I.K) / 1.5, -1.6];
    state();
    return id;
  }

  // ---- watch: stay close to one worker, then the next, the way a camera crew would -----------------------------------
  const WANT = ['field', 'front', 'field', 'done', 'quiet', 'field', 'gate', 'field', 'camp', 'done', 'queue', 'bench', 'door'];
  let shot = 0,
    till = 0,
    who = null;
  const follow = (t) => {
    let c = who && tag(who);
    if (!c || t > till) {
      for (let n = 0; n < WANT.length; n++) {
        const a = WANT[shot++ % WANT.length],
          l = I.tags.filter((x) => (a === 'quiet' ? x.f.pose === 'quiet' : x.f.area === a && x.f.pose !== 'quiet'));
        if (l.length) {
          c = l[(shot * 7) % l.length];
          break;
        }
      }
      if (!c) return;
      who = chosen = c.f.id;
      till = t + 7.4;
      zoom = I.K * (c.f.area === 'field' ? 2.9 : 3.1);
      yaw =
        c.f.area === 'field'
          ? (c.yaw ?? Y0) + (shot % 2 ? 1.25 : -1.25)
          : c.f.area === 'gate'
            ? Y0 + 0.5
            : Y0 + (shot % 2 ? -0.42 : 0.36);
      pitch = 0.34;
      draw();
    }
    goal = [c.q.x, c.q.z];
    yaw += 0.0006;
  };
  function watch(v = !watching) {
    if (v === watching) return;
    watching = v;
    who = null;
    till = 0;
    shown = '';
    host.classList.toggle('watching', v);
    if (!v) {
      zoom = 1;
      goal = [0, 0];
      yaw = Y0;
      pitch = HOME;
      chosen = null;
    }
    draw();
    state();
  }

  // ---- a tag over the head: Linear's ring, the number, the status. Always on the ones who want something ---------------
  const pool = [];
  function chips() {
    const close = z / I.K > 1.05,
      hov = mouse && !grab ? near(...mouse) : null,
      few = asks().length < 5, // more than that, and only the number fits
      L = [];
    for (const t of I.tags) {
      const f = t.f.f,
        his = wantsYou(f),
        me = f.id === chosen || t === hov;
      if (!(his || me || close || (f.place === 'gate' && t.f.i === 0))) continue;
      const [x, y] = I.screen(t.p);
      if (x < -60 || y < 0 || x > W + 60 || y > H + 20) continue;
      L.push([t, f, x, y, me || (his && few), me]);
    }
    L.sort((a, b) => b[5] - a[5] || wantsYou(b[1]) - wantsYou(a[1]) || b[3] - a[3]);
    if (L.length > (close ? 46 : 20)) L.length = close ? 46 : 20;
    const put = [];
    L.forEach(([t, f, x, y, wide, me], i) => {
      const e = pool[i] || (pool[i] = layer.appendChild(document.createElement('div'))),
        key = f.id + f.status + wide + me + hidden;
      if (e.dataset.k !== key) {
        e.dataset.k = key;
        e.className = 'chip' + (wantsYou(f) ? ' his' : '');
        e.innerHTML = `${icon(f)}${hidden ? '' : `<b>${esc(f.id)}</b>`}${wide || hidden || f.place === 'gate' ? `<span>${me && !hidden ? esc(f.title) : esc(wordFor(f.status))}</span>` : ''}`;
        e.w = 0;
      }
      e.w ||= e.offsetWidth;
      e.hidden = false;
      const X = cl(x - e.w / 2, 8, W - e.w - 8);
      let Y = y - 30;
      for (let n = 0; n < 4; n++) {
        const o = put.find((q) => X < q[0] + q[2] + 4 && X + e.w + 4 > q[0] && Math.abs(Y - q[1]) < 25);
        if (!o) break;
        Y = o[1] - 26;
      }
      put.push([X, Y, e.w]);
      e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`;
      e.style.zIndex = me ? 2 : 1;
    });
    for (let i = L.length; i < pool.length; i++) pool[i].hidden = true;
    if (mouse) cv.style.cursor = grab ? 'grabbing' : hov ? 'pointer' : 'grab';
  }

  function aim() {
    const a = W / H;
    V.dist = (I.K * (a > 1.25 ? 41 : a > 0.85 ? 51 / a : 47 * Math.min(1.35, 0.62 / a))) / z;
    const s = Math.min(1, (z - 1) / 1.2);
    V.pitch += (pitch - V.pitch) * 0.14;
    V.x = look[0];
    V.z = look[1];
    V.y = -0.9 * I.K * (1 - s) + (watching ? 0.85 : 0.3) * s;
  }
  const settleIn = () => {
      z = zoom;
      look = [...goal];
      V.yaw = yaw;
      V.pitch = pitch;
      k = day ? 0 : 1;
      I.night(k);
      aim();
    },
    at = (t) => {
      clock = t;
      settleIn();
      I.frame(t, true);
      if (watching) {
        follow(t);
        settleIn();
      }
      I.frame(t);
      chips();
      draw();
    };
  const heard = (kind, q, n) => {
    if (!snd.on) return;
    const [x] = I.screen(q),
      d = Math.hypot(q.x - look[0], q.z - look[1]) / I.K,
      close = 1 / (1 + d * d * 0.1 * (z - 1));
    snd.event(
      kind,
      cl((x / W) * 2 - 1, -1, 1) * 0.8,
      close * Math.min(1.5, 0.75 + (0.22 * z) / I.K),
      n,
      I.tags.filter((t) => t.f.pose === 'work').length,
    );
  };
  I.on = heard;
  // the time of year: one of the seasons by name, or 'automatic', which asks the calendar, now and at every new day
  function setSeason(c) {
    choice = c;
    const n = seasons[named(c)] ? named(c) : 'summer';
    if (n !== now) {
      const away = sweep(),
        was = I;
      now = n;
      I = make(was);
      I.on = heard;
      I.night(k);
      size();
      I.frame(clock);
      was.dispose();
      snd.use(seasons[n].sound);
      sky(n);
      if (!running) at(clock);
      away?.();
    }
    state();
    return n;
  }
  // It comes over the island like weather: the last picture of the old season lies on top and is drawn off from the left.
  // The picture is taken before the new island is built, so the moment that takes is not seen. A hand on the island ends it.
  // behind: what the page has behind the island, as a CSS background, so that the sky goes with the rest.
  let veil = null;
  function sweep() {
    veil?.remove();
    veil = null;
    if (!running || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    const v = (veil = document.createElement('canvas')),
      hand = new AbortController(),
      done = () => {
        hand.abort();
        v.remove();
        if (veil === v) veil = null;
      };
    v.width = cv.width;
    v.height = cv.height;
    v.setAttribute('aria-hidden', 'true');
    v.className = 'veil';
    I.frame(clock);
    v.getContext('2d').drawImage(cv, 0, 0);
    const mask = 'linear-gradient(98deg, transparent 39%, #000 61%) 100% 0 / 300% 100% no-repeat';
    v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;';
    v.style.background = behind();
    v.style.webkitMask = mask;
    v.style.mask = mask;
    cv.after(v);
    return () => {
      v.animate(
        [
          { maskPosition: '100% 0', webkitMaskPosition: '100% 0' },
          { maskPosition: '0% 0', webkitMaskPosition: '0% 0' },
        ],
        { duration: 1500, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' },
      ).onfinish = done;
      const quick = () => (v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).onfinish = done);
      for (const e of ['pointerdown', 'wheel']) cv.addEventListener(e, quick, { once: true, passive: true, signal: hand.signal });
    };
  }
  // a page left open meets the new season by itself, also one that stands still
  const turned = () => {
    if (choice === 'automatic' && named(choice) !== now && !document.hidden) setSeason(choice);
  };
  setInterval(turned, 5000);
  document.addEventListener('visibilitychange', turned);
  let running = false,
    last = 0,
    t0 = performance.now(),
    next = 6;
  function loop(n) {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    const t = (n - t0) / 1000,
      dt = Math.min(0.1, t - last);
    if (dt > 0.034) {
      if (++slow > 40 && ratio > 0.8) {
        ratio *= 0.8;
        slow = 0;
        size();
      }
    } else slow = Math.max(0, slow - 1);
    last = clock = t;
    z *= Math.pow(zoom / z, Math.min(1, dt * 4));
    look = look.map((v, i) => v + (goal[i] - v) * Math.min(1, dt * 4));
    V.yaw += (yaw - V.yaw) * Math.min(1, dt * 10);
    k += ((day ? 0 : 1) - k) * Math.min(1, dt * 2.2);
    I.night(k);
    if (watching) follow(t);
    aim();
    snd.run();
    if (t > next) {
      I.read(B.tick(chosen));
      next = t + 4.5;
      state();
    }
    I.frame(t);
    chips();
    draw();
  }
  document.addEventListener('visibilitychange', () => snd.hush(document.hidden));
  setTimeout(state);
  return {
    get I() {
      return I;
    },
    get season() {
      return { choice, now, today: named('automatic') };
    },
    setSeason,
    B,
    snd,
    at,
    snap: (draw) => {
      I.frame(clock);
      draw(cv);
    },
    size,
    choose,
    answer,
    add,
    watch,
    /** Titles and issue numbers off the picture, for a screenshot. */
    hide: (v = !hidden) => {
      hidden = v;
      shown = '';
      draw();
      state();
    },
    light: () => {
      day = !day;
      state();
      return day;
    },
    sound: () => snd.toggle().then(state),
    home: () => {
      watch(false);
      zoom = 1;
      goal = [0, 0];
      yaw = Y0;
      pitch = HOME;
      choose(null);
    },
    run: () => {
      running = true;
      requestAnimationFrame(loop);
    },
    set: (o) => {
      if (o.zoom) zoom = o.zoom;
      if (o.yaw !== undefined) yaw = o.yaw;
      if (o.pitch !== undefined) pitch = o.pitch;
      if (o.goal) goal = o.goal;
      if (o.day !== undefined) day = o.day;
      if (o.chosen !== undefined) choose(o.chosen);
      for (let i = 0; i < (o.ticks || 0); i++) I.read(B.tick());
      state();
    },
    cut: () => {
      till = 0;
    },
    info: () => ({ zoom, z, yaw, pitch, goal, chosen, watching, asks: asks().length }),
  };
}
