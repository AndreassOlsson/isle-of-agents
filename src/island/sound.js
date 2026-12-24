// What the mine sounds like, all of it made here: every worker has a voice, shouts on their own blow, and hits their own
// rock. Nobody keeps time perfectly, so a few are a work gang and forty are a stand. Off until somebody turns it on.
const FS = 32000,
  { sin, cos, exp, min, max, random, PI, floor, tanh, pow } = Math,
  TAU = 2 * PI,
  rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const mix = (a, b, t) => a + (b - a) * t,
  at = (l, u) => {
    const x = u * (l.length - 1),
      i = min(l.length - 2, floor(x));
    return mix(l[i], l[i + 1], x - i);
  };
// a shout: a throat that opens and shuts, and a mouth (four resonances) round it. A mouth shape is [F1, F2, F3, F4].
const O = [560, 900, 2450, 3300],
  I_ = [330, 2050, 2700, 3500],
  E_ = [560, 1700, 2500, 3400],
  U = [380, 760, 2300, 3200],
  WIDE = [90, 110, 160, 220],
  LOUD = [1, 0.75, 0.34, 0.16];
function voice({ f, len, pitch, mouths, size = 1, seed = 1, rough = 0.3, h = 0.06, tail = 0.12 }) {
  const n = floor(len * FS),
    out = new Float32Array(n),
    R = rnd(seed * 7919 + 13),
    y1 = [0, 0, 0, 0],
    y2 = [0, 0, 0, 0];
  let p = 0,
    was = 0,
    jit = 1,
    k = 0,
    amp = 1;
  for (let i = 0; i < n; i++) {
    const u = i / n,
      t = i / FS,
      f0 = f * at(pitch, u) * (1 + 0.012 * sin(TAU * 5.4 * t)) * jit;
    p += f0 / FS;
    if (p >= 1) {
      p -= 1;
      k++;
      jit = 1 + (R() - 0.5) * 0.035;
      amp = 1 - rough * (k % 2) * (0.5 + 0.5 * R());
    }
    const flow = p < 0.42 ? 0.5 * (1 - cos((PI * p) / 0.42)) : p < 0.62 ? cos(((PI / 2) * (p - 0.42)) / 0.2) : 0,
      buzz = (flow - was) * 9 * amp;
    was = flow;
    const air = (R() - 0.5) * (t < h ? 1.6 : 0.16),
      env = min(1, t / 0.025) * min(1, (len - t) / tail),
      src = buzz * min(1, max(0, (t - h * 0.6) / 0.03)) + air;
    const m = u * (mouths.length - 1),
      a = mouths[min(mouths.length - 1, floor(m))],
      b = mouths[min(mouths.length - 1, floor(m) + 1)],
      q = m - floor(m);
    let s = 0;
    for (let j = 0; j < 4; j++) {
      const F = mix(a[j], b[j], q) * size,
        r = exp((-PI * WIDE[j]) / FS),
        c = 2 * r * cos((TAU * F) / FS),
        g = (1 - r) * 5.5,
        y = g * src + c * y1[j] - r * r * y2[j];
      y2[j] = y1[j];
      y1[j] = y;
      s += y * LOUD[j] * (j % 2 ? -1 : 1);
    }
    out[i] = tanh(s * 1.5) * env;
  }
  return level(out, 0.5);
}
const level = (x, to) => {
  let m = 0;
  for (const v of x) m = max(m, Math.abs(v));
  if (m) for (let i = 0; i < x.length; i++) x[i] *= to / m;
  return x;
};
// steel on rock: a crack, the ring of the head, the thud in the ground, and what falls off after
function blow(seed) {
  const n = floor(0.75 * FS),
    out = new Float32Array(n),
    R = rnd(seed * 331 + 7),
    tune = 0.86 + 0.3 * R(),
    ring = [
      [1720, 0.1, 0.2],
      [2870, 0.07, 0.14],
      [4310, 0.05, 0.09],
      [640, 0.16, 0.05],
      [1130, 0.12, 0.06],
    ].map(([f, g, d]) => [f * tune * (0.97 + 0.06 * R()), g, d * (0.8 + 0.5 * R()), R() * 6]),
    bits = Array.from({ length: 7 }, () => [0.06 + 0.5 * R() * R(), 900 + 2600 * R(), 0.03 + 0.1 * R()]);
  let l = 0;
  for (let i = 0; i < n; i++) {
    const t = i / FS,
      w = R() - 0.5;
    l += (w - l) * 0.35;
    let s =
      l * 2.4 * exp(-t / 0.016) +
      l * 0.7 * exp(-t / 0.07) +
      0.85 * sin(TAU * (46 * t + 2.1 * (1 - exp(-t / 0.035)))) * exp(-t / 0.1);
    for (const [f, g, d, a] of ring) s += g * sin(TAU * f * t + a) * exp(-t / d);
    for (const [a, f, g] of bits) if (t > a) s += g * sin(TAU * f * (t - a)) * exp(-(t - a) / 0.012);
    out[i] = tanh(s * 1.3);
  }
  return level(out, 0.7);
}
const thud = (seed, f = 70, d = 0.09) => {
  const n = floor(0.3 * FS),
    out = new Float32Array(n),
    R = rnd(seed + 3);
  let l = 0;
  for (let i = 0; i < n; i++) {
    const t = i / FS;
    l += (R() - 0.5 - l) * 0.12;
    out[i] = sin(TAU * (f * t + 0.8 * (1 - exp(-t / 0.02)))) * exp(-t / d) + l * 2 * exp(-t / 0.03);
  }
  return level(out, 0.5);
};
const clink = (seed) => {
  const n = floor(0.5 * FS),
    out = new Float32Array(n),
    R = rnd(seed + 77),
    k = 0.92 + 0.16 * R();
  for (let i = 0; i < n; i++) {
    const t = i / FS;
    let s = 0;
    for (const [f, g, d] of [
      [2240, 0.5, 0.09],
      [3510, 0.4, 0.06],
      [5230, 0.25, 0.04],
      [830, 0.3, 0.03],
    ])
      for (const o of [0, 0.035]) if (t > o) s += g * sin(TAU * f * k * (t - o)) * exp(-(t - o) / d);
    out[i] = s;
  }
  return level(out, 0.4);
};
const many = (list, len, seed, spread) => {
  const out = new Float32Array(floor(len * FS)),
    R = rnd(seed);
  for (let k = 0; k < 44; k++) {
    const v = list[k % list.length],
      o = floor(max(0, (R() + R() - 1) * spread + spread) * FS),
      g = 0.5 + 0.5 * R(),
      rate = 0.93 + 0.14 * R();
    for (let i = 0; i + o < out.length && i * rate < v.length - 1; i++) {
      const x = i * rate,
        j = floor(x);
      out[i + o] += g * mix(v[j], v[j + 1], x - j);
    }
  }
  return level(out, 0.6);
};

