// The work in the nest. Three jobs, dealt out by who somebody is: most paint (a stroke a column, six strokes an egg, and
// then it hatches), some roll (and are rolled over), a few are up a ladder that has its own opinion. All of them have the
// effort, the paint and the fall at the same moments, so that what is heard fits whoever it is.
import * as T from 'three';
import { V, c01, sp, es, mix, span, block, SWING } from '../../island/worker.js';
import { pattern, bare, dye, wet } from './egg.js';
const { sin, cos, PI, abs, max, min, floor, pow } = Math,
  hash = (x, y = 0) => {
    const s = sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - floor(s);
  };
export const HEAVE = 0.2,
  STROKE = 0.42,
  SLIDE = 0.52,
  FALL = 0.74,
  beats = [
    ['heave', HEAVE],
    ['stroke', STROKE],
    ['slide', SLIDE],
    ['fall', FALL],
  ];
export const job = (n) => {
  const h = hash(n, 117);
  return h < 0.56 ? 'paint' : h < 0.8 ? 'roll' : 'ladder';
};
const own = (c, t) => t + (hash(c.n, 21) + hash(c.n, 22) - 1) * 0.26 + (hash(c.n, 23) > 0.9 ? 0.42 : 0); // the clock island.js gives a worker
const beat = (c, t) => {
  const o = own(c, t) / SWING,
    n = floor(o);
  return [n, o - n];
};
export const FIELD = (c) => (hash(c.n, 6) > 0.5 ? 1.82 : -0.25) + 0.3 * (hash(c.n, 3) - 0.5),
  SIZE = (c) => 1.16 * (0.9 + 0.2 * hash(c.n, 5));
const CYCLE = 8,
  round_ = (c, n) => {
    const k = n + floor(hash(c.n, 93) * CYCLE) + 800;
    return [floor(k / CYCLE) + floor(hash(c.n, 52) * 40), k % CYCLE];
  }; // which egg, and how far on it
const keys = (rows, u) => {
  let n = 0;
  while (n < rows.length - 2 && u >= rows[n + 1][0]) n++;
  const A = rows[n],
    B = rows[n + 1],
    q = es(sp(u, A[0], B[0]));
  return (i) => mix(A[i], B[i], q);
};

const WOOD = '#a3743f',
  TIN = '#8d929c';
/** The brush, from the end of the shaft to the bristles. `bend` is how much they are pressed. */
export function brush(root, P, end, dir, front, paint, big = 1, bend = 0, shaft = 0.74) {
  const n = end.clone().addScaledVector(dir, shaft),
    f = n.clone().addScaledVector(dir, 0.08 * big),
    b = f.clone().addScaledVector(dir, 0.25 * big),
    tip = b.clone().addScaledVector(dir, 0.15 * big * (1 - 0.5 * bend)),
    side = V().crossVectors(dir, front).normalize();
  span(root, P.limb, end, n, 0.05, 0.05, WOOD);
  span(
    root,
    P.box,
    n.clone().addScaledVector(dir, -0.05),
    n.clone().addScaledVector(dir, 0.02),
    0.16 * big,
    0.12 * big,
    WOOD,
    front,
  );
  span(root, P.box, n, f, 0.37 * big, 0.1 * big, TIN, front);
  for (const s of [-1, 0, 1]) {
    const o = side.clone().multiplyScalar(s * 0.125 * big);
    span(root, P.box, f.clone().add(o), b.clone().addScaledVector(o, 1 + 0.5 * bend), 0.125 * big, 0.085 * big, '#d8bd8b', front);
    span(
      root,
      P.box,
      b.clone().addScaledVector(o, 1 + 0.5 * bend),
      tip
        .clone()
        .addScaledVector(o, 1.1 + 0.9 * bend)
        .addScaledVector(dir, -0.03 * abs(s)),
      0.145 * big,
      0.075 * big,
      paint,
      front,
    );
  }
  return tip;
}
//  u     hy    hz    lean  end y  end z  ang    az    feet y z   y z        look  mouth
const STROKES = [
  [0.0, 0.385, -0.02, 0.6, 0.47, -0.12, 3.45, 0, 0.05, 0.22, 0.05, -0.24, -0.1, 0.15],
  [0.1, 0.37, -0.02, 0.8, 0.48, -0.09, 3.45, 0, 0.05, 0.24, 0.05, -0.26, -0.05, 0.6],
  [0.25, 0.34, 0.02, 0.95, 0.55, -0.03, 3.28, 0, 0.05, 0.28, 0.05, -0.3, 0.05, 1],
  [0.355, 0.47, -0.06, -0.05, 1.2, -0.06, 1.95, 0, 0.05, 0.16, 0.05, -0.24, 0.35, 0.9],
  [STROKE, 0.5, -0.1, 0.55, 0.95, 0.02, 0.28, 0, 0.06, 0.06, 0.1, -0.24, 0.1, 1],
  [0.5, 1.02, -0.34, 1.42, 1.08, 0.06, 0.1, 0, 1.1, -0.8, 1.02, -0.76, 0.75, 1],
  [0.6, 0.8, -0.34, 1.4, 0.84, 0.06, 0.02, 0, 0.92, -0.8, 0.8, -0.78, 0.9, 1],
  [FALL, 0.2, -0.36, 1.42, 0.24, 0.06, 0.06, 0, 0.07, -0.82, 0.07, -0.8, 0.6, 0.5],
  [0.8, 0.17, -0.36, 1.45, 0.2, 0.06, 0.06, 0, 0.06, -0.8, 0.06, -0.8, -0.1, 0.3],
  [0.89, 0.37, -0.1, 0.75, 0.45, -0.04, -0.2, -0.6, 0.05, 0.1, 0.05, -0.24, 0.1, 0.3],
  [1, 0.385, -0.02, 0.6, 0.47, -0.12, -0.31, -PI, 0.05, 0.22, 0.05, -0.24, -0.1, 0.15],
];
const EGG = { z: 1.22, r: 0.98, h: 1.22 }; // the painter's, before it is anybody's: how far off, how fat, how high

