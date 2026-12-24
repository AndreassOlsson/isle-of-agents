// What Halloween sounds like, all of it made here. The mine had throats and mouths; these are the same men, dead: slow,
// breathy, a long way down, and they answer each other. Wind in something hollow under it. Nothing comes suddenly: whatever
// has a voice swells, and what is struck is soft. For somebody who has it on while he works.
import { rand } from './things.js';
import { isGhost } from './bodies.js';
const FS = 32000,
  { sin, cos, exp, min, max, PI, floor, tanh, pow, abs } = Math,
  TAU = 2 * PI,
  rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const mix = (a, b, t) => a + (b - a) * t,
  at = (l, u) => {
    const x = u * (l.length - 1),
      i = min(l.length - 2, floor(x));
    return mix(l[i], l[i + 1], x - i);
  };
const level = (x, to) => {
  let m = 0;
  for (const v of x) m = max(m, abs(v));
  if (m) for (let i = 0; i < x.length; i++) x[i] *= to / m;
  return x;
};
const O = [470, 800, 2350, 3200],
  A = [640, 1050, 2400, 3300],
  U = [330, 680, 2200, 3100],
  M = [250, 900, 2100, 3000],
  E = [430, 1650, 2400, 3300],
  I = [300, 2000, 2650, 3400],
  WIDE = [80, 100, 160, 220],
  LOUD = [1, 0.7, 0.22, 0.1];