export function Mine(ctx) {
  const buf = (x) => {
      const b = ctx.createBuffer(1, x.length, FS);
      b.copyToChannel(x, 0);
      return b;
    },
    G = (v, to) => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(to);
      return g;
    };
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -3;
  lim.ratio.value = 20;
  lim.attack.value = 0.001;
  lim.release.value = 0.08;
  lim.connect(ctx.destination);
  const out = G(0.56, lim),
    press = ctx.createDynamicsCompressor();
  press.threshold.value = -16;
  press.ratio.value = 5;
  press.attack.value = 0.004;
  press.release.value = 0.22;
  press.connect(out);
  const dry = G(0.8, press),
    room = ctx.createConvolver(),
    wet = G(0.42, press);
  room.connect(wet);
  {
    const n = floor(1.9 * ctx.sampleRate),
      b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (const c of [0, 1]) {
      const d = b.getChannelData(c),
        R = rnd(91 + c);
      let l = 0;
      for (let i = 0; i < n; i++) {
        const t = i / ctx.sampleRate;
        l += (R() - 0.5 - l) * mix(0.55, 0.1, min(1, t));
        d[i] = l * exp(-t / 0.42) * min(1, t / 0.012);
      }
      for (const [t, g] of [
        [0.071, 0.5],
        [0.113, 0.36],
        [0.167, 0.28],
        [0.241, 0.2],
      ])
        d[floor((t + c * 0.006) * ctx.sampleRate)] += g * 0.5;
    }
    room.buffer = b;
  }
  const ho = [],
    heave = [];
  for (let i = 0; i < 12; i++) {
    const f = 98 * pow(2, (i / 11) * 1.15),
      size = 0.92 + 0.02 * (i % 7) + i * 0.006;
    ho.push(
      voice({
        f,
        len: 0.46 + 0.03 * (i % 4),
        pitch: [1.5, 1.62, 1.35, 0.95],
        mouths: [O, O, O, U],
        size,
        seed: i + 1,
        rough: 0.25 + 0.05 * (i % 5),
      }),
    );
    heave.push(
      voice({
        f,
        len: 0.62 + 0.04 * (i % 3),
        pitch: [0.98, 1.08, 1.25, 1.42],
        mouths: [E_, I_, I_, E_],
        size,
        seed: i + 40,
        rough: 0.45,
        h: 0.09,
        tail: 0.2,
      }),
    );
  }
  const crowd = { hit: buf(many(ho, 1.5, 5, 0.11)), heave: buf(many(heave, 1.5, 9, 0.13)) },
    S = {
      hit: ho.map(buf),
      heave: heave.map(buf),
      rock: Array.from({ length: 8 }, (_, i) => buf(blow(i + 1))),
      land: [0, 1, 2].map((i) => buf(thud(i, 62 + i * 9))),
      clink: [0, 1, 2].map((i) => buf(clink(i))),
      knock: [0, 1].map((i) => buf(thud(i + 9, 190 + 60 * i, 0.035))),
    };
  // the fire, and a bit of wind
  {
    const n = 7 * FS,
      x = new Float32Array(n),
      R = rnd(17);
    let l = 0;
    for (let i = 0; i < n; i++) {
      l += (R() - 0.5 - l) * 0.012;
      x[i] = l * (1.1 + 0.7 * sin((TAU * i) / n) + 0.4 * sin((TAU * 3 * i) / n));
    }
    for (let k = 0; k < 60; k++) {
      const o = floor(R() * (n - 900)),
        g = 0.15 * R() * R();
      for (let i = 0; i < 900; i++) x[o + i] += (R() - 0.5) * g * exp(-i / 90);
    }
    const s = ctx.createBufferSource();
    s.buffer = buf(x);
    s.loop = true;
    s.connect(G(0.3, press));
    s.start();
  }
  const last = { hit: -9, heave: -9 };
  function play(b, pan, gain, when, rate = 1) {
    const s = ctx.createBufferSource(),
      p = ctx.createStereoPanner();
    s.buffer = b;
    s.playbackRate.value = rate;
    p.pan.value = pan;
    const g = G(gain, p);
    s.connect(g);
    p.connect(dry);
    p.connect(room);
    s.start(when);
  }
  return {
    out,
    play: (k, pan = 0, gain = 0.5) => {
      if (k === 'ladder') for (let i = 0; i < 4; i++) play(S.knock[i % 2], 0.5, gain, ctx.currentTime + i * 0.17);
    },
    /** kind: heave, hit, land, clink. n: how many are digging. Each is a little quieter in a crowd, and the crowd is louder. */
    event(kind, pan, gain, id, n, when = ctx.currentTime) {
      const i = floor(Math.abs(id * 97.3)),
        g = gain * pow(max(1, n), -0.3),
        v = i % 12,
        r = 0.97 + 0.06 * (((i * 7) % 11) / 11);
      if (kind === 'hit') {
        play(S.rock[i % 8], pan, g * 1.2, when, r);
        play(S.hit[v], pan, g * 0.5, when + 0.015, r);
      } else if (kind === 'heave') play(S.heave[v], pan, g * 0.4, when, r);
      else if (kind === 'land') play(S.land[i % 3], pan, g * 0.5, when, r);
      else if (kind === 'clink') play(S.clink[i % 3], pan, gain * 0.16, when, r);
      if (n > 5 && last[kind] !== undefined && when - last[kind] > 2) {
        last[kind] = when;
        play(crowd[kind], 0, min(1, (n - 5) / 34) * (kind === 'hit' ? 0.85 : 0.42), when + 0.1);
      }
    },
  };
}
/** The switch: nothing is made or heard before the first press. What it plays is the season's (docs/SEASONS.md); a change of
    season lets the old one fade and brings the new one up under it, if it was on. Whatever a season connects to the
    destination passes one gain of ours, which stands at exactly 1 but for those moments. */