/** What somebody in the field does with their body. Returns what dress() returns. */
export function working(c, t, ctx) {
  const [n, u] = beat(c, t),
    kind = job(c.n),
    g = {};
  if (kind === 'paint') {
    const [egg, k] = round_(c, n),
      paint = wet(egg, k);
    if (k < 6)
      return {
        act(m, out) {
          const q = keys(STROKES, u),
            ang = q(6),
            az = q(7),
            strain = sp(u, 0.13, 0.22) * (1 - sp(u, 0.27, 0.33)),
            shake = strain * sin(t * 43) * 0.014,
            air = sp(u, 0.43, 0.49) * (1 - sp(u, 0.66, FALL)),
            kick = air * sin(t * 21 + c.n) * 0.13,
            end = V(shake, q(4), q(5)),
            dir = V(sin(az) * cos(ang), sin(ang), cos(az) * cos(ang)).normalize();
          Object.assign(m, {
            hy: q(1),
            hz: q(2),
            hx: 0,
            lean: q(3),
            twist: -0.7 * sin(sp(u, 0.84, 0.98) * PI),
            side: shake * 2,
            feet: [V(0.12 + 0.1 * air, q(8) + kick, q(9)), V(-0.12 - 0.1 * air, q(10) - kick, q(11))],
            look: [0, q(12)],
            mouth: q(13),
            eyes: 1 + 0.7 * air,
            tired: 0.5 * strain,
            flip: air * 1.2 + 0.9 * sp(u, 0.7, FALL) * (1 - sp(u, 0.82, 0.88)),
            arms: [V(1, 0.1, -0.5), V(-1, 0.1, -0.5)],
            ham: [end, dir, az ? V(0, 1, 0) : V(0, cos(ang), -sin(ang))],
            hand: [
              end.clone().addScaledVector(dir, 0.04),
              end.clone().addScaledVector(dir, mix(0.32, 0.17, sp(u, 0.3, 0.4) * (1 - sp(u, 0.8, 0.88)))),
            ],
          });
          g.bend = sp(u, STROKE - 0.02, STROKE + 0.02) * (1 - sp(u, FALL, 0.8));
        },
        hold({ R, P, m }) {
          brush(R, P, m.ham[0], m.ham[1], m.ham[2], paint, 1.12, g.bend);
          return true;
        },
      };
    if (k === 6)
      return {
        act(m, out) {
          // stands back and is pleased with it. It moves. It is not an egg any more
          const step = es(sp(u, 0, 0.16)),
            wary = es(sp(u, 0.28, 0.4)),
            down = sp(u, 0.55, 0.64),
            sit = es(down),
            up = sin(down * PI) * 0.22,
            fly = down * (1 - sp(u, 0.63, 0.68));
          out.u = undefined;
          const w = sin(t * 26);
          Object.assign(m, {
            ham: null,
            hy: mix(0.43, 0.16, sit) + up,
            hz: mix(-0.02 - 0.22 * step, -0.62, sit),
            lean: mix(mix(-0.1, 0.28, wary), -0.34, sit),
            twist: 0,
            side: 0,
            feet: [
              V(0.15, 0.05 + fly * 0.5, mix(0.02 - 0.2 * step, -0.12, sit)),
              V(-0.15, 0.05 + fly * 0.42, mix(-0.05 - 0.2 * step, -0.06, sit)),
            ],
            look: [0, mix(mix(0.12, -0.05, wary), 0.22, sit)],
            mouth: max(0.25 * (1 - wary), sit),
            eyes: 1 + 0.9 * wary,
            tired: 0,
            flip: -0.7 * sit,
            arms: [V(1, 0, -0.6), V(-1, 0, -0.6)],
            hand: [
              V(0.27, 0.52, 0.0)
                .lerp(V(0.3, 0.62, 0.16), wary)
                .lerp(V(0.4, 0.72 + 0.06 * w * fly, -0.25), down)
                .lerp(V(0.36, 0.06, -0.92), sp(u, 0.66, 0.72)),
              V(-0.27, 0.52, 0.0)
                .lerp(V(-0.3, 0.62, 0.16), wary)
                .lerp(V(-0.4, 0.72 - 0.06 * w * fly, -0.25), down)
                .lerp(V(-0.36, 0.06, -0.92), sp(u, 0.66, 0.72)),
            ].map((h) => h.add(V(0, 0, -0.2 * step * (1 - sit)))),
          });
        },
        hold: ({ R, P }) => {
          laid(R, P, paint);
          return true;
        },
      };
    return {
      act(m, out) {
        // and hauls the next one up out of the straw
        const wake = es(sp(u, 0.06, 0.26)),
          pull = es(sp(u, 0.34, 0.46)),
          h = es(sp(u, 0.46, 0.92)),
          jerk = pow(abs(sin(u * PI * 9)), 3) * (pull && h < 1 ? 1 : 0),
          high = max(0.16, EGG.h * h - 0.32),
          z = 0.5;
        out.u = undefined;
        Object.assign(m, {
          ham: null,
          hy: mix(0.16, mix(0.43, 0.33 + 0.08 * h, pull), wake),
          hz: mix(-0.62, 0.02 - 0.08 * jerk, wake),
          lean: mix(-0.34, mix(0.1, 0.92 - 0.75 * h - 0.22 * jerk, pull), wake),
          twist: 0,
          side: 0.06 * sin(t * 31) * jerk,
          feet: [V(0.17, 0.05, mix(-0.12, 0.16, wake)), V(-0.17, 0.05, mix(-0.06, 0.1, wake))],
          look: [0, mix(0.45, -0.05, wake)],
          mouth: max(1 - wake, 0.8 * jerk),
          eyes: 1.2,
          tired: 0.5 * pull,
          flip: 0,
          arms: [V(1, 0.2, -0.3), V(-1, 0.2, -0.3)],
          hand: [1, -1].map((s) =>
            V(s * 0.36, 0.06, -0.92)
              .lerp(V(s * 0.3, 0.42, 0.1), wake)
              .lerp(V(s * 0.36, high, z + 0.22), pull),
          ),
        });
      },
      hold: ({ R, P }) => {
        laid(R, P, paint);
        return true;
      },
    };
  }
  if (kind === 'roll') {
    const back = n & 1,
      S = SIZE(c),
      turn = es(sp(u, 0.9, 1)),
      flat = sp(u, FALL - 0.035, FALL) * (1 - sp(u, 0.81, 0.86)),
      pop = sin(sp(u, 0.82, 0.94) * PI),
      root = new T.Matrix4().makeRotationY(FIELD(c) + (back + turn) * PI).setPosition(ctx.at(c.f.p));
    root.scale(V(S * (1 + 0.42 * flat - 0.08 * pop), S * (1 - 0.84 * flat + 0.22 * pop), S * (1 + 0.3 * flat - 0.08 * pop)));
    return {
      root,
      act(m) {
        const z = rollAt(u),
          push = 1 - sp(u, 0.46, 0.52),
          step = z * 9,
          a = sin(step),
          proud = es(sp(u, 0.48, 0.56)) * (1 - sp(u, 0.62, 0.66)),
          run = sp(u, 0.62, 0.67),
          k = sin(t * 38),
          body = max(-0.12, z - 1.02);
        Object.assign(m, {
          ham: null,
          hz: body * push + mix(0.02, 0, push) - 0.2 * run,
          hy: mix(0.43, 0.36 + 0.02 * abs(a), push),
          lean: mix(0.0, 0.92 - 0.1 * abs(a), push) - 0.35 * run,
          twist: 0.1 * a * push,
          side: 0,
          feet: [
            V(0.13, 0.05 + 0.08 * max(0, cos(step)) * push + 0.12 * run * max(0, k), body * push - 0.22 + 0.2 * a * push),
            V(-0.13, 0.05 + 0.08 * max(0, -cos(step)) * push + 0.12 * run * max(0, -k), body * push - 0.22 - 0.2 * a * push),
          ].map((f, i) => f.lerp(V(i ? -0.14 : 0.14, f.y, 0.02), 1 - push)),
          look: [mix(0, -0.5 * proud, 1 - push), mix(0.2, 0.1, push) + 0.3 * run],
          mouth: max(0.7 * push * abs(a), run, 0.3 * proud),
          eyes: 1 + run,
          tired: 0.6 * push,
          flip: 0,
          arms: [V(1, -0.1, -0.3), V(-1, -0.1, -0.3)],
          hand: [
            V(0.24, 0.66, z - 0.5)
              .lerp(V(0.12, 0.98, 0.2), proud)
              .lerp(V(0.44, 0.95 + 0.1 * k, 0.15), run),
            V(-0.24, 0.6, z - 0.5)
              .lerp(V(-0.28, 0.5, 0.0), proud)
              .lerp(V(-0.44, 0.95 - 0.1 * k, 0.15), run),
          ],
        });
      },
      hold: () => true,
    };
  }
  const [th] = tip(u),
    out = {
      act(m) {
        const L = ladder(th),
          a = L(3.3),
          b = L(2.5),
          hip = L(5.1, -0.2),
          wild = sp(u, 0.46, 0.54) * (1 - sp(u, 0.66, FALL)),
          hit = sp(u, FALL - 0.01, FALL + 0.01) * (1 - sp(u, 0.84, 0.92)),
          w = t * 19,
          sw = u < 0.46 ? sin(sp(u, 0.04, 0.44) * PI * 3) : 0,
          sh = V()
            .copy(hip)
            .add(V(0, 0.36, 0.1));
        Object.assign(m, {
          ham: null,
          hy: hip.y,
          hz: hip.z,
          lean: 0.24 - th * 0.7 + 0.2 * hit,
          twist: -0.3 * sw,
          side: 0,
          feet: [V(0.1, a.y, a.z - 0.03), V(-0.1, b.y, b.z - 0.03)],
          kneeHint: V(0, 0.3, 1),
          look: [0.3 * sw, mix(0.15, 0.5, wild) - 0.5 * hit],
          mouth: max(0.2, wild),
          eyes: hit ? 0.2 : 1 + 0.9 * wild,
          tired: hit,
          flip: 0,
          arms: [V(1, -0.2, -0.4), V(-1, -0.2, -0.4)],
          hand: [
            V(0.1 + 0.34 * sw, sh.y + 0.16, sh.z + 0.34).lerp(V(0.46, sh.y + 0.16 + 0.26 * sin(w), sh.z + 0.26 * cos(w)), wild),
            V(-0.17, L(7.2).y, L(7.2).z).lerp(V(-0.46, sh.y + 0.16 - 0.26 * sin(w), sh.z - 0.26 * cos(w)), wild),
          ],
        });
        g.d = V(-0.15 * sw, 0.35, 1)
          .lerp(V(0.5, 0.6 * sin(w), 0.6 * cos(w)), wild)
          .normalize();
      },
      hold({ R, P, m }) {
        const [k, b] = coat(c, n);
        const e = m.hand[0].clone().addScaledVector(g.d, -0.3);
        brush(R, P, e, g.d, V(0, 1, 0), wet(k, b), 0.72, u < 0.46 ? 0.5 : 0);
        return true;
      },
    };
  return out;
}
const laid = (R, P, paint) => brush(R, P, V(0.62, 0.07, -0.55), V(0.25, -0.02, 0.97).normalize(), V(0, 1, 0), paint, 1.12);
// the rolled egg: pushed off, stands there, comes back over
const rollAt = (u) =>
  u < 0.46
    ? mix(0.8, 1.18, es(sp(u, 0.04, 0.46))) + 0.035 * sin(sp(u, 0.04, 0.46) * PI * 5)
    : u < 0.6
      ? 1.18 + 0.03 * sin((u - 0.46) * 60) * (1 - sp(u, 0.46, 0.58))
      : mix(1.18, -0.8, pow(sp(u, 0.6, 0.84), 1.35));
