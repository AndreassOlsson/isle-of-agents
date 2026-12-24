// What Christmas sounds like, all of it made here. Under it wind over snow and iron on stone. Now and then a piano begins the
// Carol of the Bells, strings come in below it, and it goes again. The tune is Shchedryk by Mykola Leontovych (1916).
import { ROUND } from './kinds.js';
const FS = 32000,
  { sin, exp, min, max, abs, floor, sqrt, PI, pow, random } = Math,
  TAU = 2 * PI,
  BAR = ROUND / 4,
  rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647,
  hz = (n) => 440 * pow(2, (n - 69) / 12);
const make = (len, f, to = 0.6) => {
  const n = floor(len * FS),
    x = new Float32Array(n);
  let m = 0;
  for (let i = 0; i < n; i++) {
    x[i] = f(i / FS) * min(1, (len - i / FS) / 0.03);
    m = max(m, abs(x[i]));
  }
  for (let i = 0; i < n; i++) x[i] *= to / m;
  return x;
};

// ---- the carol, in G minor. Four notes a bar, over and over, and everything else moves underneath them ----------------
const FIGURE = [0, 1 / 3, 1 / 2, 2 / 3], // where in the bar they fall: long, short, short, long
  TOP = [70, 69, 70, 67], // B flat, A, B flat, G
  LEAD = [69, 67, 69, 66]; // the same figure over the chord that wants to go home
// a line of four bars: the bass, the chord over it, and the figure
const HOME = [
    [43, [58, 62, 67], TOP],
    [41, [58, 62, 65], TOP],
    [39, [58, 63, 67], TOP],
    [38, [57, 62, 67], TOP],
  ],
  AWAY = [
    [36, [60, 63, 67], [75, 74, 75, 72]],
    [43, [58, 62, 67], TOP],
    [39, [58, 63, 67], TOP],
    [38, [57, 60, 66], LEAD],
  ];
/** how a line is played: [which, piano, piano an octave up, a third below, strings, bass, drum, sleigh bells], 0 to 1 each */
const PLAY = {
  alone: [HOME, 0.5, 0, 0, 0, 0, 0, 0],
  low: [HOME, 0.55, 0, 0, 0.35, 0.45, 0, 0],
  two: [HOME, 0.62, 0, 0.4, 0.5, 0.55, 0, 0],
  turn: [AWAY, 0.7, 0.2, 0.3, 0.65, 0.65, 0.3, 0.2],
  full: [HOME, 0.9, 0.55, 0.45, 0.95, 0.9, 0.8, 0.45],
  high: [AWAY, 0.95, 0.65, 0.4, 1, 1, 1, 0.5],
  last: [HOME, 0.42, 0, 0, 0.3, 0.35, 0, 0],
};
const VISITS = [
  ['alone', 'low', 'two', 'turn', 'full', 'high', 'low', 'last'],
  ['low', 'two', 'turn', 'two', 'last'],
  ['alone', 'two', 'full', 'high', 'full', 'high', 'two', 'last'],
];