// a throat and a mouth, from the mine (sound.js there), with more air in it and a slower shake
function throat({
  f,
  len,
  pitch,
  mouths,
  size = 1,
  seed = 1,
  rough = 0.3,
  air = 0.3,
  shake = [4.2, 0.02],
  up = 0.3,
  down = 0.5,
  hum = 1,
}) {
  const n = floor(len * FS),
    out = new Float32Array(n),
    R = rnd(seed * 7919 + 13),
    y1 = [0, 0, 0, 0],
    y2 = [0, 0, 0, 0];
  let p = 0,
    was = 0,
    jit = 1,
    k = 0,
    amp = 1,
    soft = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n,
      t = i / FS,
      f0 = f * at(pitch, u) * (1 + shake[1] * min(1, t / 0.6) * sin(TAU * shake[0] * t)) * jit;
    p += f0 / FS;
    if (p >= 1) {
      p -= 1;
      k++;
      jit = 1 + (R() - 0.5) * 0.03;
      amp = 1 - rough * (k % 2) * (0.4 + 0.6 * R());
    }
    const flow = p < 0.42 ? 0.5 * (1 - cos((PI * p) / 0.42)) : p < 0.62 ? cos(((PI / 2) * (p - 0.42)) / 0.2) : 0,
      buzz = (flow - was) * 9 * amp * hum * (150 / max(90, f0)) ** 0.4;
    was = flow;
    const env = pow(min(1, t / up), 1.5) * pow(min(1, (len - t) / down), 1.3),
      src = buzz + (R() - 0.5) * air;
    const m = u * (mouths.length - 1),
      a = mouths[min(mouths.length - 1, floor(m))],
      b = mouths[min(mouths.length - 1, floor(m) + 1)],
      q = m - floor(m);
    let s = 0;
    for (let j = 0; j < 4; j++) {
      const F = mix(a[j], b[j], q) * size,
        r = exp((-PI * WIDE[j]) / FS),
        c = 2 * r * cos((TAU * F) / FS),
        y = (1 - r) * 5.5 * src + c * y1[j] - r * r * y2[j];
      y2[j] = y1[j];
      y1[j] = y;
      s += y * LOUD[j] * (j % 2 ? -1 : 1);
    }
    soft += (tanh(s * 1.3) - soft) * 0.5;
    out[i] = soft * env;
  }
  return level(out, 0.5);
}
const make = (len, f, to = 0.5) => {
  const n = floor(len * FS),
    x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = f(i / FS, i);
  return level(x, to);
};
// air through something hollow: noise that rings at a pitch, and the pitch wanders
function hollow(len, notes, seed, wide = 26) {
  const R = rnd(seed),
    n = floor(len * FS);
  let a1 = 0,
    a2 = 0,
    l = 0;
  return make(len, (t, i) => {
    const f = at(notes, i / n) * (1 + 0.012 * sin(TAU * 0.7 * t)),
      r = exp((-PI * wide) / FS),
      c = 2 * r * cos((TAU * f) / FS),
      y = (R() - 0.5) * 0.02 + c * a1 - r * r * a2;
    a2 = a1;
    a1 = y;
    l += (R() - 0.5 - l) * 0.02;
    return y + l * 0.4;
  });
}
const stab = (s) => {
  const R = rnd(s * 31 + 5);
  let l = 0,
    h = 0;
  return make(
    0.42,
    (t) => {
      const w = R() - 0.5;
      l += (w - l) * 0.16;
      h += (w - h) * 0.5;
      const wet = min(1, t / 0.004);
      return (
        wet *
        (l * 3.2 * exp(-t / 0.05) +
          (h - l) * 0.5 * exp(-t / 0.018) +
          0.8 * sin(TAU * (62 * t + 1.6 * (1 - exp(-t / 0.03)))) * exp(-t / 0.085) +
          l * 2 * exp(-pow((t - 0.13) / 0.035, 2)))
      );
    },
    0.5,
  );
}; // in it goes, and something wet
const saw = (s) => {
  const R = rnd(s * 57 + 3),
    tone = 900 + 500 * R();
  let l = 0,
    b = 0,
    q = 0;
  return make(
    0.3,
    (t) => {
      const w = R() - 0.5,
        env = pow(sin(PI * min(1, t / 0.3)), 1.4),
        tooth = 0.55 + 0.45 * sin(TAU * (38 + 30 * t) * t);
      l += ((w - l) * tone) / 5200;
      b += (l - b) * 0.06;
      q += (l - b - q) * 0.6;
      return q * env * tooth;
    },
    0.4,
  );
}; // a stroke through rind
const pop = (s) => {
  const R = rnd(s * 11 + 7),
    bits = Array.from({ length: 9 }, () => [0.1 + 0.55 * R(), 1500 + 1900 * R()]);
  let l = 0;
  return make(
    0.85,
    (t) => {
      l += (R() - 0.5 - l) * 0.3;
      let y =
        0.9 * sin(TAU * (150 * t + 5 * (1 - exp(-t / 0.045)))) * exp(-t / 0.06) * min(1, t / 0.006) + l * 0.7 * exp(-t / 0.03);
      for (const [a, f] of bits) if (t > a) y += 0.1 * sin(TAU * f * (t - a)) * exp(-(t - a) / 0.011);
      return y;
    },
    0.5,
  );
}; // a cork, and candy on the ground
const flop = (s) => {
  const R = rnd(s + 3);
  let l = 0;
  return make(0.35, (t) => {
    l += (R() - 0.5 - l) * 0.08;
    return min(1, t / 0.005) * (sin(TAU * (58 * t + 0.7 * (1 - exp(-t / 0.02)))) * exp(-t / 0.09) + l * 3 * exp(-t / 0.05));
  });
};
const ratchet = (s) => {
  const R = rnd(s * 17),
    k = 6;
  return make(
    0.62,
    (t) => {
      let y = 0;
      for (let i = 0; i < k; i++) {
        const a = 0.03 + i * 0.088 + 0.01 * sin(i * 5 + s);
        if (t > a)
          y +=
            (0.4 + 0.1 * i) * sin(TAU * (520 + 70 * i) * (t - a)) * exp(-(t - a) / 0.01) +
            0.3 * sin(TAU * 240 * (t - a)) * exp(-(t - a) / 0.02);
      }
      return y + (R() - 0.5) * 0.02;
    },
    0.4,
  );
}; // an arm goes on with a thread, it turns out
const creak = (s, len = 1.5) => {
  const R = rnd(s * 23 + 1);
  let ph = 0,
    a1 = 0,
    a2 = 0,
    b1 = 0,
    b2 = 0;
  return make(
    len,
    (t) => {
      const u = t / len,
        rate = 26 + 48 * sin(PI * u) * (1 + 0.3 * sin(u * 11 + s));
      ph += rate / FS;
      let k = 0;
      if (ph > 1) {
        ph -= 1;
        k = 0.6 + 0.4 * R();
      }
      const f = (q, w, y1, y2) => {
          const r = exp((-PI * w) / FS);
          return k + 2 * r * cos((TAU * q) / FS) * y1 - r * r * y2;
        },
        y = f(410 + 130 * u, 60, a1, a2),
        z = f(980 + 220 * u, 90, b1, b2);
      a2 = a1;
      a1 = y;
      b2 = b1;
      b1 = z;
      return (y + z * 0.5) * pow(sin(PI * u), 0.8);
    },
    0.4,
  );
};
const chain = (s) => {
  const R = rnd(s * 41 + 9),
    l = [];
  for (let i = 0, a = 0.05; i < 13; i++) {
    l.push([a, 1300 + 1500 * R(), 0.25 + 0.5 * R()]);
    a += 0.05 + 0.13 * R();
  }
  return make(
    1.9,
    (t) => {
      let y = 0;
      for (const [a, f, g] of l)
        if (t > a) {
          const d = t - a,
            e = min(1, d / 0.003);
          y +=
            g *
            e *
            (sin(TAU * f * d) * exp(-d / 0.045) +
              0.5 * sin(TAU * f * 1.51 * d) * exp(-d / 0.03) +
              0.3 * sin(TAU * f * 2.34 * d) * exp(-d / 0.02));
        }
      return y;
    },
    0.4,
  );
};
const wood = (s) => {
  const R = rnd(s + 9);
  let l = 0;
  return make(
    0.22,
    (t) => {
      l += (R() - 0.5 - l) * 0.2;
      return (
        min(1, t / 0.003) *
        (sin(TAU * (210 + 40 * s) * t) * exp(-t / 0.03) +
          0.4 * sin(TAU * (530 + 60 * s) * t) * exp(-t / 0.015) +
          l * exp(-t / 0.01))
      );
    },
    0.4,
  );
};
function giggle(seed, f) {
  const x = new Float32Array(floor(1.5 * FS));
  for (let i = 0, a = 0.02; i < 6; i++) {
    const v = throat({
        f: f * (1.16 - 0.055 * i),
        len: 0.17,
        pitch: [1, 1.13, 0.88],
        mouths: [I, E],
        size: 1.22,
        seed: seed + i,
        rough: 0.1,
        air: 0.5,
        up: 0.05,
        down: 0.1,
      }),
      o = floor(a * FS),
      g = i === 0 ? 0.7 : 1 - i * 0.11;
    for (let j = 0; j < v.length && o + j < x.length; j++) x[o + j] += v[j] * g;
    a += 0.155 + 0.012 * i;
  }
  return level(x, 0.4);
}

