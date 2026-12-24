// Spring. A hen as big as a mountain sits where the mountain was, the pit is her nest, and the crew paints her eggs: as
// heavy as boulders, with brushes as big as themselves. Now and then one hatches under the brush.
//   egg.js  the shell and its dyes    hen.js  her    work.js  the three jobs in the nest    sound.js  the morning
import * as T from 'three';
import { V, Pool, block, span, mix } from '../../island/worker.js';
import { Eggs, bare, wet, INK, RED, YOLK, LEAF, CHALK } from './egg.js';
import { Hen } from './hen.js';
import { Work, working, brush, beats } from './work.js';
import { Morning } from './sound.js';
const { sin, cos, PI, abs, max, min, floor, hypot, atan2 } = Math,
  hash = (x, y = 0) => {
    const s = sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - floor(s);
  };
const STRAW = ['#c79f4e', '#b58a3f', '#d9b765', '#a67c38'],
  FLOOR = ['#a98645', '#a37f40', '#b08d4b', '#9d793c'],
  TWIG = ['#6f4f33', '#5a3e29', '#86623f', '#94744c'],
  GRASS = ['#6f9a3a', '#7fae43', '#5f8a35'],
  SNOW = '#e6eef4',
  HEN = [0.62, -0.1];
// where the last snow lies: in the shade behind the house, and up by the hen
const snow = (x, y) =>
  max(1 - hypot((x - 0.1) * 0.8, y - 3.9) / 1.15, 1 - hypot(x - 5.75, (y + 0.55) * 1.1) / 1.1) +
  0.35 * (hash(floor(x * 3), floor(y * 3)) - 0.5);
let kit = null; // what the running island draws eggs and birds with: one island at a time is drawn

const LOOK = (c) => {
  const n = c.n,
    q = (k) => hash(n, 60 + k);
  return {
    cloth: ['#3f5f86', '#6b7f4a', '#8a5a3a', '#4c5a73', '#77604a'][(q(1) * 5) | 0],
    shirt: ['#ece0c6', '#b9452f', '#e0b04a', '#dcd3bd', '#7f9a5a'][(q(2) * 5) | 0],
    boot: '#3a2a1e',
    belt: '#4a3524',
  };
};
const smock =
  (n) =>
  ({ R, P, hip, chest, ax, rt, fw, girth, breath }) => {
    // an apron, with the week's work on it
    const a = hip
        .clone()
        .addScaledVector(ax, -0.13)
        .addScaledVector(fw, 0.19 * girth),
      b = chest
        .clone()
        .addScaledVector(ax, -0.1)
        .addScaledVector(fw, 0.175 * girth + breath);
    const w = hip
      .clone()
      .addScaledVector(ax, 0.1)
      .addScaledVector(fw, 0.195 * girth);
    span(R, P.box, a, w, 0.37 * girth, 0.035, '#d3c19a', fw);
    span(R, P.box, w, b, 0.21 * girth, 0.03, '#d3c19a', fw);
    for (let i = 0; i < 4; i++) {
      const u = 0.06 + 0.4 * hash(n, 70 + i),
        p = a
          .clone()
          .lerp(b, u)
          .addScaledVector(rt, (hash(n, 80 + i) - 0.5) * 0.24)
          .addScaledVector(fw, 0.02),
        s = 0.03 + 0.045 * hash(n, 90 + i);
      span(
        R,
        P.box,
        p,
        p
          .clone()
          .addScaledVector(ax, s)
          .addScaledVector(rt, s * (hash(n, 95 + i) - 0.5) * 2),
        s * (0.6 + hash(n, 99 + i)),
        0.012,
        [RED, INK, YOLK, LEAF][((i + n * 7) | 0) % 4],
        fw,
      );
    }
  };
