// A spring morning, made in code: each bird has its own phrase, its own place and its own patience, there is water from the
// last snow, a woodpecker now and then, the hen, and the work. No music. Everything is thin and stands far apart.
import { job } from './work.js';
const FS = 32000,
  { sin, cos, exp, min, max, abs, floor, pow, PI, tanh } = Math,
  TAU = 2 * PI,
  rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647,
  mix = (a, b, t) => a + (b - a) * t;
const level = (x, to) => {
    let m = 0;
    for (const v of x) m = max(m, abs(v));
    if (m) for (let i = 0; i < x.length; i++) x[i] *= to / m;
    return x;
  },
  make = (len, f) => {
    const n = floor(len * FS),
      o = new Float32Array(n);
    for (let i = 0; i < n; i++) o[i] = f(i / FS, i) * min(1, (n - i) / 200);
    return o;
  };
/** a whistled phrase: notes of [start, length, from Hz, to Hz, loudness, bend (Hz up in the middle), warble Hz, warble depth] */
const whistle = (notes, to = 0.5, second = 0.1) => {
  const len = max(...notes.map((n) => n[0] + n[1])) + 0.05,
    o = new Float32Array(floor(len * FS));
  for (const [s, l, a, b, g = 1, bend = 0, wf = 0, wd = 0] of notes) {
    let p = 0;
    const n = floor(l * FS),
      i0 = floor(s * FS);
    for (let i = 0; i < n; i++) {
      const u = i / n,
        f = mix(a, b, u) + bend * sin(PI * u) + wd * sin((TAU * wf * i) / FS);
      p += (TAU * f) / FS;
      o[i0 + i] += g * (sin(p) + second * sin(2 * p)) * pow(sin(PI * min(1, u * 1.02)), 0.6);
    }
  }
  return level(o, to);
};
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const BIRDS = [
  // [name, phrases, pan, how loud, how far (0 near), seconds between: least, more]
  [
    'great tit',
    [0, 1, 2].map((k) =>
      whistle(
        seq(4 + k, (i) => [
          [i * 0.34, 0.11, 4650, 4600, 0.9],
          [i * 0.34 + 0.15, 0.14, 3480, 3440, 1],
        ]).flat(),
      ),
    ),
    -0.55,
    0.1,
    0.25,
    7,
    12,
  ],
  [
    'blackbird',
    [11, 12, 13, 14].map((k) => {
      const R = rnd(k * 97);
      let t = 0;
      const o = seq(5 + ((R() * 3) | 0), () => {
        const l = 0.13 + 0.2 * R(),
          a = 1650 + 1100 * R(),
          n = [t, l, a, a * (0.86 + 0.3 * R()), 0.8 + 0.2 * R(), 160 * (R() - 0.5), R() > 0.7 ? 28 : 0, 90];
        t += l + 0.03 + 0.05 * R();
        return n;
      });
      return whistle([...o, ...seq(5, (i) => [t + 0.04 + i * 0.045, 0.035, 3900 + 900 * R(), 3100 + 900 * R(), 0.22])]);
    }),
    0.45,
    0.13,
    0.35,
    9,
    13,
  ],
  [
    'chaffinch',
    [0, 1].map((k) =>
      whistle([
        ...seq(7, (i) => [i * 0.115, 0.07, 4700 - 130 * i, 3700 - 110 * i, 0.5 + 0.06 * i]),
        ...seq(6, (i) => [0.82 + i * 0.085, 0.06, 3700 - 70 * i, 2750, 0.9]),
        [1.36, 0.12, 2600, 4300 - 300 * k, 1],
        [1.49, 0.13, 4100, 2500, 0.9],
      ]),
    ),
    0.75,
    0.06,
    0.5,
    15,
    22,
  ],
  [
    'chiffchaff',
    [0, 1].map((k) =>
      whistle(seq(7 + k * 2, (i) => [i * 0.27, 0.09, (i * 5 + k) % 3 ? 4300 : 5000, (i * 5 + k) % 3 ? 3500 : 3900, 0.9])),
    ),
    -0.8,
    0.035,
    0.7,
    19,
    26,
  ],
  [
    'cuckoo',
    [0].map(() =>
      whistle(
        seq(5, (i) => [
          [i * 1.22, 0.2, 672, 660, 0.9],
          [i * 1.22 + 0.36, 0.34, 548, 540, 1],
        ]).flat(),
        0.5,
        0.05,
      ),
    ),
    0.2,
    0.045,
    1,
    44,
    60,
  ],
];
const noise = (R, k) => {
  let l = 0;
  return () => (l += (R() - 0.5 - l) * k);
};
const brush = (seed) => {
  const R = rnd(seed * 71),
    a = noise(R, 0.28),
    b = noise(R, 0.07),
    l = 0.72;
  return level(
    make(l, (t) => {
      const u = t / l,
        x = a() - b();
      return x * pow(sin(PI * min(1, u * 1.05)), 0.7) * (0.65 + 0.35 * sin(TAU * (9 + seed) * t + 3 * u));
    }),
    0.4,
  );
}; // bristles over shell
const slap = (seed) => {
  const R = rnd(seed * 131),
    a = noise(R, 0.3);
  return level(
    make(
      0.28,
      (t) =>
        a() * exp(-t / 0.028) * 2.2 +
        0.55 * sin(TAU * (150 + 12 * seed) * t * (1 - t)) * exp(-t / 0.045) +
        (t > 0.05 ? a() * 0.5 * exp(-(t - 0.05) / 0.05) : 0),
    ),
    0.5,
  );
}; // wet, flat
const straw = (seed) => {
  const R = rnd(seed * 57),
    a = noise(R, 0.22),
    c = noise(R, 0.8);
  return level(
    make(
      0.42,
      (t) =>
        0.8 * sin(TAU * (74 + 6 * seed) * t) * exp(-t / 0.07) +
        a() * 1.6 * exp(-t / 0.09) +
        (R() > 0.985 ? c() * 2.2 : 0) * exp(-t / 0.16),
    ),
    0.5,
  );
}; // somebody lands in it
const knock = (f, seed) => {
  const R = rnd(seed * 19);
  return level(
    make(
      0.22,
      (t) =>
        sin(TAU * f * t) * exp(-t / 0.03) +
        0.45 * sin(TAU * f * 2.41 * t) * exp(-t / 0.016) +
        (R() - 0.5) * 0.5 * exp(-t / 0.004),
    ),
    0.5,
  );
}; // a hollow shell
const roll = (seed) => {
  const R = rnd(seed * 23),
    a = noise(R, 0.05);
  return level(
    make(0.95, (t) => {
      const u = t / 0.95;
      return a() * 5 * sin(PI * u) * (0.6 + 0.4 * sin(TAU * (5 + 6 * u) * t));
    }),
    0.5,
  );
};
const crack = (seed) => {
  const R = rnd(seed * 43),
    at = seq(9, (i) => [0.02 + 0.5 * pow(R(), 1.4), 1500 + 2600 * R(), 0.3 + 0.7 * R()]);
  return level(
    make(0.62, (t) => {
      let s = 0;
      for (const [a, f, g] of at)
        if (t > a) {
          const e = t - a;
          if (e < 0.05) s += g * (sin(TAU * f * e) * exp(-e / 0.005) + (R() - 0.5) * exp(-e / 0.003));
        }
      return s;
    }),
    0.5,
  );
};
const cheep = (k) =>
  whistle(
    seq(2 + k, (i) => [i * 0.19, 0.1, 3300 + 150 * k, 2700, 1, 900]),
    0.5,
    0.25,
  );
