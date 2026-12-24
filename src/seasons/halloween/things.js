// What there is on the island at Halloween: pumpkins, their faces, candy, the knife. Each is a few flat facets, drawn
// into one pool per shape, so sixty faces cost what one does.
import * as T from 'three';
import { V, block, mix, c01 } from '../../island/worker.js';
const { PI, sin, cos, sqrt, abs, max, min, floor } = Math,
  M = new T.Matrix4(),
  Q = new T.Matrix4(),
  E = new T.Euler(),
  Cc = new T.Color(),
  Cd = new T.Color();
export const rand = (a, b = 0) => {
  const s = sin(a * 127.1 + b * 311.7 + 4.7) * 43758.5453;
  return s - floor(s);
};
export const pick = (l, x) => l[min(l.length - 1, floor(x * l.length))];
export const blend = (a, b, k) => '#' + Cc.set(a).lerp(Cd.set(b), k).getHexString();
export const local = (root, p, r = [0, 0, 0], s = [1, 1, 1]) => {
  const m = new T.Matrix4().makeRotationFromEuler(E.set(r[0], r[1], r[2], 'YXZ'));
  m.scale(V(...s));
  m.setPosition(p.x, p.y, p.z);
  return root ? m.premultiply(root) : m;
};
/** Remembers what is drawn into it, for what stands still: drawn once, handed to the pool as it is every frame. */
export class Tape {
  constructor() {
    this.l = [];
  }
  put(m, c) {
    this.l.push([m.clone(), c]);
  }
  play(pool) {
    for (const [m, c] of this.l) pool.put(m, c);
  }
}

const SEG = 16,
  WIDE = 0.5,
  TALL = 0.39,
  rib = (a) => 1 + 0.055 * cos(a * 8); // eight ribs, and a hollow where the stem sits
const skin = (a, v) => {
  const y = sin(v) * TALL,
    r = WIDE * Math.pow(max(0, cos(v)), 0.72) * rib(a);
  return [sin(a) * r, y - 0.05 * max(0, sin(v)) ** 6, cos(a) * r];
};
function pumpkinShape() {
  const p = [],
    R = [-1.5, -0.95, -0.35, 0.3, 0.85, 1.32];
  for (let i = 0; i < R.length - 1; i++)
    for (let j = 0; j < SEG; j++) {
      const a = (j / SEG) * 2 * PI,
        b = ((j + 1) / SEG) * 2 * PI,
        q = [skin(a, R[i]), skin(b, R[i]), skin(b, R[i + 1]), skin(a, R[i + 1])];
      p.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
    }
  for (let j = 0; j < SEG; j++)
    p.push(...skin((j / SEG) * 2 * PI, 1.32), ...skin(((j + 1) / SEG) * 2 * PI, 1.32), 0, TALL - 0.07, 0);
  return geo(p);
}
const geo = (p) => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
};
function candyShape() {
  const o = new T.OctahedronGeometry(0.5, 1).attributes.position.array,
    p = [];
  for (let i = 0; i < o.length; i += 3) p.push(o[i] * 0.9, o[i + 1] * 0.78, o[i + 2] * 0.78);
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2,
        b = a + PI / 2,
        A = [s * 0.92, 0.42 * cos(a), 0.42 * sin(a)],
        B = [s * 0.92, 0.42 * cos(b), 0.42 * sin(b)],
        K = [s * 0.36, 0, 0];
      p.push(
        ...(s > 0 ? [...K, ...A, ...B] : [...K, ...B, ...A]),
        ...(s > 0 ? [s * 0.84, 0, 0, ...B, ...A] : [s * 0.84, 0, 0, ...A, ...B]),
      );
    }
  return geo(p);
}
const flat = (pts, d) => {
  const s = new T.Shape(pts.map((q) => new T.Vector2(...q))),
    g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  const n = g.index ? g.toNonIndexed() : g;
  n.computeVertexNormals();
  return n;
};
/** a round patch that is there in the middle and gone at the rim: fog, and the light a face throws */
function softShape() {
  const p = [],
    c = [],
    n = 14,
    R = [0, 0.28, 0.62, 1],
    A = [1, 0.72, 0.22, 0],
    v = (r, a, k) => {
      p.push(cos(a) * r * 0.5, sin(a) * r * 0.5, 0);
      c.push(1, 1, 1, k);
    };
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < n; j++) {
      const a = (j / n) * 2 * PI,
        b = ((j + 1) / n) * 2 * PI;
      v(R[i], a, A[i]);
      v(R[i + 1], a, A[i + 1]);
      v(R[i + 1], b, A[i + 1]);
      if (i) {
        v(R[i], a, A[i]);
        v(R[i + 1], b, A[i + 1]);
        v(R[i], b, A[i]);
      }
    }
  const g = geo(p);
  g.setAttribute('color', new T.Float32BufferAttribute(c, 4));
  return g;
}