const hood =
  (n) =>
  ({ HR, P, h, hat }) => {
    for (const s of [1, -1])
      if (hash(n, 66) > 0.45) block(HR, P.box, h(s * 0.075, -0.012, 0.108), [0.045, 0.035, 0.012], [0, 0, 0], '#cf6a55');
    if (hat === 'hard') {
      const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(-0.1, n * 5, 0.06));
      m.scale(V(0.52, 0.6, 0.52));
      m.setPosition(0, 0.005, -0.012);
      m.premultiply(HR);
      kit.eggs.helmet(m);
      return true;
    } // half a shell for a helmet
    if (hat === 'cap') {
      if (hash(n, 65) > 0.42) {
        const c = [RED, INK, '#d9952a', LEAF][((n * 13) % 4) | 0]; // a påskkärring's scarf, beard or no beard
        block(HR, P.helm, h(0, 0.055, -0.02), [0.285, 0.27, 0.295], [0, 0, 0], c);
        block(HR, P.box, h(0, -0.02, -0.085), [0.262, 0.22, 0.12], [0, 0, 0], c);
        block(HR, P.box, h(0, 0.115, 0.105), [0.235, 0.035, 0.04], [0, 0, 0], CHALK);
        for (const s of [1, -1]) {
          block(HR, P.box, h(s * 0.122, -0.03, 0.02), [0.025, 0.2, 0.14], [0, 0, s * 0.12], c);
          block(HR, P.box, h(s * 0.05, -0.165, 0.1), [0.09, 0.045, 0.03], [0, 0, s * 0.5], c);
        }
        for (let i = 0; i < 5; i++) {
          const a = i * 1.257 + 0.5;
          block(HR, P.box, h(cos(a) * 0.105, 0.135, -0.02 + sin(a) * 0.108), [0.035, 0.035, 0.035], [0.4, a, 0.4], CHALK);
        }
        return true;
      }
      block(HR, P.helm, h(0, 0.085, -0.01), [0.255, 0.2, 0.265], [0, 0, 0], '#d8b566');
      block(HR, P.box, h(0, 0.092, 0), [0.44, 0.018, 0.44], [0.05, 0, 0.04], '#c9a350');
      block(HR, P.box, h(0, 0.108, 0), [0.262, 0.03, 0.27], [0, 0, 0], RED);
      return true;
    }
  }; // a straw hat

const mat4 = (R, p, r, s) => {
  const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(...r)).setPosition(p);
  m.scale(s);
  return m.premultiply(R);
};
function dress(c, pose, t, ctx) {
  const n = c.n,
    base = { colours: LOOK(c), coat: smock(n), hood: hood(n) },
    { eggs, bits } = kit,
    still = !c.go,
    paint = wet(n * 7, 0),
    egg = floor(hash(n, 57) * 60);
  if (pose === 'work') return { ...base, ...working(c, t, ctx) };
  if (pose === 'stand' || pose === 'drag' || pose === 'quiet')
    return {
      ...base,
      hold({ R, P, m }) {
        brush(R, P, m.ham[0], m.ham[1], m.ham[2], paint, 1, pose === 'stand' ? 0.5 : 0.2, pose === 'stand' ? 0.46 : 0.54);
        return true;
      },
    };
  if (pose === 'wait' && still)
    return {
      ...base,
      hold({ R }) {
        eggs.done(mat4(R, V(0, 0.15, -0.03), [0, n, 0], V(0.86, 0.58, 0.86)), egg);
        bits.nest.put(mat4(R, V(0, 0.03, -0.03), [0, n * 3, 0], V(0.92, 0.7, 0.92)), STRAW[egg % 4]);
      },
    }; // sat on it, like anybody who waits for an egg
  if (pose === 'carry')
    return {
      ...base,
      hold({ R, m }) {
        eggs.done(mat4(R, V(m.hx, 1.12, 0.04), [0, 0.08, PI / 2 + m.side], V(0.74, 0.92, 0.74)), egg);
        return true;
      },
    };
  if (pose === 'sleep')
    return {
      ...base,
      hat: 'hard',
      hold({ root }) {
        eggs.done(mat4(root, V(0, 0.27, 0.16), [-PI / 2, 0, 0], V(1.12, 1.42, 1.12)), egg, 0, 3);
        bits.nest.put(mat4(root, V(0, 0.05, 0.05), [0, n, 0], V(1.45, 1.1, 1.75)), STRAW[egg % 4]);
      },
    };
  if (pose === 'drink')
    return {
      ...base,
      hold({ R, P, out }) {
        const b = out.beer,
          a = out.tilt;
        block(R, P.box, b.clone().add(V(0, 0.06, 0.05)), [0.085, 0.3, 0.055], [0.5 - a * 1.9, 0, 0], '#c98f45');
        block(
          R,
          P.box,
          b.clone().add(V(0, 0.06 + 0.14 * cos(0.5 - a * 1.9), 0.05 + 0.14 * sin(0.5 - a * 1.9))),
          [0.09, 0.07, 0.06],
          [0.5 - a * 1.9, 0, 0],
          '#f7b02a',
        );
        return true;
      },
    };
  if (pose === 'ask')
    return {
      ...base,
      hold({ R, out }) {
        const p = out.lamp,
          m = mat4(R, p.clone().add(V(0, 0.02, 0)), [0, 0, 0.12], V(0.4, 0.4, 0.4));
        kit.glow.put(m, '#ffb552');
        kit.glow.put(mat4(R, p.clone().add(V(0.02, -0.02, 0.11)), [0, 0, 0.4], V(0.13, 0.11, 0.13)), '#e0742a');
      },
    }; // an egg held to a light, to see who is in it
  return base;
}