const grunt = (f, seed) => {
  const R = rnd(seed * 11);
  let p = 0,
    y = [0, 0],
    z = [0, 0];
  const l = 0.36;
  return level(
    make(l, (t) => {
      const u = t / l;
      p += (f * (1 + 0.22 * sin(PI * u))) / FS;
      p -= floor(p);
      const s = (p < 0.5 ? sin((PI * p) / 0.5) : 0) - 0.32 + (R() - 0.5) * 0.25;
      const w = (F, q, st) => {
        const r = exp((-PI * q) / FS),
          v = (1 - r) * s + 2 * r * cos((TAU * F) / FS) * st[0] - r * r * st[1];
        st[1] = st[0];
        st[0] = v;
        return v;
      };
      return (w(430, 110, y) + 0.5 * w(980, 150, z)) * pow(sin(PI * u), 0.8);
    }),
    0.5,
  );
};
const cluck = seq(3, (k) => {
  const R = rnd(k + 5),
    n = [3, 4, 5][k],
    a = noise(R, 0.3);
  return level(
    make(n * 0.3 + 0.5, (t) => {
      const i = min(n - 1, floor(t / 0.3)),
        e = t - i * 0.3,
        last = i === n - 1 && k > 0,
        l = last ? 0.55 : 0.1,
        f = last ? 205 + 130 * sin(PI * min(1, e / l)) : 165 - 260 * e;
      if (e > l) return 0;
      let s = 0;
      for (let h = 1; h < 8; h++) s += (sin(TAU * f * h * e) / h) * (h > 2 && h < 6 ? 1.5 : 1);
      return tanh(s + a() * 0.8) * pow(sin(PI * min(1, e / l)), 0.7);
    }),
    0.5,
  );
}); // she is large, so it is low
const pecker = [0, 1].map((k) => {
  const n = 15 + 4 * k,
    R = rnd(k + 31),
    k0 = knock(880, 3);
  const o = new Float32Array(floor(1.3 * FS));
  let t = 0.01;
  for (let i = 0; i < n; i++) {
    const g = min(1, 0.5 + i * 0.12) * (1 - (0.5 * i) / n),
      at = floor(t * FS);
    for (let j = 0; j < k0.length && at + j < o.length; j++) o[at + j] += k0[j] * g;
    t += 0.056 - 0.0011 * i + 0.002 * R();
  }
  return level(o, 0.5);
});