export function kit(ctx) {
  const soft = (blending) =>
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        side: T.DoubleSide,
        blending,
      }),
    n = ctx.crew.size + 24;
  const k = {
    pumpkin: ctx.moving(pumpkinShape(), 150 + n * 2),
    candy: ctx.moving(candyShape(), 700 + n * 40),
    blade: ctx.moving(
      flat(
        [
          [-0.045, 0],
          [0.13, 0.02],
          [0.16, 0.16],
          [0.15, 0.46],
          [0.06, 0.68],
          [-0.045, 0.78],
        ],
        0.03,
      ),
      n * 2,
    ),
    rod: ctx.moving('cyl', 500 + n * 6),
    cut: ctx.moving('box', 1500 + n * 24, ctx.lit, false),
    tri: ctx.moving(
      flat(
        [
          [-0.5, -0.42],
          [0.5, -0.42],
          [0, 0.5],
        ],
        1,
      ),
      400 + n * 6,
      ctx.lit,
      false,
    ),
    fog: ctx.moving(softShape(), 160, soft(T.NormalBlending), false),
    aura: ctx.moving(softShape(), 260 + n * 6, soft(T.AdditiveBlending), false),
  };
  k.fog.m.renderOrder = 3;
  k.aura.m.renderOrder = 4;
  k.fog.m.material.opacity = 0.2;
  return k;
}

const HUES = ['#d9701f', '#cf5f1b', '#e08a2c', '#c4551d', '#d98438'],
  PALE = '#b9b89a';