function land(ctx) {
  const { put, at, K, G, PIT, RP } = ctx,
    n = max(46, ctx.crew.size + 30),
    nestling = (() => {
      const g = new T.TorusGeometry(0.42, 0.13, 4, 9).rotateX(PI / 2).toNonIndexed(),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const h = hash(p.getX(i) * 9.1 + p.getY(i) * 3, p.getZ(i) * 7.7) - 0.5;
        p.setXYZ(i, p.getX(i) * (1 + 0.22 * h), p.getY(i) * (1 + 0.5 * h), p.getZ(i) * (1 + 0.22 * h));
      }
      g.computeVertexNormals();
      return g;
    })();
  const bits = {
      ball: ctx.moving('ball', n * 9),
      box: ctx.moving('box', n * 9),
      cyl: ctx.moving('cyl', n * 3),
      nest: ctx.moving(nestling, n),
    },
    eggs = Eggs(ctx, n),
    glow = ctx.moving(eggs.plain.m.geometry, 40, ctx.lit, false),
    Q = 0.45 + 0.55 * K;
  ctx.kit = { bits, eggs, glow, work: Work(ctx, eggs, bits), hen: Hen(ctx, at(HEN, -0.12), 0.76 * Q) };
  {
    const p = at(HEN);
    ctx.lamp(p.x + 2.9 * Q, 3.6 * Q, p.z + 2.1 * Q, 15, 7.5 * Q, '#ffc98a');
  }
  // what lies there by the hundred is a three-sided splinter, and the thin of it throws no shadow
  const blade = new T.CylinderGeometry(0.6, 0.6, 1, 3, 1, true).rotateX(PI / 2).toNonIndexed(),
    litter = (g, m, cast) => {
      const p = new Pool(g, m, ctx.mat);
      p.m.castShadow = cast;
      ctx.scene.add(p.m);
      p.begin();
      return p;
    },
    twigs = litter(blade, (420 * K) | 0, true),
    straws = litter(blade, (700 * K * K) | 0, false),
    small = litter(new T.ConeGeometry(0.5, 1, 5, 1, true).toNonIndexed(), (700 * K) | 0, false),
    bud = litter(new T.OctahedronGeometry(0.5), (300 * K) | 0, false),
    into = (pool, p, s, c, r = [0, 0, 0]) => block(I, pool, p, s, r, c);
  // the big lamp, moved off to the side: where it stands in the mine its pole goes right across the hen
  {
    const p = at([3.3, 5.0]),
      h = 3.05 * (0.5 + 0.5 * K),
      a = 0.95,
      f = new T.SpotLight('#ffc684', 0, 13.5 * K, 1.06, 0.75, 1.45),
      b = V(p.x + 0.36 * sin(a), h, p.z + 0.36 * cos(a));
    put(V(p.x, h / 2 - 0.5, p.z), [0.12, h + 1.2, 0.12], '#5d4329');
    put(V(p.x, p.y + 0.15, p.z), [0.4, 0.5, 0.4], '#75736f', [0, 0.4, 0], 'rock');
    put(V(p.x + 0.2 * sin(a), h + 0.11, p.z + 0.2 * cos(a)), [0.62, 0.32, 0.2], '#3a3632', [0.55, a, 0]);
    put(V(p.x + 0.31 * sin(a), h + 0.05, p.z + 0.31 * cos(a)), [0.5, 0.2, 0.06], '#fff0c8', [0.55, a, 0], 'box', I, true);
    f.position.copy(b);
    f.target.position.set(1.0 * K, -0.6, 0.9 * K);
    f.castShadow = true;
    f.shadow.mapSize.set(1024, 1024);
    f.shadow.bias = -0.002;
    f.shadow.normalBias = 0.03;
    f.shadow.camera.near = 0.4;
    ctx.scene.add(f, f.target);
    ctx.kit.flood = Object.assign(f, { base: 58 * K * K });
  }
  // the nest: twigs laid round the rim, the thick ones under, straw on top and a floor of it
  const J = ctx.rnd(77),
    lay = (pool, r, h, l, w, c, tilt) => {
      const a = J() * 2 * PI,
        R = r * (1 + (J() - 0.5) * 0.06),
        p = [PIT[0] + (cos(a) * R) / 0.97, PIT[1] + sin(a) * R],
        q = at(p);
      q.y = max(q.y, -0.3) + h;
      into(pool, q, [w, w, l], c, [(J() - 0.5) * tilt, -a + (J() - 0.5) * 0.75, 0]);
    };
  for (let i = 0; i < 210 * K; i++)
    lay(twigs, RP + 0.02 + J() * 0.22, 0.05 + J() * 0.16, 1.0 + J() * 0.9, 0.07 + 0.05 * J(), TWIG[(J() * 4) | 0], 0.3);
  for (let i = 0; i < 230 * K; i++)
    lay(straws, RP - 0.22 + J() * 0.35, 0.1 + J() * 0.18, 0.7 + J() * 0.7, 0.035 + 0.025 * J(), STRAW[(J() * 4) | 0], 0.6);
  for (let i = 0; i < 190 * K * K; i++) {
    const a = J() * 2 * PI,
      r = Math.sqrt(J()) * (RP - 0.3);
    into(
      straws,
      at([PIT[0] + cos(a) * r, PIT[1] + sin(a) * r], 0.02),
      [0.035, 0.025, 0.35 + 0.4 * J()],
      ['#bf9a50', '#957139', '#b48f48'][(J() * 3) | 0],
      [(J() - 0.5) * 0.25, J() * 3, 0],
    );
  }
  // straw under her, and a chute for what she lays
  for (let i = 0; i < 90 * K; i++) {
    const a = J() * 2 * PI,
      p = [HEN[0] + ((cos(a) * 1.55 + sin(a) * 0.85) * Q) / K, HEN[1] + ((-cos(a) * 1.55 + sin(a) * 0.85) * Q) / K];
    into(twigs, at(p, 0.08 + 0.22 * J()), [0.07, 0.07, 0.9 + 0.7 * J()], J() > 0.4 ? STRAW[(J() * 4) | 0] : TWIG[(J() * 4) | 0], [
      (J() - 0.5) * 0.8,
      J() * 3,
      0,
    ]);
  }
  // birches with the first leaves; some in blossom; the two in front are påskris, with feathers tied to them
  const leaf = ['#9cc142', '#b3d255', '#86b03a', '#c3da6a'],
    bloom = ['#f6e6df', '#eec9c4', '#fbf3ea', '#e6b0b0'];
  ctx.tree.forEach(({ p, s }, i) => {
    const front = p.x + p.z > 6.2 * K;
    if (front) {
      s = 0.95;
      if (abs(p.x - p.z) < 2.2 * K) p = at([12.0, 9.1]);
    }
    const white = !front && i % 3 === 1,
      h = (front ? 1.7 : 2.7) * s,
      bend = (J() - 0.5) * 0.16;
    for (let k = 0; k < 3; k++)
      put(
        V(p.x + bend * k * h * 0.3, p.y + h * (0.16 + 0.3 * k), p.z),
        [(0.17 - 0.035 * k) * s, h * 0.34, (0.17 - 0.035 * k) * s],
        white ? '#5d4433' : '#e9e4d8',
        [0, k, -bend],
        'cyl',
      );
    if (!white)
      for (let k = 0; k < 7; k++) {
        const a = J() * 6.3,
          y = 0.06 + 0.11 * k;
        put(
          V(p.x + bend * y * h + cos(a) * 0.072 * s, p.y + y * h, p.z + sin(a) * 0.072 * s),
          [0.08 * s, 0.035 * s, 0.08 * s],
          '#2f2a28',
          [0, a, 0],
        );
      }
    const m = front ? 9 : white ? 9 : 8;
    for (let k = 0; k < m; k++) {
      const a = k * 2.4 + i,
        r = (front ? 0.42 + 0.2 * hash(k, i) : 0.18 + 0.42 * hash(k, i)) * s,
        y = h * (0.66 + 0.5 * (k / m)),
        q = V(p.x + bend * y + cos(a) * r * (1.2 - k / m), p.y + y, p.z + sin(a) * r * (1.2 - k / m));
      span(I, twig(ctx), V(p.x + bend * y * 0.8, p.y + y * 0.72, p.z), q, 0.035 * s, 0.035 * s, white ? '#5d4433' : '#6a5a4e');
      if (front) {
        const c = [YOLK, RED, '#2f7fb8', CHALK, '#e2702a'][k % 5];
        for (const f of [-1, 0, 1])
          into(
            bud,
            q.clone().add(V(sin(a) * -f * 0.13, 0.14 - abs(f) * 0.05, cos(a) * f * 0.13)),
            [0.15, 0.5 - 0.1 * abs(f), 0.05],
            c,
            [0, -a - PI / 2, f * 0.62],
          );
      } else {
        const z = (white ? 0.52 : 0.46) * s * (1.15 - (0.5 * k) / m) * (0.8 + 0.4 * hash(i, k));
        put(q, [z, z * 0.78, z], (white ? bloom : leaf)[k % 4], [k, a, 0], 'rock');
        if (!white && k % 3 === 1)
          put(
            q.clone().add(V(0.2 * s * cos(a), -0.18 * s, 0.2 * s * sin(a))),
            [z * 0.5, z * 0.45, z * 0.5],
            leaf[(k + 1) % 4],
            [a, k, 0],
            'rock',
          );
      }
    }
  });
  // crocus and wood anemone, in drifts and not everywhere
  const drift = [
    [2.0, 11.2],
    [10.9, 10.6],
    [9.6, 11.4],
    [11.4, 6.9],
    [0.7, 10.2],
    [10.9, 1.4],
    [5.2, 11.4],
    [3.9, 4.5],
    [1.0, 7.0],
  ];
  drift.forEach(([x, y], d) => {
    const crocus = d % 3 !== 1;
    for (let i = 0; i < 15 * K; i++) {
      const a = J() * 6.3,
        r = ((0.75 * Math.sqrt(J())) / K) * 1.5,
        q = [x + cos(a) * r * 1.3, y + sin(a) * r];
      if (hypot(q[0] - 6, q[1] - 6) > 6.9 || ctx.pit(...q) > 0 || ctx.path(...q) < 0.4) continue;
      const p = at(q),
        z = 0.8 + 0.5 * J();
      if (crocus) {
        const c = ['#6d47a6', '#7f5bb8', '#efb42a', '#f1eaf4'][(d + ((J() * 2) | 0)) % 4];
        into(small, p.clone().add(V(0, 0.07, 0)), [0.1, 0.16, 0.1], '#6f9a45');
        into(bud, p.clone().add(V(0, 0.17 * z, 0)), [0.14 * z, 0.24 * z, 0.14 * z], c, [0.15, a, 0]);
      } else {
        into(small, p.clone().add(V(0, 0.035, 0)), [0.22 * z, 0.07, 0.22 * z], '#4f7a37', [0, a, 0]);
        into(small, p.clone().add(V(0, 0.1, 0)), [0.17 * z, 0.04, 0.17 * z], '#fbfaf3', [0.15, a, 0]);
        into(bud, p.clone().add(V(0, 0.125, 0)), [0.05, 0.04, 0.05], '#efc53a');
      }
    }
  });
  // what is left of the winter
  for (const [x, y, s] of [
    [0.05, 3.8, 0.85],
    [0.35, 4.15, 0.5],
    [5.7, -0.5, 0.8],
    [6.15, -0.35, 0.5],
    [5.35, -0.35, 0.45],
  ])
    put(at([x, y], 0.02), [s * 1.3, s * 0.3, s], SNOW, [0, x * 9, 0], 'rock');
  for (const p of [twigs, straws, small, bud]) p.end();
  // the big basket by the table
  const b = basket(ctx);
  put(b.clone().add(V(0, 0.24, 0)), [0.86, 0.48, 0.86], '#a87a42', [0, 0, 0], 'cyl');
  for (const y of [0.1, 0.28, 0.46]) put(b.clone().add(V(0, y, 0)), [0.93, 0.07, 0.93], '#7d5830', [0, y, 0], 'cyl');
}
const I = new T.Matrix4(),
  basket = (ctx) => {
    const t = ctx.spots.tables[0];
    return V(t.x + 0.3, ctx.G((t.x + 0.3) / ctx.K + 6, (t.z - 1.9) / ctx.K + 6), t.z - 1.9);
  };