/** when in a pumpkin something is heard. Both kinds of worker pass every mark, and each only makes a sound at its own */
export const BEATS = [
  ['stab', 0.17],
  ['pass', 0.19],
  ['saw', 0.225],
  ['saw', 0.28],
  ['slip', 0.33],
  ['saw', 0.335],
  ['saw', 0.39],
  ['strain', 0.455],
  ['hop', 0.54],
  ['pop', 0.557],
  ['hop', 0.64],
  ['flop', 0.665],
  ['hop', 0.74],
  ['out', 0.775],
  ['screw', 0.845],
];
const GHOSTLY = { pass: 1, slip: 1, hop: 1, out: 1 };

export function Ghouls(ctx) {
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
  lim.threshold.value = -10;
  lim.ratio.value = 14;
  lim.attack.value = 0.003;
  lim.release.value = 0.2;
  lim.connect(ctx.destination);
  const out = G(0.62, lim),
    dry = G(0.62, out),
    room = ctx.createConvolver(),
    wet = G(0.62, out);
  room.connect(wet);
  {
    const n = floor(3.4 * ctx.sampleRate),
      b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (const c of [0, 1]) {
      const d = b.getChannelData(c),
        R = rnd(191 + c);
      let l = 0;
      for (let i = 0; i < n; i++) {
        const t = i / ctx.sampleRate;
        l += (R() - 0.5 - l) * mix(0.42, 0.06, min(1, t / 1.6));
        d[i] = l * exp(-t / 0.85) * min(1, t / 0.03);
      }
    }
    room.buffer = b;
  } // a vault, and a big one
  const Rn = rnd(4242),
    many = (n, f) => Array.from({ length: n }, (_, i) => buf(f(i))),
    S = {
      moan: many(9, (i) => {
        const f = [73, 82, 87, 98, 110, 123, 131, 147, 165][i];
        return throat({
          f,
          len: 2.3 + 0.28 * (i % 4),
          pitch: [
            [0.86, 1.06, 1.0, 0.8],
            [0.95, 1.0, 1.19, 1.12, 0.84],
            [1.12, 1.0, 0.94, 0.75],
          ][i % 3],
          mouths: [
            [M, O, A, O, U],
            [U, O, O, M],
            [M, U, O, A, U],
          ][i % 3],
          size: 0.86 + 0.03 * (i % 5),
          seed: i + 1,
          rough: 0.5,
          air: 0.35,
          up: 0.7,
          down: 1.1,
        });
      }),
      boo: many(5, (i) =>
        throat({
          f: 262 * [1, 1.122, 1.335, 0.891, 1.498][i],
          len: 2.4 + 0.3 * (i % 3),
          pitch: [0.92, 1.05, 1.06, 0.98, 0.78],
          mouths: [U, U, O, U],
          size: 1.12,
          seed: i + 60,
          rough: 0,
          air: 0.9,
          hum: 0.5,
          shake: [4.8, 0.028],
          up: 0.8,
          down: 1.2,
        }),
      ),
      groan: many(5, (i) =>
        throat({
          f: 84 + 11 * i,
          len: 0.78,
          pitch: [0.9, 1.08, 1.22, 1.3],
          mouths: [M, E, E],
          size: 0.9 + 0.03 * i,
          seed: i + 20,
          rough: 0.6,
          up: 0.16,
          down: 0.25,
        }),
      ),
      yelp: many(4, (i) =>
        throat({
          f: 128 + 22 * i,
          len: 0.5,
          pitch: [1.25, 1.4, 1.05, 0.8],
          mouths: [O, A, U],
          size: 0.95 + 0.04 * i,
          seed: i + 30,
          rough: 0.35,
          up: 0.07,
          down: 0.3,
        }),
      ),
      giggle: many(3, (i) => giggle(i * 9 + 100, 330 + 45 * i)),
      howl: many(2, (i) =>
        throat({
          f: 294 - 34 * i,
          len: 4.2,
          pitch: [0.62, 0.86, 1.12, 1.16, 1.15, 1.08, 0.8],
          mouths: [U, O, O, U, U],
          size: 1.0,
          seed: 90 + i,
          rough: 0,
          air: 0.5,
          hum: 0.8,
          shake: [3.6, 0.012],
          up: 0.9,
          down: 1.6,
        }),
      ),
      whiff: many(3, (i) =>
        hollow(0.7, [300 + 60 * i, 620 + 70 * i, 380], i + 7, 160).map((v, j, x) => v * sin((PI * j) / x.length)),
      ),
      stab: many(5, stab),
      saw: many(6, saw),
      pop: many(4, pop),
      flop: many(3, flop),
      screw: many(3, (i) => ratchet(i + 1)),
      creak: many(3, (i) => creak(i + 1, 1.2 + 0.4 * i)),
      chain: many(3, chain),
      wood: many(3, wood),
    };
  // the wind: two of them, of different length, so that they never meet twice in the same place
  for (const [len, notes, seed, g, pan] of [
    [13, [174, 196, 165, 220, 185, 174], 5, 0.2, -0.4],
    [17.3, [262, 247, 311, 233, 294, 262], 8, 0.11, 0.5],
  ]) {
    const x = hollow(len, notes, seed, 20),
      n = x.length,
      f = floor(1.2 * FS);
    for (let i = 0; i < n; i++) x[i] *= 0.45 + 0.55 * pow(sin(((PI * i) / n) * 2 + seed), 2);
    const y = x.slice(0, n - f);
    for (let i = 0; i < f; i++) y[i] = x[i] * (i / f) + x[n - f + i] * (1 - i / f);
    const s = ctx.createBufferSource(),
      p = ctx.createStereoPanner();
    s.buffer = buf(y);
    s.loop = true;
    p.pan.value = pan;
    s.connect(p);
    p.connect(G(g, out));
    s.start();
  }
  function play(b, pan, gain, when, rate = 1, far = 0.5) {
    const s = ctx.createBufferSource(),
      p = ctx.createStereoPanner();
    s.buffer = b;
    s.playbackRate.value = rate;
    p.pan.value = max(-1, min(1, pan));
    const g = G(gain, p);
    s.connect(g);
    const d = G(1 - far, dry),
      w = G(0.35 + far, room);
    p.connect(d);
    p.connect(w);
    s.start(max(0, when));
    s.onended = () => {
      for (const x of [s, p, g, d, w]) x.disconnect();
    };
  }
  const any = (l) => l[floor(Rn() * l.length)],
    due = {},
    last = {};
  // what goes on by itself. A moan, and after a while somebody answers from over there, a little higher or lower
  const HAPPENS = {
    moan: [
      1.2,
      8,
      13,
      (w) => {
        const i = floor(Rn() * 7),
          side = Rn() > 0.5 ? 1 : -1,
          ghost = Rn() > 0.62;
        play(ghost ? any(S.boo) : S.moan[i], side * 0.55, ghost ? 0.17 : 0.36, w, 1, 0.7);
        play(S.moan[min(8, i + 1 + floor(Rn() * 2))], -side * 0.6, 0.27, w + 2.3 + Rn() * 1.2, 1, 0.8);
        if (Rn() > 0.5) play(ghost ? S.moan[i] : any(S.boo), side * 0.15, ghost ? 0.2 : 0.13, w + 4.9 + Rn(), 1, 0.9);
      },
    ],
    howl: [
      16,
      38,
      75,
      (w) => {
        play(S.howl[0], -0.7, 0.13, w, 1, 1);
        if (Rn() > 0.4) play(S.howl[1], 0.7, 0.08, w + 3.1, 1, 1);
      },
    ],
    chain: [6.5, 19, 42, (w) => play(any(S.chain), Rn() * 1.4 - 0.7, 0.055, w, 0.85 + 0.2 * Rn(), 0.8)],
    creak: [10.5, 17, 36, (w) => play(any(S.creak), Rn() * 1.2 - 0.6, 0.09, w, 0.8 + 0.3 * Rn(), 0.7)],
    giggle: [20, 34, 80, (w) => play(any(S.giggle), Rn() > 0.5 ? 0.7 : -0.7, 0.09, w, 0.95 + 0.1 * Rn(), 0.85)],
  };
  return {
    out,
    run(from, to) {
      for (const [k, [first, a, b, go]] of Object.entries(HAPPENS)) {
        due[k] ??= from + first;
        if (due[k] < from - 3) due[k] = from + Rn() * a;
        if (due[k] < to) {
          go(max(from, due[k]));
          due[k] += a + (b - a) * Rn();
        }
      }
    },
    play(kind, pan = 0, gain = 0.5) {
      if (kind === 'ladder') {
        for (let i = 0; i < 4; i++) play(S.wood[i % 3], 0.5, gain * 0.5, ctx.currentTime + i * 0.2, 0.9, 0.4);
        play(S.groan[2], 0.5, gain * 0.4, ctx.currentTime + 0.85, 1, 0.5);
      }
    }, // somebody comes up from under
    /** one worker did something. A crowd is no louder than a few: each gets quieter, and what has just been heard is skipped */
    event(kind, pan, gain, id, n = 1, when = ctx.currentTime) {
      if (kind === 'clink') return play(S.wood[2], pan, gain * 0.1, when, 1.7, 0.4);
      const g = isGhost(id);
      if (!!GHOSTLY[kind] !== g) return;
      const i = floor(abs(id * 97.3)),
        q = gain * pow(max(1, n), -0.35),
        r = 0.92 + 0.16 * rand(id, 9),
        p = (l) => l[i % l.length];
      if (n > 14 && last[kind] !== undefined && when - last[kind] < 0.12 && when >= last[kind]) return;
      last[kind] = when;
      if (kind === 'stab') play(p(S.stab), pan, q * 0.62, when, r, 0.3);
      else if (kind === 'saw') play(S.saw[floor(Rn() * 6)], pan, q * 0.3, when, r, 0.25);
      else if (kind === 'strain') play(p(S.groan), pan, q * 0.4, when, r, 0.4);
      else if (kind === 'pop') {
        play(p(S.pop), pan, q * 0.55, when, r, 0.4);
        play(p(S.yelp), pan, q * 0.26, when + 0.05, r, 0.5);
      } else if (kind === 'flop') play(p(S.flop), pan, q * 0.55, when, r, 0.3);
      else if (kind === 'screw') play(p(S.screw), pan, q * 0.26, when, r, 0.3);
      else if (kind === 'pass') play(p(S.whiff), pan, q * 0.22, when, r, 0.5);
      else if (kind === 'slip') {
        play(p(S.whiff), pan, q * 0.24, when, 1.3 * r, 0.5);
        if (Rn() > 0.45) play(p(S.giggle), pan, q * 0.2, when + 0.45, r, 0.6);
      } else if (kind === 'hop') play(p(S.flop), pan, q * 0.28, when, 1.5 * r, 0.3);
      else if (kind === 'out') {
        play(p(S.pop), pan, q * 0.18, when, 0.8, 0.5);
        play(p(S.boo), pan, q * 0.22, when + 0.1, 1.06, 0.7);
      }
    },
  };
}