export const hue = (s) => (rand(s, 3) > 0.93 ? PALE : pick(HUES, rand(s, 4)));
/** A pumpkin of its own colour. m: where its middle is, one unit wide. bare: the lid is off */
export function pumpkin(K, m, seed, { bare = 0, face, lit = 0, look = 0, col, hot = 0 } = {}) {
  K.pumpkin.put(m, col || hue(seed));
  if (!bare) stem(K, m, seed);
  else block(m, K.rod, V(0, TALL - 0.075, 0), [0.4, 0.03, 0.4], [0, 0, 0], blend('#5a2a10', '#ffb648', lit));
  if (face !== undefined) faceOn(K, m, seed, face, lit, look, hot);
}
export const stem = (K, m, seed) => {
  block(m, K.rod, V(0, TALL - 0.0, 0), [0.09, 0.14, 0.09], [0.18, seed * 3, 0.12], '#5f6b35');
  block(m, K.rod, V(0.035, TALL + 0.09, 0.02), [0.065, 0.1, 0.065], [0.3, seed * 3, -0.6], '#6f7a3f');
};
export const lid = (K, m, seed) => {
  block(m, K.rod, V(0, 0, 0), [0.42, 0.06, 0.42], [0, 0, 0], hue(seed));
  block(m, K.rod, V(0, 0.025, 0), [0.34, 0.06, 0.34], [0, 0, 0], hue(seed));
  stem(K, local(m, V(0, -TALL + 0.06, 0)), seed);
};
// one thing on the skin: at an angle round it, a height, so wide and so high, turned
const on = (K, m, a, y, w, h, turn, col, tri) => {
  const v = Math.asin(max(-0.95, min(0.95, y / TALL))),
    r = WIDE * Math.pow(cos(v), 0.72) * rib(a) * 0.985;
  const q = Q.makeRotationFromEuler(E.set(-v * 0.55, a, turn, 'YXZ'));
  q.scale(V(w, h, 0.05));
  q.setPosition(sin(a) * r, y, cos(a) * r);
  (tri ? K.tri : K.cut).put(M.multiplyMatrices(m, q), col);
};
/** A face, cut by somebody: no two alike. part: how much of it is cut yet (0 to 1), lit: how bright it is inside */
export function faceOn(K, m, seed, part, lit, look = 0, hot = 0) {
  const r = (k) => rand(seed, k),
    glow = lit > 0 ? blend('#1c0c06', hot ? '#ffe48c' : r(20) > 0.5 ? '#ffc443' : '#ffa62e', c01(lit)) : '#1c0c06',
    core = blend('#1c0c06', '#ffeaa0', c01(lit)),
    kind = floor(r(7) * 5),
    wide = 0.34 + 0.13 * r(8),
    ey = 0.085 + 0.05 * r(9),
    big = 0.16 + 0.07 * r(10),
    odd = r(11) > 0.7 ? 0.62 : 1,
    tilt = (r(12) - 0.35) * 0.9;
  [1, -1].forEach((s, i) => {
    if (part < 0.2 + i * 0.22) return;
    const z = big * (i ? odd : 1),
      a = s * wide + look;
    if (kind === 0) on(K, m, a, ey, z, z * 0.95, s * tilt, glow, 1);
    else if (kind === 1) on(K, m, a, ey, z, z * 0.9, PI + s * tilt * 0.6, glow, 1);
    else if (kind === 2) {
      on(K, m, a, ey, z * 1.1, z * 0.5, -s * 0.42, glow);
      on(K, m, a - s * 0.02, ey - 0.035, z * 0.55, z * 0.5, -s * 0.42, core);
    } else if (kind === 3) {
      on(K, m, a, ey, z * 0.72, z * 1.0, 0, glow);
      on(K, m, a, ey, z * 1.0, z * 0.68, 0, glow);
    } else {
      on(K, m, a, ey, z * 0.82, z * 0.82, PI / 4 + s * 0.2, glow);
    }
  });
  if (part > 0.55 && r(13) > 0.3) on(K, m, look, -0.012, 0.075, 0.075, r(13) > 0.7 ? PI : 0, core, 1);
  if (part < 0.62) return;
  const n = 9,
    grin = pick([0.1, 0.13, 0.08, -0.07, 0.015], r(14)),
    span = 0.52 + 0.26 * r(15),
    th = 0.055 + 0.05 * r(16),
    jag = r(17) > 0.5,
    cut = c01((part - 0.62) / 0.36),
    y0 = -0.15 - (grin < 0 ? 0.03 : 0) + (grin > 0.1 ? -0.01 : 0);
  if (kind === 3 && r(18) > 0.4) {
    on(K, m, look, y0, 0.17, 0.13, 0, glow);
    on(K, m, look, y0, 0.12, 0.18, 0, glow);
    return;
  }
  for (let i = 0; i < n * cut; i++) {
    const q = (i / (n - 1)) * 2 - 1,
      a = q * span + look,
      y = y0 + grin * (q * q - 0.35),
      slope = ((2 * grin * q) / (span * WIDE)) * 0.9,
      fat = th * (1 - 0.45 * q * q),
      tooth = jag ? 0 : (i + floor(r(19) * 3)) % 3 === 1 ? 1 : 0;
    on(
      K,
      m,
      a,
      y + (tooth ? (i % 2 ? 0.3 : -0.3) * fat : 0) + (jag ? (i % 2 ? 0.028 : -0.022) : 0),
      (span * WIDE * 2.25) / n,
      fat * (tooth ? 0.5 : 1),
      Math.atan(slope) + (jag ? (i % 2 ? -0.5 : 0.5) : 0),
      glow,
    );
  }
}
/** The light it throws: round itself, and on the ground in front. view: the eye */
export function shed(K, view, p, yaw, size, lit, ground = p.y) {
  if (lit <= 0.02) return;
  const f = V(sin(yaw), 0, cos(yaw)),
    c = (k) =>
      Cc.set('#ff8a26')
        .multiplyScalar(k * lit)
        .clone();
  K.aura.put(
    local(
      null,
      p.clone().addScaledVector(V(sin(view.yaw), 0.3, cos(view.yaw)), -0.12 * size),
      [-view.pitch, view.yaw, 0],
      [size * 2.5, size * 2.3, 1],
    ),
    c(0.42),
  );
  K.aura.put(
    local(
      null,
      V(p.x + f.x * size * 1.05, ground + 0.07, p.z + f.z * size * 1.05),
      [-PI / 2, yaw, 0],
      [size * 2.3, size * 2.9, 1],
    ),
    c(0.27),
  );
}
export const SWEETS = ['#f2708d', '#7fd6bb', '#ffd257', '#e0493c', '#f7efe0', '#79aee0', '#f2708d', '#ffd257'];
export const sweet = (K, m, p, z, seed, spin = 0) =>
  K.candy.put(local(m, p, [seed * 7 + spin, seed * 13, seed * 5 + spin * 0.7], [z, z, z]), pick(SWEETS, rand(seed, 6)));