const twig = (ctx) => ({
  put: (m, c) => {
    const p = V(0, 0, 0),
      q = new T.Quaternion(),
      s = V(1, 1, 1);
    m.decompose(p, q, s);
    const e = new T.Euler().setFromQuaternion(q, 'YXZ');
    ctx.put(p, [s.x, s.y, s.z], c, [e.x, e.y, e.z]);
  },
}); // span() into the still things

function frame(ctx, t, night) {
  const { eggs, bits, hen } = ctx.kit,
    egg = (p, w, h, r, n) => mat4(I, p, r, V(w, h, w));
  hen.frame(t, night);
  const { flood } = ctx.kit;
  flood.intensity = flood.base * mix(0.1, 0.92, night);
  ctx.glow(flood.position, 1.9, 0.8);
  // breakfast: one big soft-boiled egg a table, its top off, and soldiers of toast
  ctx.spots.tables.forEach((p, i) => {
    const y = p.y + 0.61;
    block(I, bits.cyl, V(p.x, y + 0.06, p.z), [0.36, 0.12, 0.36], [0, 0, 0], CHALK);
    block(I, bits.cyl, V(p.x, y + 0.15, p.z), [0.46, 0.08, 0.46], [0, 0, 0], RED);
    eggs.done(egg(V(p.x, y + 0.42, p.z), 0.74, 0.72, [0, i, 0]), i * 5 + 1, 0, 3);
    block(I, bits.ball, V(p.x, y + 0.47, p.z), [0.51, 0.12, 0.51], [0, 0, 0], '#fff8ea');
    block(I, bits.ball, V(p.x, y + 0.52, p.z), [0.36, 0.26, 0.36], [0, 0, 0], '#ffae1c');
    eggs.done(egg(V(p.x + 0.72, y + 0.16, p.z - 0.02), 0.62, 0.62, [PI - 0.3, 0, 0.2]), i * 5 + 1, 4, 6);
    for (let k = 0; k < 5; k++)
      block(
        I,
        bits.box,
        V(p.x - 0.62 + (k % 3) * 0.1, y + 0.04 + ((k / 3) | 0) * 0.06, p.z + 0.02),
        [0.075, 0.055, 0.3],
        [0, 0.1 * (k - 2), 0],
        k % 2 ? '#c98f45' : '#b87a35',
      );
  });
  {
    const b = basket(ctx);
    [
      [-0.2, 0.5, -0.12],
      [0.2, 0.5, -0.12],
      [0, 0.5, 0.2],
      [0.02, 0.74, 0],
    ].forEach(([x, y, z], i) => eggs.done(egg(b.clone().add(V(x, y, z)), 0.52, 0.56, [0.4 * i, i, 0.5 - 0.3 * i]), i * 3 + 2));
  }
  // what she lays comes down the chute by itself, and stops against the ones that came before
  const u = (t * 0.055) % 1,
    q = min(1, u / 0.62),
    s = min(1, q * 1.0) * 0.86,
    p = ctx.spots.rail(s),
    z = min(1, u * 14) * min(1, (1 - u) * 14),
    bump = u > 0.62 ? 0.05 * abs(sin((u - 0.62) * 60)) * max(0, 1 - (u - 0.62) * 9) : 0.02 * abs(sin(t * 9));
  const m = new T.Matrix4()
    .makeRotationFromEuler(new T.Euler(s * 15 * ctx.K, 0, 0))
    .multiply(new T.Matrix4().makeRotationZ(PI / 2))
    .premultiply(new T.Matrix4().makeRotationY(ctx.spots.railTurn))
    .setPosition(p.x, p.y + 0.36 + bump, p.z);
  if (z > 0.01) {
    m.scale(V(0.82 * z, 0.98 * z, 0.82 * z));
    eggs.plain.put(m, bare(floor(t * 0.055) * 2 + 1));
  }
  for (const [d, l, h, k] of [
    [0.94, -0.3, 0.32, 1],
    [0.955, 0.32, 0.32, 2],
    [1.0, 0.02, 0.33, 3],
  ]) {
    const r = ctx.spots.rail(d),
      a = ctx.spots.railTurn;
    eggs.plain.put(
      egg(V(r.x + cos(a) * l * 1.5, r.y + h, r.z - sin(a) * l * 1.5), 0.78, 0.92, [0.2 * k, k * 2, 1.3 + 0.1 * k]),
      bare(k * 2 + 1),
    );
  }
  // petals on their way down, only a few
  for (let i = 0; i < 16; i++) {
    const v = (t * 0.05 + hash(i, 2)) % 1,
      tr = ctx.tree[(i * 3 + 1) % ctx.tree.length];
    if (!tr) break;
    block(
      I,
      ctx.fx.chip,
      V(tr.p.x + sin(v * 9 + i) * 0.5 + v * 1.6, tr.p.y + 2.4 * tr.s * (1 - v) + 0.05, tr.p.z + cos(v * 7 + i) * 0.5 + v),
      [0.07, 0.02, 0.07],
      [v * 20, i, v * 13],
      '#f6dcd6',
    );
  }
}