// the ladder: 0 stands against the egg, less than that is on its way over backwards
const tip = (u) => {
  const back = es(sp(u, 0.44, 0.61)) * (1 - pow(sp(u, 0.63, FALL), 2));
  return [back * 0.5 + 0.03 * sin(sp(u, FALL, 0.9) * PI * 3) * (1 - sp(u, FALL, 0.9))];
};
const LEAN = 0.3,
  ladder =
    (th) =>
    (i, off = 0) => {
      const a = LEAN - th,
        l = 0.21 * i;
      return V(0, 0.02 + l * cos(a) + off * -sin(a) * 0.2, 0.26 + l * sin(a) + off * cos(a));
    };
const coat = (c, n) => {
  const k = n + floor(hash(c.n, 53) * 70) + 700;
  return [floor(k / 4), 6 - (k % 4)];
}; // the ladder's egg is gone over again and again, a band at a time, as far down as an arm goes

export function Work(ctx, eggs, bits) {
  const G = ctx.G,
    K = ctx.K,
    floorY = (p) => G(p.x / K + 6, p.z / K + 6),
    M = new T.Matrix4(),
    once = (c, k, u, a, f) => {
      const was = c['s' + k];
      if (was !== undefined && was < a && u >= a && u - was < 0.3) f();
      c['s' + k] = u;
    };
  const place = (root, z, w, h, lift = 0, turn = [0, 0, 0], x = 0) => {
    const p = V(x, 0, z).applyMatrix4(root);
    p.y = floorY(p) + lift;
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(...turn));
    const r = new T.Matrix4().extractRotation(root);
    r.setPosition(p);
    r.multiply(m);
    r.scale(V(w, h, w));
    return [r, p];
  };
  const burst = (p, e, n, colours, seed, v = 1) => {
    if (e < 0 || e > 0.8) return;
    for (let i = 0; i < n; i++) {
      const a = hash(i, seed) * 6.28,
        s = (0.6 + 1.5 * hash(i + 3, seed)) * v,
        y = p.y + (0.8 + 2.4 * hash(i + 7, seed)) * v * e - 5.2 * e * e;
      if (y < p.y - 1.3) continue;
      const z = (0.05 + 0.07 * hash(i, 4)) * (1 - e * 0.6);
      block(
        new T.Matrix4(),
        ctx.fx.chip,
        V(p.x + cos(a) * s * e, y, p.z + sin(a) * s * e),
        [z, z * 1.3, z],
        [e * 9, a, e * 7],
        colours[i % colours.length],
      );
    }
  };
  const straw = (p, e, seed, r = 0.5) => {
    if (e > 0 && e < 0.55)
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + seed,
          z = 0.15 * sin((e / 0.55) * PI);
        block(
          new T.Matrix4(),
          ctx.fx.puff,
          V(p.x + cos(a) * (0.15 + r * pow(e * 1.8, 0.5)), p.y + 0.06 + 0.22 * e, p.z + sin(a) * (0.15 + r * pow(e * 1.8, 0.5))),
          [z, z, z],
          [a, e, 0],
          '#cdb27a',
        );
      }
    burst(p, e, 6, ['#e2c471', '#c9a654'], seed, 0.8);
  };
  /** a chick, as wide as the egg it was in */
  const chick = (m, { flap = 0, look = 0, nod = 0, open = 0, legs = 0, t = 0, blink = 0 } = {}) => {
    const b = (p, s, c, r = [0, 0, 0], pool = bits.ball) => block(m, pool, V(...p), s, r, c),
      H = new T.Matrix4()
        .makeRotationFromEuler(new T.Euler(nod, look, 0, 'YXZ'))
        .setPosition(0, 0.6, 0.06)
        .premultiply(m),
      h = (p, s, c, r = [0, 0, 0], pool = bits.box) => block(H, pool, V(...p), s, r, c);
    b([0, 0.3, 0], [0.74, 0.66, 0.76], '#f5bd33');
    b([0, 0.25, 0.1], [0.6, 0.5, 0.64], '#fbd267');
    b([0, 0.38, -0.4], [0.2, 0.16, 0.26], '#e9a822', [0.6, 0, 0]);
    for (const s of [1, -1]) {
      b(
        [s * (0.37 + 0.13 * abs(flap)), 0.36 + 0.16 * flap, -0.03],
        [0.12 + 0.3 * abs(flap), 0.3 - 0.14 * abs(flap), 0.42],
        '#e9a822',
        [0, 0, s * (0.25 + flap * 0.9)],
      );
      if (legs) {
        b([s * 0.14, -0.12, 0.02], [0.045, 0.24, 0.045], '#d9762b', [sin(t * 22 + s) * 0.5, 0, 0], bits.box);
        b([s * 0.14, -0.24, 0.08 + 0.06 * sin(t * 22 + s)], [0.15, 0.035, 0.2], '#d9762b', [0, 0, 0], bits.box);
      }
    }
    h([0, 0.16, 0], [0.54, 0.5, 0.52], '#f9c843', [0, 0, 0], bits.ball);
    h([0.02, 0.44, -0.02], [0.05, 0.14, 0.05], '#e9a822', [0.3, 0, -0.3]);
    h([-0.03, 0.43, -0.02], [0.05, 0.12, 0.05], '#e9a822', [-0.2, 0, 0.3]);
    h([0, 0.16 + 0.03 * open, 0.29], [0.19, 0.07, 0.22], '#e8691c', [-0.35 * open, 0, 0]);
    if (open) h([0, 0.1 - 0.02 * open, 0.27], [0.1, 0.04, 0.11], '#c95d1f', [0.5 * open, 0, 0]);
    for (const s of [1, -1]) h([s * 0.16, 0.22, 0.215], [0.08, blink ? 0.012 : 0.11, 0.05], '#1a1210');
    if (!blink) for (const s of [1, -1]) h([s * 0.16 + 0.015, 0.25, 0.238], [0.028, 0.03, 0.02], '#fff8ea');
  };
  const bucket = (root, colour) => {
    const p = V(0.02, 0, -0.98).applyMatrix4(root),
      y = floorY(p);
    const m = new T.Matrix4().setPosition(p.x, y, p.z);
    block(m, bits.cyl, V(0, 0.14, 0), [0.46, 0.3, 0.46], [0, 0, 0], TIN);
    block(m, bits.cyl, V(0, 0.285, 0), [0.4, 0.03, 0.4], [0, 0, 0], colour);
    block(m, bits.cyl, V(0, 0.05, 0), [0.49, 0.04, 0.49], [0, 0, 0], '#6d727c');
  };
  return {
    chick,
    work({ c, root, pose, t, q }) {
      const S = SIZE(c),
        n = floor(t / SWING),
        u = t / SWING - n,
        sec = (a) => (u - a) * SWING;
      if (pose === 'quiet') {
        // it hatched while they slept, and does not know what to do about them
        const e = floor(hash(c.n, 54) * 60),
          [m, p] = place(root, -0.64, S * 1.0, S * 1.16, S * 0.56);
        eggs.done(m, e, 0, 3);
        const v = t * 0.5 + c.n * 9,
          k = floor(v),
          peep = hash(k, c.n) > 0.6 ? sp(v - k, 0.1, 0.2) * (1 - sp(v - k, 0.5, 0.6)) : 0,
          r = new T.Matrix4().extractRotation(root).setPosition(p.x, p.y + S * (-0.18 + 0.03 * sin(t * 2) + 0.05 * peep), p.z);
        r.scale(V(S * 0.92, S * 0.92, S * 0.92));
        chick(r, {
          look: mix(hash(k - 1, c.n), hash(k, c.n), sp(v - k, 0, 0.12)) * 1.6 - 0.8,
          nod: hash(k, 3) > 0.4 ? 0.42 : -0.05,
          open: peep,
          blink: (t * 0.7 + c.n) % 1 > 0.95,
        });
        once(c, 'q', v - k, 0.12, () => peep >= 0 && hash(k, c.n) > 0.6 && ctx.say('cheep', p, c.n));
        const [cap] = place(root, 0.1, S * 1.0, S * 1.16, S * 0.02, [2.75, 0.4, 0.15], 0.82);
        eggs.done(cap, e, 4, 6);
        return;
      }
      if (pose !== 'work') return;
      const kind = job(c.n);
      if (kind === 'paint') {
        const [egg, k] = round_(c, n),
          plain = bare(egg),
          paint = wet(egg, k),
          w = S * EGG.r,
          h = S * EGG.h;
        bucket(root, k < 6 ? paint : wet(egg + 1, 0));
        if (k < 6) {
          const hit = sp(u, STROKE - 0.005, STROKE + 0.01) * (1 - sp(u, STROKE + 0.02, STROKE + 0.16)),
            done = sp(u, STROKE, FALL - 0.02),
            rock = hit * 0.16 + 0.03 * sin(sec(STROKE) * 14) * (u > STROKE ? 1 - sp(u, STROKE, 0.75) : 0),
            [m, p] = place(root, EGG.z + 0.06 * hit, w * (1 + 0.05 * hit), h * (1 - 0.05 * hit), h * 0.47, [
              rock,
              ((k + es(sp(u, 0.86, 0.99))) * PI) / 3,
              0,
              'XYZ',
            ]);
          eggs.painted(m, (b, col) => (col < k || (col === k && done * 7.2 > 6 - b) ? pattern(egg, b, col) : plain));
          const e = sec(STROKE),
            top = V(0, 0.98, 0.84).applyMatrix4(root);
          burst(top, e, 12, [paint, dye(egg)[2]], n + c.n);
          const f = V(0, 0.03, -0.35).applyMatrix4(root);
          straw(f, sec(FALL), c.n, 0.7);
          return;
        }
        const shake = k === 6 ? sp(u, 0.2, 0.5) * (1 - sp(u, 0.5, 0.51)) : 0,
          open = k === 6 ? sp(u, 0.5, 0.515) : 1;
        if (k === 6 && !open) {
          const hop = abs(sin(u * 70)) * 0.07 * shake,
            [m, p] = place(root, EGG.z, w, h, h * 0.47 + hop, [
              0.1 * shake * sin(u * 97),
              (6 * PI) / 3,
              0.12 * shake * sin(u * 83),
            ]);
          eggs.painted(m, (b, col) => pattern(egg, b, col));
          once(c, 'k', u, 0.3, () => ctx.say('crack', p, c.n));
          return;
        }
        const e = k === 6 ? sec(0.5) : sec(0) + SWING * 0.5,
          [m, p] = place(root, EGG.z, w, h, h * 0.47),
          sink = k === 7 ? es(sp(u, 0.22, 0.46)) : 0;
        if (k === 6) once(c, 'k', u, 0.5, () => ctx.say('hatch', p, c.n));
        else c.sk = -1;
        if (sink < 1) {
          const lo = m.clone();
          lo.elements[13] -= sink * h * 0.62;
          eggs.done(lo, egg, 0, 3);
        }
        {
          const y = 3.1 * e - 4.2 * e * e,
            rest = y < -h * 0.3,
            q = 0.75,
            T0 = (3.1 + Math.sqrt(9.61 + 4 * 4.2 * h * 0.3)) / 8.4,
            f = min(e, T0),
            x = new T.Matrix4().makeRotationFromEuler(new T.Euler((f / T0) * 2.9, 0, (f / T0) * 0.3)),
            pos = p.clone().add(V(cos(c.n * 9) * q * f, (rest ? -h * 0.3 : y) - sink * 0.5, sin(c.n * 9) * q * f));
          x.scale(V(w, h, w));
          x.setPosition(pos);
          if (sink < 1) eggs.done(x, egg, 4, 6);
        }
        burst(p.clone().setY(p.y + 0.3), e, 14, [CREAM, pattern(egg, 4, 0), pattern(egg, 5, 0)], egg + c.n, 1.25);
        // out it comes, looks round, and tries the wings: too heavy for them, and goes all the same
        const off = k === 7 ? max(0, sec(0.05)) : 0,
          popped = es(min(1, e / 0.22)),
          away = off * off * 0.85,
          sway = sin(off * 3) * 0.35 * min(1, off),
          r = new T.Matrix4().makeRotationY(PI + (off ? sin(off * 2) * 0.5 : 0));
        r.premultiply(new T.Matrix4().extractRotation(root));
        const cp = V(
            p.x + sway,
            p.y -
              0.24 * S +
              0.3 * S * sin(min(1, e / 0.5) * PI) +
              (popped - 1) * 0.4 +
              away -
              (off > 0 && off < 0.5 ? 0.08 * sin(off * PI * 2) : 0),
            p.z - sway * 0.6,
          ),
          z = S * 0.92 * (1 - sp(away, 7, 10));
        r.setPosition(cp);
        r.scale(V(z, z, z));
        if (z > 0.02)
          chick(r, {
            flap: off ? sin(t * 34) : e < 0.6 ? sin(t * 30) * (1 - e / 0.6) : 0,
            look: off ? 0 : sin(e * 3.1) * 0.6,
            nod: off ? -0.25 : 0.22,
            open: (e > 0.35 && e < 0.75) || (off > 0.1 && off < 0.6) ? 1 : 0,
            legs: off,
            t,
          });
        if (off) burst(cp, (off * 1.1) % 0.8, 4, ['#f9c843'], floor((off * 1.1) / 0.8) + c.n, 0.3);
        if (k === 7) {
          once(c, 'v', u, 0.06, () => ctx.say('cheep', p, c.n));
          once(c, 'w', u, 0.5, () => ctx.say('heave', p, c.n));
          once(c, 'x', u, 0.93, () => ctx.say('knock', p, c.n));
          const up = sp(u, 0.46, 0.92),
            hh = es(up) + 0.02 * sin(u * 90) * (up > 0 && up < 1 ? 1 : 0);
          if (up > 0) {
            const [m2, p2] = place(root, EGG.z, w, h, h * (0.47 - (1 - hh) * 0.98), [
              0.05 * sin(u * 57) * (up < 1 ? 1 : 0),
              0,
              0,
            ]);
            eggs.painted(m2, () => bare(egg + 1));
            straw(p2.setY(floorY(p2)), ((sec(0.46) * 1.4) % 0.55) * (up < 1 ? 1 : 0), floor(u * 20) + c.n, 0.75);
          }
        } else {
          delete c.sv;
          delete c.sw;
          delete c.sx;
          straw(V(0, 0.03, -0.6).applyMatrix4(root), sec(0.64), c.n, 0.5);
        }
        return;
      }
      if (kind === 'roll') {
        const s = n & 1 ? -1 : 1,
          z = rollAt(u) * s,
          w = S * 1.06,
          over = sin(sp(u, FALL - 0.06, FALL + 0.07) * PI) * 0.1,
          egg = floor(hash(c.n, 55) * 60),
          total = z / 0.42,
          [m, p] = place(root, z, w, S * 1.3, S * 0.4 + over, [0, 0, 0]);
        const r = new T.Matrix4().makeRotationX(total).multiply(new T.Matrix4().makeRotationZ(PI / 2 - 0.05));
        r.premultiply(new T.Matrix4().extractRotation(root)).setPosition(p);
        r.scale(V(w, S * 1.3, w));
        eggs.painted(r, (b, col) => (b === 3 || b === 1 || b === 5 ? pattern(egg, b, col) : col % 2 ? dye(egg)[0] : dye(egg)[1]));
        straw(V(0, 0.03, 0).applyMatrix4(root), sec(FALL), c.n, 0.9);
        return;
      }
      const [k, b] = coat(c, n),
        w = S * 1.62,
        h = S * 1.95,
        [th] = tip(u),
        hit = sp(u, FALL - 0.005, FALL + 0.01) * (1 - sp(u, FALL + 0.02, 0.9)),
        [m] = place(root, 1.32, w, h, h * 0.47, [hit * 0.06 * cos(sec(FALL) * 16), hash(c.n, 8) * 3, 0]),
        done = sp(u, 0.04, 0.44);
      eggs.painted(m, (x, col) =>
        x < 3
          ? pattern(floor(hash(c.n, 58) * 40), x, col)
          : x > b || (x === b && done * 6 > (col + 3) % 6)
            ? pattern(k, x, col)
            : pattern(k - 1, x, col),
      );
      const L = ladder(th),
        a = L(-0.1),
        z = L(8.4);
      for (const s of [-1, 1]) span(root, ctx.P.box, V(s * 0.19, a.y, a.z), V(s * 0.19, z.y, z.z), 0.055, 0.055, '#9a7040');
      for (let i = 1; i < 9; i++) {
        const r = L(i - 0.2);
        span(root, ctx.P.box, V(-0.2, r.y, r.z), V(0.2, r.y, r.z), 0.045, 0.045, '#b58a52', V(0, 0, 1));
      }
      burst(L(7.2).applyMatrix4(root), sec(FALL), 8, [wet(k, b)], n + c.n, 0.7);
    },
  };
}
const CREAM = '#efe3c8';