/** The knife: from the end of the haft toward the point. Everything here is cut with one a size too big */
export function knife(K, P, root, end, dir, front, big = 1) {
  const x = V().crossVectors(dir, front).normalize(),
    z = V().crossVectors(x, dir).normalize(),
    b = V(),
    m = new T.Matrix4();
  const at = (d, o = 0) =>
      b
        .copy(end)
        .addScaledVector(dir, d * big)
        .addScaledVector(z, o * big)
        .clone(),
    box = (d, s, c, o = 0) => {
      m.makeBasis(x, dir, z);
      m.scale(V(s[0] * big, s[1] * big, s[2] * big));
      m.setPosition(at(d, o));
      P.box.put(Q.multiplyMatrices(root, m), c);
    };
  box(0.13, [0.055, 0.3, 0.075], '#4f3422');
  box(0.0, [0.065, 0.04, 0.095], '#8b8f8c');
  box(0.07, [0.06, 0.02, 0.08], '#b8a36a');
  box(0.19, [0.06, 0.02, 0.08], '#b8a36a');
  box(0.29, [0.075, 0.045, 0.15], '#7c8482');
  m.makeBasis(z, dir, x);
  m.scale(V(big, big, big));
  m.setPosition(at(0.3));
  K.blade.put(Q.multiplyMatrices(root, m), '#e2ecea');
}
export function lolly(K, root, p, tilt, seed) {
  const m = local(root, p, [-tilt, 0, 0]),
    c = pick(['#e0493c', '#f2708d', '#53b89a', '#ffb52e'], rand(seed, 2));
  block(m, K.rod, V(0, 0.02, 0), [0.025, 0.36, 0.025], [0, 0, 0], '#f1ead8');
  for (const [r, w, k] of [
    [0.27, 0.05, c],
    [0.19, 0.062, '#fbf3e2'],
    [0.11, 0.074, c],
  ])
    block(m, K.rod, V(0, 0.28, 0), [r, w, r], [PI / 2, 0, 0], k);
}
export function bucket(K, P, root, p, swing, seed) {
  const m = local(root, p, [swing, 0, 0]);
  P.limb.put(local(m, V(0, -0.2, 0), [0, 0, 0], [0.27, 0.22, 0.27]), '#3b4043');
  block(m, K.rod, V(0, -0.09, 0), [0.285, 0.025, 0.285], [0, 0, 0], '#7d8583');
  for (const s of [-1, 1]) block(m, P.box, V(s * 0.075, -0.035, 0), [0.018, 0.15, 0.018], [0, 0, s * 0.9], '#7d8583');
  for (let i = 0; i < 9; i++)
    sweet(K, m, V((rand(i, seed) - 0.5) * 0.19, -0.065 + 0.035 * rand(i, 9), (rand(i, 4) - 0.5) * 0.19), 0.055, i + seed);
}