export function Morning(ctx) {
  const buf = (x) => {
      const b = ctx.createBuffer(1, x.length, FS);
      b.copyToChannel(x, 0);
      return b;
    },
    gain = (v, to) => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(to);
      return g;
    };
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -6;
  lim.ratio.value = 12;
  lim.attack.value = 0.002;
  lim.release.value = 0.12;
  lim.connect(ctx.destination);
  const out = gain(2.1, lim),
    dry = gain(0.85, out),
    far = ctx.createBiquadFilter(),
    room = ctx.createConvolver();
  far.type = 'lowpass';
  far.frequency.value = 5200;
  room.connect(far);
  far.connect(gain(0.5, out));
  {
    const n = floor(1.7 * ctx.sampleRate),
      b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (const c of [0, 1]) {
      const d = b.getChannelData(c),
        R = rnd(71 + c);
      for (let i = 0; i < n; i++) {
        const t = i / ctx.sampleRate;
        d[i] = (R() - 0.5) * exp(-t / 0.34) * min(1, t / 0.03) * 0.55;
      }
      for (const [t, g] of [
        [0.09, 0.4],
        [0.16, 0.3],
        [0.27, 0.2],
      ])
        d[floor((t + c * 0.011) * ctx.sampleRate)] += g * 0.6;
    }
    room.buffer = b;
  }
  const play = (b, pan, g, when, rate = 1, wet = 0.4) => {
    const s = ctx.createBufferSource(),
      p = ctx.createStereoPanner();
    s.buffer = b;
    s.playbackRate.value = rate;
    p.pan.value = max(-1, min(1, pan));
    s.connect(p);
    p.connect(gain(g * (1 - 0.7 * wet), dry));
    p.connect(gain(g * wet, room));
    s.start(max(0, when));
  };
  const all = (f) => [1, 2, 3, 4].map((i) => buf(f(i))),
    S = {
      brush: all(brush),
      slap: all(slap),
      straw: all(straw),
      roll: all(roll),
      crack: all(crack),
      cheep: [1, 2, 3].map((k) => buf(cheep(k))),
      shell: [260, 310, 375, 430].map((f, i) => buf(knock(f, i + 1))),
      wood: [180, 215].map((f, i) => buf(knock(f, i + 9))),
      grunt: seq(8, (i) => buf(grunt(88 * pow(2, i / 7), i + 1))),
      hen: cluck.map(buf),
      peck: pecker.map(buf),
      birds: BIRDS.map((b) => b[1].map(buf)),
    };
  // air, and the snow melting: drops in a runnel, no two alike. Eleven seconds, and round again
  {
    const n = 11 * FS,
      x = new Float32Array(n),
      R = rnd(23),
      a = noise(R, 0.02),
      b = noise(R, 0.25),
      c = noise(R, 0.5);
    for (let i = 0; i < n; i++) {
      const t = i / n;
      x[i] = a() * (0.5 + 0.22 * sin(TAU * t) + 0.12 * sin(TAU * 3 * t)) + (c() - b()) * 0.035 * (1 + 0.4 * sin(TAU * 5 * t));
    }
    for (let k = 0; k < 150; k++) {
      const o = floor(R() * n),
        f = 700 + 1700 * R() * R(),
        l = floor((0.018 + 0.035 * R()) * FS),
        g = 0.05 * (0.3 + R() * R());
      let p = 0;
      for (let i = 0; i < l; i++) {
        p += (TAU * f * (1 + (0.55 * i) / l)) / FS;
        x[(o + i) % n] += g * sin(p) * sin((PI * i) / l);
      }
    }
    for (let i = 0; i < 1600; i++) {
      const q = i / 1600;
      x[n - 1600 + i] = x[n - 1600 + i] * (1 - q) + x[0] * q;
    }
    const s = ctx.createBufferSource(),
      p = ctx.createStereoPanner();
    s.buffer = buf(x);
    s.loop = true;
    p.pan.value = -0.25;
    s.connect(p);
    p.connect(gain(0.3, out));
    s.start();
  }
  const R = rnd(floor(Math.random() * 1e6) + 7),
    next = BIRDS.map((b, i) => [0.6, 3.4, 8, 13, 21][i] + 2 * R()),
    rare = { hen: 15 + 6 * R(), peck: 10 + 8 * R() };
  let t0 = null;
  return {
    out,
    play: (k, pan = 0, g = 0.5) => {
      if (k === 'ladder') for (let i = 0; i < 4; i++) play(S.wood[i % 2], 0.5, g * 0.7, ctx.currentTime + i * 0.17, 1, 0.2);
    },
    /** the birds are the music: whoever's turn comes within this stretch of the clock sings, and then keeps quiet a while */
    run(from, to) {
      t0 ??= from;
      if (from - t0 > 5 && from - (this.last ?? from) > 5) {
        next.forEach((_, i) => (next[i] = max(next[i], from - t0 + 1 + 4 * R())));
        for (const k in rare) rare[k] = max(rare[k], from - t0 + 6 * R());
      }
      this.last = from;
      BIRDS.forEach(([, , pan, g, away, a, b], i) => {
        while (next[i] + t0 < to) {
          const when = max(from, next[i] + t0),
            v = S.birds[i][floor(R() * S.birds[i].length)];
          play(v, pan + 0.2 * (R() - 0.5), g * (0.75 + 0.5 * R()), when, 0.97 + 0.06 * R(), 0.25 + 0.6 * away);
          if (i < 2 && R() > 0.6)
            play(S.birds[i][floor(R() * S.birds[i].length)], -pan, g * 0.3, when + v.duration + 0.5 + R(), 0.93, 0.9);
          next[i] = when - t0 + v.duration + a + b * R() * R();
        }
      });
      while (rare.hen + t0 < to) {
        play(S.hen[floor(R() * 3)], -0.12, 0.1, max(from, rare.hen + t0), 0.94 + 0.1 * R(), 0.45);
        rare.hen += 24 + 34 * R();
      }
      while (rare.peck + t0 < to) {
        play(S.peck[floor(R() * 2)], 0.6, 0.07, max(from, rare.peck + t0), 0.95 + 0.1 * R(), 0.8);
        rare.peck += 28 + 40 * R();
      }
    },
    event(kind, pan, gain, id, n, when = ctx.currentTime) {
      const i = floor(abs(id * 97.3)),
        g = gain * pow(max(1, n), -0.38),
        r = 0.94 + 0.12 * (((i * 7) % 11) / 11),
        k = i % 4,
        j = job(id),
        p = (b, a, d = 0, w = 0.22) => play(b, pan, g * a, when + d, r, w);
      if (kind === 'heave') {
        p(S.grunt[i % 8], 0.34);
        if (j === 'roll') p(S.roll[k], 0.55, 0.1);
      } else if (kind === 'stroke') {
        if (j === 'paint') p(S.slap[k], 0.85);
        else if (j === 'ladder') p(S.brush[k], 0.16);
        else p(S.shell[k], 0.35);
      } else if (kind === 'slide')
        p(j === 'paint' ? S.brush[k] : j === 'roll' ? S.roll[k] : S.wood[i % 2], j === 'paint' ? 0.26 : j === 'roll' ? 0.7 : 0.4);
      else if (kind === 'fall') {
        p(S.straw[k], j === 'ladder' ? 0.3 : 0.75);
        if (j !== 'paint') p(S.shell[k], 0.8, 0.01);
        if (j === 'roll') p(S.grunt[i % 8], 0.3, 0.05);
      } else if (kind === 'crack') p(S.crack[k], 0.7);
      else if (kind === 'hatch') {
        p(S.crack[(k + 1) % 4], 1.1);
        p(S.cheep[i % 3], 0.55, 0.3);
        p(S.straw[k], 0.6, 0.12);
      } else if (kind === 'cheep') play(S.cheep[i % 3], pan, gain * 0.09, when, r, 0.3);
      else if (kind === 'knock') p(S.shell[k], 0.8);
      else if (kind === 'clink') {
        play(S.shell[k], pan, gain * 0.1, when, r * 1.9, 0.2);
        play(S.crack[k], pan, gain * 0.05, when + 0.06, r, 0.2);
      }
    },
  };
}