export function Carol(ctx, visits = VISITS) {
  const buf = (x) => {
      const b = ctx.createBuffer(1, x.length, FS);
      b.copyToChannel(x, 0);
      return b;
    },
    G_ = (v, to) => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(to);
      return g;
    };
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -6;
  lim.ratio.value = 12;
  lim.attack.value = 0.003;
  lim.release.value = 0.16;
  lim.connect(ctx.destination);
  const out = G_(1, lim),
    dry = G_(0.8, out),
    room = ctx.createConvolver();
  room.connect(G_(0.5, out));
  const music = [G_(1, dry), G_(0.8, room)],
    work = [G_(0.7, dry), G_(0.4, room)];
  {
    // a hall: long, and dark at the end of it
    const n = floor(3 * ctx.sampleRate),
      b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (const c of [0, 1]) {
      const d = b.getChannelData(c),
        R = rnd(37 + c);
      let l = 0;
      for (let i = 0; i < n; i++) {
        const t = i / ctx.sampleRate;
        l += (R() - 0.5 - l) * (0.5 - 0.4 * min(1, t));
        d[i] = l * exp(-t / 0.7) * min(1, t / 0.02);
      }
    }
    room.buffer = b;
  }
  const noise = (s) => {
    const R = rnd(s * 991 + 5);
    return () => R() - 0.5;
  };
  // a felt piano: a soft hammer, and strings that are never quite in tune with themselves
  const key = (m) => {
    const f = hz(m),
      N = noise(m),
      long = 1.5 * pow(220 / f, 0.4),
      P = [1, 2, 3, 4, 5, 6].map((n) => [
        n * f * sqrt(1 + 0.0004 * n * n),
        pow(n, -1.5) * (n === 1 ? 1 : 0.8),
        long / (0.6 + 0.4 * n),
      ]);
    let l = 0;
    return make(min(3, 0.6 + 2 * long), (t) => {
      let s = 0;
      for (const [g, a, d] of P) if (g < 9000) s += a * exp(-t / d) * (sin(TAU * g * t) + 0.5 * sin(TAU * g * 1.0012 * t + 1));
      l += (N() - l) * 0.12;
      return (s + 1.6 * l * exp(-t / 0.012)) * min(1, t / 0.004);
    });
  };
  // bowed, dark, long enough for a bar and what hangs over
  const bow = (m) => {
    const f = hz(m),
      P = [];
    for (let n = 1; n * f < 5200 && n < 15; n++) P.push([n, exp((-n * f) / 1500) / pow(n, 0.7)]);
    return make(2.2, (t) => {
      const v = t + (0.0009 * sin(TAU * 5.1 * t + m) * min(1, t * 2)) / TAU;
      let s = 0;
      for (const [n, a] of P) s += a * sin(TAU * n * f * v + n * n);
      return s;
    });
  };
  const skin = (f, d, s) => {
    const N = noise(s);
    let l = 0;
    return make(1.4, (t) => {
      l += (N() - l) * 0.1;
      return (
        sin(TAU * (f * t + 0.5 * (1 - exp(-t / 0.03)))) * exp(-t / d) +
        0.35 * sin(TAU * f * 1.5 * t) * exp(-t / (d * 0.6)) +
        0.9 * l * exp(-t / 0.03)
      );
    });
  };
  const jing = (seed) => {
    const R = rnd(seed * 77 + 3),
      P = Array.from({ length: 26 }, () => [3000 + 4200 * R(), R() * 0.04, 0.03 + 0.05 * R(), R() * 6]);
    return make(0.3, (t) => {
      let s = 0;
      for (const [f, o, d, a] of P) if (t > o) s += sin(TAU * f * (t - o) + a) * exp(-(t - o) / d);
      return s;
    });
  };
  // iron on stone, tuned to the carol: a thud, a short ring, and grit
  const pick = (f, s) => {
    const N = noise(s);
    let l = 0;
    return make(0.6, (t) => {
      l += (N() - l) * 0.35;
      return (
        sin(TAU * (92 * t + 0.6 * (1 - exp(-t / 0.014)))) * exp(-t / 0.07) +
        0.2 * sin(TAU * f * t) * exp(-t / 0.13) +
        0.1 * sin(TAU * f * 2.76 * t) * exp(-t / 0.05) +
        1.3 * l * exp(-t / 0.018)
      );
    });
  };
  const thud = (s) => {
    const N = noise(s);
    let l = 0;
    return make(0.3, (t) => {
      l += (N() - l) * 0.15;
      return sin(TAU * 64 * t) * exp(-t / 0.05) + 1.5 * l * exp(-t / 0.04);
    });
  };
  const S = {
      hit: [784, 587, 784, 932].map((f, i) => buf(pick(f, i + 3))),
      land: [0, 1].map((i) => buf(thud(i + 30))),
      clink: [0, 1].map((i) => buf(make(0.4, (t) => sin(TAU * (1568 + 390 * i) * t) * exp(-t / 0.07)))),
      jing: [0, 1, 2].map((i) => buf(jing(i + 1))),
      drum: { 43: buf(skin(98, 0.45, 6)), 38: buf(skin(73.4, 0.5, 7)) },
    },
    made = new Map(),
    note = (how, m) => {
      const k = (how === key ? 'k' : 'b') + m;
      if (!made.has(k)) made.set(k, buf(how(m)));
      return made.get(k);
    };
  // the notes are made one at a time in the pauses, so that turning the sound on does not stop the page
  const todo = [];
  for (const L of [HOME, AWAY])
    for (const [low, chord, top] of L) {
      for (const m of top) for (const o of [m, m - 3, m + 12]) todo.push([key, o]);
      for (const m of [low, low + 12]) todo.push([key, m]);
      for (const m of [low, ...chord]) todo.push([bow, m]);
    }
  const warm = () => {
    while (todo.length) {
      const [how, m] = todo.shift();
      if (made.has((how === key ? 'k' : 'b') + m)) continue;
      note(how, m);
      return setTimeout(warm, 25);
    }
  };
  setTimeout(warm, 25);
  {
    // wind over snow, low and slow
    const n = 9 * FS,
      x = new Float32Array(n),
      N = noise(8);
    let l = 0,
      k = 0,
      m = 0;
    for (let i = 0; i < n; i++) {
      l += (N() - l) * 0.02;
      k += (l - k) * 0.05;
      x[i] = k * (1 + 0.6 * sin((TAU * i) / n) + 0.3 * sin((TAU * 2 * i) / n + 1)) * min(1, i / 2000, (n - i) / 2000);
      m = max(m, abs(x[i]));
    }
    for (let i = 0; i < n; i++) x[i] *= 0.5 / m;
    const s = ctx.createBufferSource();
    s.buffer = buf(x);
    s.loop = true;
    s.connect(G_(0.05, out));
    s.start();
  }
  function play(b, pan, gain, when, { rate = 1, to = work, rise = 0, hold = 0 } = {}) {
    const s = ctx.createBufferSource(),
      p = ctx.createStereoPanner(),
      g = G_(gain, p),
      at = max(ctx.currentTime, when);
    s.buffer = b;
    s.playbackRate.value = rate;
    p.pan.value = max(-1, min(1, pan));
    if (rise) {
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(gain, at + rise);
      g.gain.setValueAtTime(gain, at + hold);
      g.gain.linearRampToValueAtTime(0, at + hold + 0.45);
    }
    s.connect(g);
    for (const q of to) p.connect(q);
    s.start(at);
    s.onended = () => p.disconnect();
  }

  // ---- when. The island says 'bar' at every blow, and the carol begins at one, so hammer and piano agree ------------------
  let zero = null,
    began = null,
    songs = 0,
    plan = null,
    next = null,
    crowd = null;
  function lay(k, start) {
    const R = rnd(k * 613 + 11),
      lines = visits[k % visits.length],
      L = [],
      put = (b, buffer, pan, gain, o = {}) => L.push([b, buffer, pan, gain, { to: music, ...o }]);
    lines.forEach((name, i) => {
      const [bars, piano, high, third, strings, bass, drum, sleigh] = PLAY[name];
      bars.forEach(([low, chord, top], j) => {
        const b = i * 4 + j,
          swell = 1 + 0.06 * j;
        FIGURE.forEach((f, q) => {
          const v = swell * [1, 0.68, 0.76, 0.84][q] * (0.94 + 0.12 * R()),
            t = b + f + 0.006 * R();
          put(t, [key, top[q]], -0.12, 0.26 * piano * v);
          if (high) put(t, [key, top[q] + 12], 0.2, 0.12 * high * v);
          if (third && top === TOP && q !== 1) put(t, [key, top[q] - 3], -0.3, 0.1 * third * v);
        });
        if (bass) {
          put(b, [key, low], -0.1, 0.3 * bass * swell);
          put(b, [key, low + 12], -0.1, 0.14 * bass * swell);
        }
        if (strings) {
          put(b - 0.06, [bow, low], 0, 0.13 * strings * swell, { rise: 0.22, hold: BAR });
          chord.forEach((m, n) => {
            for (const s of [-1, 1])
              put(b - 0.06, [bow, m], s * (0.25 + 0.2 * n), 0.042 * strings * swell, {
                rise: 0.26,
                hold: BAR,
                rate: 1 + s * 0.0022,
              });
          });
        }
        if (drum && (j % 2 === 0 || j === 3)) put(b, S.drum[low === 38 ? 38 : 43], 0, 0.34 * drum * (j ? 0.7 : 1));
        if (drum && j === 3) for (const f of [1 / 3, 2 / 3]) put(b + f, S.drum[38], 0, 0.2 * drum);
        if (sleigh) for (const q of [0, 1, 2]) put(b + q / 3, S.jing[q], 0.3, (q ? 0.022 : 0.034) * sleigh);
      });
    });
    const end = lines.length * 4;
    put(end, [key, 43], -0.1, 0.24);
    put(end, [key, 55], -0.1, 0.13);
    put(end + 0.01, [key, 67], 0, 0.12);
    L.sort((x, y) => x[0] - y[0]);
    return { L, i: 0, off: start - zero, len: end + 3 };
  }
  return {
    out,
    play(k, pan = 0, gain = 0.5) {
      if (k !== 'ladder') return;
      for (let i = 0; i < 4; i++) play(S.land[i % 2], 0.5, gain * 0.4, ctx.currentTime + i * 0.17);
      play(note(key, 74), 0.4, gain * 0.2, ctx.currentTime + 0.7, { to: music });
      play(note(key, 79), 0.4, gain * 0.2, ctx.currentTime + 0.85, { to: music });
    },
    /** kind: bar (four bars begin, which is when most of them strike), hit, land, clink */
    event(kind, pan, gain, id, n, when = ctx.currentTime) {
      if (kind === 'bar') {
        if (zero === null || !plan) zero = when;
        else {
          // in the middle of the carol it only leans towards the blow, nobody hears that
          const e = ((((when - zero) / BAR) % 1) + 1.5) % 1;
          zero += (e - 0.5) * BAR * 0.2;
        }
        return;
      }
      const i = floor(abs(id * 97.3));
      if (kind === 'clink') return play(S.clink[i % 2], pan, gain * 0.05, when, { rate: 0.95 + 0.02 * (i % 6) });
      if (!S[kind]) return;
      if (crowd && abs(when - crowd.t) < 0.06) {
        if (++crowd.n > 7) return;
      } else crowd = { t: when, n: 1 }; // sixty at once are not louder than seven
      play(S[kind][i % S[kind].length], pan, gain * pow(max(1, n), -0.4) * (kind === 'hit' ? 0.34 : 0.14), when, {
        rate: kind === 'hit' ? 1 : 0.92 + 0.03 * (i % 6),
      });
    },
    run(a, b) {
      began ??= a;
      if (zero === null) {
        if (a < began + ROUND + 0.1) return;
        zero = a + 0.1; // nobody is at work: any time will do
      }
      next ??= a;
      if (!plan) {
        if (b < next) return;
        plan = lay(songs, zero + Math.ceil((max(a, next) - zero) / ROUND - 0.001) * ROUND);
      }
      const start = zero + plan.off;
      for (; plan.i < plan.L.length; plan.i++) {
        const [s, buffer, pan, gain, o] = plan.L[plan.i],
          w = start + s * BAR;
        if (w >= b) return;
        if (w > a - 0.05) play(Array.isArray(buffer) ? note(...buffer) : buffer, pan, gain, w, o);
      }
      const over = start + plan.len * BAR;
      if (b < over) return;
      songs++;
      plan = null;
      next = over + ROUND * (6 + floor(random() * 8));
    },
  };
}