export default {
  name: 'Spring',
  light: {
    night: { hemi: ['#7f97c4', '#4a4048', 1.55], key: ['#c3c8f2', 2.1, [-8, 8, 6]], warm: 0.92 },
    day: { hemi: ['#d3e6f2', '#8a8a55', 1.45], key: ['#ffe9bd', 3.4, [10, 8, 2]], warm: 0.1 },
  },
  sky: {
    night: 'radial-gradient(85% 62% at 50% 58%, #5b5d88, #333f68 48%, #161f3c)',
    day: 'linear-gradient(#7fb3d3, #c4dce0 55%, #f3ecd0)',
  },
  without: ['mountain', 'mine', 'cart', 'benches', 'barrel', 'trees', 'tents', 'rocks', 'flood'],
  paint: (c, what) =>
    what === 'grass'
      ? GRASS[['#5d7d3c', '#6f8d44', '#4d6d38'].indexOf(c)]
      : what === 'stone'
        ? { '#8d8a83': '#b0904f', '#75736f': '#8a6a3b', '#a19c92': '#c9a55c' }[c]
        : what === 'dirt'
          ? { '#8a6a45': '#8d6c44', '#7a5b3b': '#7b5b3a' }[c]
          : what === 'tufts'
            ? '#a5c653'
            : what === 'rails'
              ? c === '#8b8e96'
                ? '#b08a55'
                : '#7d5a38'
              : what === 'house'
                ? {
                    '#7a5a3b': '#a3372a',
                    '#6a4c31': '#922f24',
                    '#7d3a26': '#4b4a52',
                    '#8e4630': '#56555e',
                    '#4a3120': '#efe6d2',
                  }[c]
                : what === 'under' && c === '#4d6d38'
                  ? '#5f8a35'
                  : undefined,
  ground: (x, y, c, { pit, path, h }) => {
    const s = snow(x, y);
    if (pit > 0.02) return new T.Color(FLOOR[(h * 4) | 0]).lerp(c, pit < 0.3 ? 0.45 : 0.12);
    if (s > 0.3) return new T.Color(s > 0.42 ? SNOW : '#b9b48f');
    return s > 0.12 ? c.lerp(new T.Color('#8c8a52'), 0.6) : c;
  },
  land(ctx) {
    land(ctx);
  },
  frame(ctx, t, night) {
    frame(ctx, t, night);
  },
  dress(c, pose, t, ctx) {
    kit = ctx.kit;
    return dress(c, pose, t, ctx);
  },
  work: (ctx, o) => ctx.kit.work.work(o),
  beats,
  sound: Morning,
};