export function Sound(make = Mine) {
  let ctx = null,
    m = null,
    vol = null;
  const start = (soft) => {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    vol = ctx.createGain();
    vol.connect(ctx.destination);
    Object.defineProperty(ctx, 'destination', { value: vol });
    if (soft) vol.gain.value = 0;
    m = make(ctx);
    if (soft) {
      const t = ctx.currentTime;
      vol.gain.setValueAtTime(0, t);
      vol.gain.linearRampToValueAtTime(1, t + 1.4);
    }
  };
  const fade = (c, v) => {
    const t = c.currentTime;
    v.gain.cancelScheduledValues(t);
    v.gain.setValueAtTime(v.gain.value, t);
    v.gain.linearRampToValueAtTime(0, t + 0.7);
    setTimeout(() => c.close(), 1000);
  };
  const s = {
    on: false,
    async toggle() {
      s.on = !s.on;
      if (s.on && !ctx) start();
      if (s.on) await ctx.resume();
      else await ctx.suspend();
      return s.on;
    },
    use(next = Mine) {
      if (next === make) return;
      make = next;
      const old = ctx,
        v = vol;
      ctx = m = vol = null;
      if (old) s.on ? fade(old, v) : old.close();
      if (s.on) start(true);
    },
    run() {
      if (s.on && ctx?.state === 'running') m.run?.(ctx.currentTime, ctx.currentTime + 0.6);
    }, // music, laid out a little ahead
    hush(h) {
      if (ctx && s.on) h ? ctx.suspend() : ctx.resume();
    },
    event(...a) {
      if (s.on) m.event(...a);
    },
    play(...a) {
      if (s.on) m.play(...a);
    },
    get ctx() {
      return ctx;
    },
    get mine() {
      return m;
    },
  };
  return s;
}
