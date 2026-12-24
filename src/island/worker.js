// The worker: a low-poly brute with real joints. A pose says where hips, feet and hands are at a moment; the limbs are
// solved to reach them, so a heavy thing can be made to look heavy. Everything is written into shared pools of boxes.
import * as T from 'three';
const V = (x, y, z) => new T.Vector3(x, y, z),
  PI = Math.PI,
  { sin, cos, max, min, abs, pow } = Math;
const c01 = (x) => max(0, min(1, x)),
  sp = (t, a, b) => c01((t - a) / (b - a)),
  es = (t) => t * t * (3 - 2 * t),
  mix = (a, b, t) => a + (b - a) * t;
export { V, c01, sp, es, mix };

// one draw call per shape, however many workers there are
export class Pool {
  constructor(geo, n, mat) {
    this.m = new T.InstancedMesh(geo, mat, n);
    this.m.castShadow = this.m.receiveShadow = true;
    this.m.frustumCulled = false;
    this.m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.i = 0;
    this.n = n;
    this.c = new T.Color();
    this.m.setColorAt(0, this.c);
  }
  begin() {
    this.i = 0;
  }
  end() {
    this.m.count = this.i;
    this.m.instanceMatrix.needsUpdate = true;
    this.m.instanceColor.needsUpdate = true;
  }
  put(mat, col) {
    if (this.i >= this.n) return;
    this.m.setMatrixAt(this.i, mat);
    this.c.set(col);
    if (Pool.pale) this.c.lerp(Pool.to, Pool.pale);
    this.m.setColorAt(this.i++, this.c);
  }
}
Pool.pale = 0;
Pool.to = new T.Color('#cdc6b9'); // the pale world takes the colour out of everyone
// the same interface, written into one mesh: a whole figure that can be repeated by the thousand
export class Baked {
  constructor(max) {
    this.g = new T.BufferGeometry();
    this.p = new Float32Array(max * 3);
    this.c = new Float32Array(max * 3);
    this.g.setAttribute('position', new T.BufferAttribute(this.p, 3));
    this.g.setAttribute('color', new T.BufferAttribute(this.c, 3));
    this.n = 0;
  }
  begin() {
    this.n = 0;
  }
  end() {
    this.g.setDrawRange(0, this.n);
    this.g.attributes.position.needsUpdate = this.g.attributes.color.needsUpdate = true;
  }
  as(geo) {
    const src = geo.attributes.position.array,
      v = new T.Vector3(),
      c = new T.Color();
    return {
      put: (m, col) => {
        c.set(col);
        if (Pool.pale) c.lerp(Pool.to, Pool.pale);
        for (let i = 0; i < src.length; i += 3) {
          v.set(src[i], src[i + 1], src[i + 2]).applyMatrix4(m);
          const k = this.n++ * 3;
          this.p[k] = v.x;
          this.p[k + 1] = v.y;
          this.p[k + 2] = v.z;
          this.c[k] = c.r;
          this.c[k + 1] = c.g;
          this.c[k + 2] = c.b;
        }
      },
    };
  }
}
const X = V(),
  Y = V(),
  Z = V(),
  M = new T.Matrix4(),
  S = new T.Matrix4(),
  Q = new T.Matrix4();
export function shapes(mat, n) {
  const box = new T.BoxGeometry(1, 1, 1);
  const p = box.attributes.position; // a box with its corners knocked in, so light finds an edge
  const torso = new T.CylinderGeometry(0.62, 0.46, 1, 6, 1);
  torso.rotateY(PI / 6);
  const limb = new T.CylinderGeometry(0.5, 0.4, 1, 6, 1),
    ball = new T.IcosahedronGeometry(0.5, 1),
    helm = new T.SphereGeometry(0.5, 8, 3, 0, 2 * PI, 0, PI / 2);
  const f = (g) => {
    g = g.index ? g.toNonIndexed() : g;
    g.computeVertexNormals();
    return g;
  };
  return {
    box: new Pool(f(box), n * 20, mat),
    torso: new Pool(f(torso), n * 2, mat),
    limb: new Pool(f(limb), n * 10, mat),
    ball: new Pool(f(ball), n * 6, mat),
    helm: new Pool(f(helm), n * 2, mat),
  };
}
// a part from A to B, thick w by d, its front turned to `front`
export function span(root, pool, A, B, w, d, col, front = V(0, 0, 1), over = 0) {
  Y.subVectors(B, A);
  const l = Y.length() || 1e-4;
  Y.divideScalar(l);
  X.crossVectors(Y, front);
  if (X.lengthSq() < 1e-5) X.set(1, 0, 0);
  X.normalize();
  Z.crossVectors(X, Y);
  M.makeBasis(X, Y, Z);
  M.scale(V(w, l + over, d));
  M.setPosition((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  pool.put(Q.multiplyMatrices(root, M), col);
}
const E = new T.Euler();
export function block(root, pool, p, s, r, col) {
  M.makeRotationFromEuler(E.set(r[0], r[1], r[2], 'YXZ'));
  M.scale(V(s[0], s[1], s[2]));
  M.setPosition(p.x, p.y, p.z);
  pool.put(Q.multiplyMatrices(root, M), col);
}
export function reach(a, b, l1, l2, hint) {
  // where the elbow goes, and how far the hand gets
  const d = V().subVectors(b, a);
  let l = d.length();
  d.divideScalar(l || 1);
  l = min(l, (l1 + l2) * 0.999);
  l = max(l, abs(l1 - l2) + 0.01);
  const x = (l1 * l1 - l2 * l2 + l * l) / (2 * l),
    h = Math.sqrt(max(0, l1 * l1 - x * x)),
    n = hint.clone().addScaledVector(d, -hint.dot(d)).normalize();
  return [a.clone().addScaledVector(d, x).addScaledVector(n, h), a.clone().addScaledVector(d, l)];
}

const SKIN = ['#c98d64', '#e0ab82', '#8f5a3b', '#b87a53', '#d99c74'],
  WORK = ['#46617c', '#5a6b52', '#7a5a3c', '#54506b', '#3f5f63'],
  HAIR = ['#3a2417', '#7a3b1d', '#1d1a1a', '#a8793e', '#8c8378'];
export const SWING = 3.6,
  HEAVE = 0.2,
  HIT = 0.42,
  LAND_AT = 0.685; // seconds for one blow, and when in it things happen
// One blow, from the drag to the drag. The head lies behind on the ground, comes over the top, and takes its owner along:
// for most of a second both feet are in the air. Then it is hauled round to the back again.
//  u     hy    hz    lean  end of the haft     ang    az   right foot   left foot    look  mouth
export const BLOW = [
  [0.0, 0.385, 0.0, 0.62, -0.1, 0.47, -0.1, 3.45, 0, 0.05, 0.22, 0.05, -0.24, -0.1, 0.15],
  [0.08, 0.37, 0.04, 0.78, -0.08, 0.48, -0.07, 3.45, 0, 0.05, 0.24, 0.05, -0.26, -0.05, 0.6],
  [0.14, 0.39, 0.0, 0.6, -0.1, 0.47, -0.1, 3.45, 0, 0.05, 0.24, 0.05, -0.26, -0.1, 0.2],
  [0.27, 0.35, 0.08, 0.92, -0.05, 0.56, -0.01, 3.28, 0, 0.05, 0.3, 0.05, -0.3, 0.05, 1],
  [0.355, 0.46, 0.02, 0.02, 0, 1.18, 0.02, 1.95, 0, 0.05, 0.2, 0.05, -0.22, 0.3, 0.9],
  [HIT, 0.43, 0.1, 0.82, 0, 0.72, 0.22, -0.42, 0, 0.06, 0.1, 0.2, -0.36, -0.1, 1],
  [0.5, 1.28, -0.02, 2.02, 0, 1.07, 0.505, -0.95, 0, 1.66, -0.22, 1.58, -0.12, 0.5, 1],
  [0.6, 1.36, 0.05, 2.25, 0, 1.12, 0.58, -1.06, 0, 1.74, -0.18, 1.7, -0.04, 0.6, 1],
  [LAND_AT, 0.31, -0.1, 0.5, 0, 0.72, 0.22, -0.42, 0, 0.05, 0.08, 0.05, -0.26, -0.2, 0.2],
  [0.73, 0.42, -0.05, 0.34, 0, 0.71, 0.2, -0.42, 0, 0.05, 0.08, 0.05, -0.26, 0, 0.1],
  [0.9, 0.385, 0.0, 0.56, -0.1, 0.47, -0.1, -0.31, -PI, 0.05, 0.2, 0.05, -0.24, -0.2, 0.5],
  [1.0, 0.385, 0.0, 0.62, -0.1, 0.47, -0.1, -0.31, -PI, 0.05, 0.22, 0.05, -0.24, -0.1, 0.15],
];
const EASE = [es, es, es, (x) => pow(x, 1.7), (x) => x, (x) => 1 - pow(1 - x, 2), es, (x) => pow(x, 1.8), es, es, es];
const IRON = '#59606b',
  WOOD = '#8a5a32';

// the hammer: from the end of the haft toward the head
export function sledge(root, P, end, dir, front, big = 1) {
  const head = end.clone().addScaledVector(dir, 0.86);
  span(root, P.limb, end, head, 0.042, 0.042, WOOD);
  const side = V().crossVectors(dir, front).normalize(),
    up = V().crossVectors(side, dir).normalize();
  const a = head.clone().addScaledVector(up, -0.21 * big),
    b = head.clone().addScaledVector(up, 0.21 * big);
  span(root, P.box, a, b, 0.2 * big, 0.2 * big, IRON, dir);
  span(
    root,
    P.box,
    a.clone().addScaledVector(up, -0.025),
    a.clone().addScaledVector(up, 0.035),
    0.235 * big,
    0.235 * big,
    '#8b939f',
    dir,
  );
  span(
    root,
    P.box,
    b.clone().addScaledVector(up, -0.035),
    b.clone().addScaledVector(up, 0.025),
    0.235 * big,
    0.235 * big,
    '#8b939f',
    dir,
  );
  return head;
}

/** What a season may hand in on top (o), each of them optional; without any of it this is the miner.
    colours {skin, cloth, shirt, hair, boot, belt, beard, girth}   act(m, out): change the pose, m holds hips, feet, hands, lean, look…
    coat({R, P, …}): more on the body   hood({HR, P, h, out, hat}): the hat, true if it is its own
    hold({R, root, P, m, out}): what is in the hands, true if it is its own */
/** Draw one worker. o: {root, pose, t (its own clock), id (a number that makes it itself), hat, thing, step (walked length), look} ; returns what it did: {hit, lamp, light} */
export function worker(P, o) {
  const { root, pose, t, id } = o,
    r = (k) => {
      const s = sin(id * 127.1 + k * 311.7) * 43758.5453;
      return s - Math.floor(s);
    },
    out = {};
  const L = o.colours || {},
    girth = (0.92 + 0.34 * r(1)) * (L.girth || 1),
    skin = L.skin || SKIN[(r(2) * 5) | 0],
    cloth = L.cloth || WORK[(r(3) * 5) | 0],
    hair = L.hair || HAIR[(r(4) * 5) | 0],
    shirt = o.shirt || L.shirt || (r(5) > 0.5 ? '#c9b89a' : '#8d3b2c'),
    beard = o.beard ?? L.beard ?? r(6) > 0.42,
    boot = L.boot || '#2b211b';
  let hy = 0.43,
    hz = 0,
    hx = 0,
    lean = 0.1,
    twist = 0,
    side = 0,
    look = [0, 0],
    breath = sin(t * 1.7 + id) * 0.012,
    feet = [V(0.12, 0.05, 0.02), V(-0.12, 0.05, -0.03)],
    hand = [V(0.33, 0.38, 0.12), V(-0.33, 0.38, 0.12)],
    arms = [V(1, -0.2, -0.6), V(-1, -0.2, -0.6)],
    ham = null,
    tired = 0,
    eyes = 1,
    mouth = 0,
    kneeHint = V(0, 0.1, 1),
    flip = 0;
  if (pose === 'still') {
    lean = 0.1;
    hand = [V(0.3, 0.36, 0.03), V(-0.3, 0.36, 0.03)];
    look = [0, mix(-0.34, 0.16, o.wake || 0)];
    feet = [V(0.12, 0.05, 0), V(-0.12, 0.05, 0)];
    breath *= o.wake || 0;
  } else if (pose === 'stumble') {
    // u: 0 walking, .3 the foot catches, .55 flat, .8 up on the hands, 1 standing again and not too proud
    const u = o.u,
      k = o.step * 6,
      a = sin(k) * (1 - sp(u, 0.24, 0.34)),
      arms0 = sp(u, 0.28, 0.38) * (1 - sp(u, 0.5, 0.56)),
      down = sp(u, 0.5, 0.56) * (1 - es(sp(u, 0.7, 0.92)));
    lean = 0.2 + 0.3 * arms0;
    hy = 0.42 - 0.02 * arms0;
    feet = [
      V(0.11, 0.05 + 0.09 * max(0, cos(k)) * (1 - sp(u, 0.24, 0.3)), 0.2 * a),
      V(-0.11, 0.05 + 0.22 * arms0, -0.2 * a - 0.22 * arms0),
    ];
    hand = [
      V(0.33, 0.42, -0.24 * a)
        .lerp(V(0.5, 0.8 + 0.28 * sin(u * 120), 0.1 + 0.3 * cos(u * 120)), arms0)
        .lerp(V(0.34, 0.92, 0.2), down),
      V(-0.33, 0.42, 0.24 * a)
        .lerp(V(-0.5, 0.8 - 0.28 * sin(u * 120), 0.1 - 0.3 * cos(u * 120)), arms0)
        .lerp(V(-0.34, 0.92, 0.2), down),
    ];
    if (u > 0.92) {
      const w = sp(u, 0.92, 1);
      hand = [V(0.33, 0.4, 0.05), V(0.02, mix(0.42, 1.0, w), mix(0.1, 0.16, w))];
      hand[1].x = -0.1;
      look = [0, -0.05];
    }
    mouth = arms0;
    look[1] += 0.2 * arms0;
  } else if (pose === 'work') {
    const u = (((t % SWING) + SWING) % SWING) / SWING;
    let n = 0;
    while (n < BLOW.length - 2 && u >= BLOW[n + 1][0]) n++;
    const A = BLOW[n],
      B = BLOW[n + 1],
      q = EASE[n](sp(u, A[0], B[0])),
      k = (i) => mix(A[i], B[i], q),
      air = sp(u, HIT, 0.49) * (1 - sp(u, 0.62, LAND_AT)),
      strain = sp(u, 0.15, 0.24) * (1 - sp(u, 0.27, 0.33)),
      pant = sp(u, 0.72, 0.9) + (1 - sp(u, 0, 0.1));
    hy = k(1);
    hz = k(2);
    lean = k(3);
    const ang = k(7),
      az = k(8),
      shake = strain * sin(t * 43) * 0.014,
      end = V(k(4) + shake, k(5), k(6)),
      dir = V(sin(az) * cos(ang), sin(ang), cos(az) * cos(ang)).normalize();
    const kick = air * sin(t * 24 + id) * 0.17;
    feet = [V(0.12 + 0.1 * air, k(9) + kick * 0.4, k(10) + kick), V(-0.12 - 0.1 * air, k(11) - kick * 0.4, k(12) - kick)];
    twist = -0.75 * sin(sp(u, 0.73, 0.9) * PI) + 0.1 * strain;
    side = shake * 2;
    ham = [end, dir, az ? V(0, 1, 0) : V(0, cos(ang), -sin(ang))];
    const slide = mix(0.34, 0.14, sp(u, 0.3, 0.4) * (1 - sp(u, 0.66, 0.74)));
    hand = [end.clone().addScaledVector(dir, 0.05), end.clone().addScaledVector(dir, slide)];
    look = [0, k(13)];
    mouth = k(14);
    arms = [V(1, 0.1, -0.5), V(-1, 0.1, -0.5)];
    eyes = 1 + 0.7 * air;
    tired = 0.5 * strain;
    flip = air * (lean - 0.4);
    out.u = u;
    breath *= 1 + 3 * pant;
  } else if (pose === 'drag') {
    // the hammer is too heavy to lift; it comes along on the ground
    const k = o.step * 5.2,
      a = sin(k),
      heave = pow(max(0, sin(k * 2 - 0.6)), 2);
    lean = 0.62 + 0.12 * heave;
    hy = 0.385 + 0.025 * abs(cos(k));
    hz = 0.03 * heave;
    twist = -0.34 + 0.12 * a;
    side = 0.07 * a;
    feet = [V(0.12, 0.05 + 0.08 * max(0, cos(k)), 0.22 * a), V(-0.12, 0.05 + 0.08 * max(0, -cos(k)), -0.22 * a)];
    const g = V(-0.17, 0.4 + 0.03 * heave, -0.27),
      head = V(-0.2 + 0.03 * a, 0.05, -1.1 + 0.06 * heave),
      dir = head.clone().sub(g).normalize();
    ham = [g.clone().addScaledVector(dir, -0.05), dir, V(0, 1, 0)];
    hand = [V(0.0, 0.46, -0.22).lerp(g, 0.75), g];
    hand[0] = V(0.3, 0.36, 0.24 * -a + 0.12);
    look = [0, -0.12 - 0.1 * heave];
    mouth = heave;
    tired = 0.5;
  } else if (pose === 'walk') {
    const k = o.step * 6,
      a = sin(k);
    lean = 0.22;
    hy = 0.42 + 0.02 * abs(cos(k));
    side = 0.06 * a;
    twist = 0.15 * a;
    feet = [V(0.11, 0.05 + 0.09 * max(0, cos(k)), 0.2 * a), V(-0.11, 0.05 + 0.09 * max(0, -cos(k)), -0.2 * a)];
    hand = [V(0.33, 0.42, -0.24 * a), V(-0.33, 0.42, 0.24 * a)];
    if (o.area === 'front') {
      // on the way to you, with the lantern already lit
      lean = 0.12;
      hand[0] = V(0.36, 0.98 + 0.02 * a, 0.34);
      out.lamp = hand[0].clone().add(V(0.02 + 0.03 * a, -0.19, 0.03 + 0.03 * cos(k)));
    }
  } else if (pose === 'carry') {
    // a block on the shoulders, and knees that have opinions
    const k = o.step * 6.4,
      w = o.moving ? 1 : 0.0,
      a = sin(k),
      q = sin(t * 9.3 + id) * 0.012 + sin(t * 23) * 0.005;
    hy = 0.37 + 0.015 * sin(t * 3 + id);
    lean = 0.4;
    side = q * 3 + 0.05 * a * w;
    feet = [
      V(0.16, 0.05 + 0.07 * w * max(0, cos(k)), 0.05 + 0.16 * a * w),
      V(-0.16, 0.05 + 0.07 * w * max(0, -cos(k)), -0.05 - 0.16 * a * w),
    ];
    hx = q;
    hand = [V(0.27, 0.98, 0.12), V(-0.27, 0.98, 0.12)];
    arms = [V(1, -0.3, 0.2), V(-1, -0.3, 0.2)];
    look = [0, 0.1];
    mouth = 0.6;
    kneeHint = V(0, 0.1, 1);
    out.load = 1;
  } else if (pose === 'stand') {
    // in the queue: both hands and the chin on the haft
    const s = sin(t * 0.5 + id * 3);
    lean = 0.26;
    hx = 0.025 * s;
    side = -0.04 * s;
    ham = [V(0, 0.82, 0.3), V(0.0, -1, 0.08).normalize(), V(0, 0, 1)];
    hand = [V(0.05, 0.8, 0.3), V(-0.05, 0.845, 0.3)];
    arms = [V(1, -0.4, 0), V(-1, -0.4, 0)];
    look = [0.5 * sin(t * 0.31 + id * 7), -0.12 + 0.06 * sin(t * 0.8 + id)];
    feet[0].y += 0.03 * max(0, sin(t * 5 + id)) * (sin(t * 0.4 + id) > 0.2 ? 1 : 0);
    tired = 0.4;
    eyes = sin(t * 0.23 + id * 5) > 0.3 ? 0.25 : 1;
  } else if (pose === 'wait' || pose === 'rest') {
    // on a bench
    hy = 0.36;
    hz = -0.02;
    lean = pose === 'rest' ? -0.16 : 0.3;
    const tap = max(0, sin(t * 7 + id)) * 0.035 * (sin(t * 0.37 + id * 2) > 0 ? 1 : 0);
    feet = [V(0.13, 0.05 + tap, 0.34), V(-0.13, 0.05, 0.36)];
    look = [0.6 * sin(t * 0.27 + id * 4), pose === 'rest' ? 0.1 : -0.1 + 0.12 * sin(t * 0.5 + id)];
    if (pose === 'wait') {
      hand = [V(0.12, 0.44, 0.26), V(-0.12, 0.44, 0.26)];
      if (r(9) > 0.55) {
        hand = [V(0.1, 0.6, 0.27), V(-0.1, 0.6, 0.27)];
        look = [0, -0.25];
        lean = 0.55;
        eyes = 0.2;
      }
    } else {
      const sip = es(sp((t * 0.16 + r(8)) % 1, 0.55, 0.68)) * (1 - es(sp((t * 0.16 + r(8)) % 1, 0.8, 0.92)));
      hand = [V(0.24, mix(0.5, 0.86, sip), mix(0.3, 0.24, sip)), V(-0.34, 0.44, 0.02)];
      look[1] += 0.35 * sip;
      out.mug = hand[0].clone().add(V(0, 0.06, 0.03));
    }
  } else if (pose === 'drink') {
    // o.beat is shared with whoever sits across, so they toast each other
    const u = (t * 0.115 + o.beat) % 1,
      up = (a, b, c, d) => es(sp(u, a, b)) * (1 - es(sp(u, c, d))),
      mine = o.first ? up(0.08, 0.14, 0.22, 0.28) : up(0.12, 0.18, 0.27, 0.33),
      toast = up(0.8, 0.86, 0.92, 0.97),
      laugh = up(0.42, 0.46, 0.62, 0.68),
      gulp = up(0.94, 0.97, 0.995, 1) * 0;
    hy = 0.36;
    hz = -0.02;
    lean = 0.16 + 0.22 * toast - 0.22 * laugh - 0.08 * mine;
    hx = 0;
    const ha = laugh * sin(t * 19 + id) * 0.02;
    hy += abs(ha) * 0.5;
    feet = [V(0.13, 0.05, 0.3), V(-0.13, 0.05, 0.34)];
    hand = [
      V(0.2, 0.67, 0.36)
        .lerp(V(0.07, 0.92, 0.25), mine)
        .lerp(V(0.03, 1.04, 0.6), toast),
      V(-0.24, 0.6 + 0.16 * laugh * max(0, sin(t * 19)), 0.36),
    ];
    arms = [V(1, -0.4, -0.3), V(-1, -0.4, -0.3)];
    look = [0.18 * sin(t * 0.5 + id) * (1 - toast), 0.04 + 0.38 * mine + 0.3 * laugh + 0.1 * toast + ha * 3];
    mouth = max(laugh * (0.6 + 0.4 * sin(t * 19)), toast * 0.8);
    eyes = 1 - 0.75 * laugh;
    out.beer = hand[0].clone().add(V(0, 0.05, 0.05));
    out.tilt = mine * 1.0;
    out.toast = u;
  } else if (pose === 'quiet') {
    // sat against the rock, done for
    const b = sin(t * 2.6 + id);
    hy = 0.15;
    hz = -0.1;
    lean = -0.1 + 0.05 * b;
    feet = [V(0.17, 0.05, 0.52), V(-0.19, 0.05, 0.46)];
    hand = [V(0.3, 0.1, 0.1), V(-0.26, 0.16, 0.3)];
    if (sin(t * 0.5 + id) > 0.55) hand[0] = V(0.1, 0.74, 0.16);
    look = [0.12, -0.42 + 0.1 * b];
    breath = 0.035 * b;
    ham = [V(-0.42, 0.06, 0.3), V(0.12, 0.02, -1).normalize(), V(0, 1, 0)];
    tired = 1;
    eyes = 0.15;
    mouth = 0.8;
  } else if (pose === 'sleep') {
    hy = 0.15;
    lean = 0;
    feet = [V(0.13, 0.1, 0.48), V(-0.13, 0.1, 0.48)];
  } else if (pose === 'knock') {
    const u = (t * 0.45 + r(3)) % 1,
      k = u < 0.4 ? abs(sin(u * 5 * PI)) : 0;
    lean = 0.16;
    hand = [V(0.13, 0.78, 0.26 + 0.1 * k), V(-0.3, 0.4, 0.08)];
    arms[0] = V(1, -0.8, -0.2);
    look = [0.1, 0.16];
    if (u > 0.6) look = [-0.7 * sin(((u - 0.6) / 0.4) * PI), 0.05];
  } else if (pose === 'ask') {
    const w = (t * 0.22 + r(5)) % 1,
      wave = w > 0.55 ? 1 : 0;
    lean = 0.02;
    side = 0.05 * sin(t * 1.3 + id);
    hand = [V(0.36, 1.08 + 0.015 * sin(t * 2), 0.22), wave ? V(-0.4 + 0.1 * sin(t * 11), 1.02, 0.1) : V(-0.23, 0.47, 0.05)];
    arms = [V(1, -0.6, 0), wave ? V(-1, -0.5, 0) : V(-1, 0.3, -0.7)];
    feet[1].y += wave ? 0 : 0.04 * max(0, sin(t * 8));
    look = [0, 0.16];
    mouth = wave;
    out.lamp = hand[0].clone().add(V(0.03, -0.19, 0.03));
  } else if (pose === 'listen') {
    lean = 0.24;
    hand = [V(0.2, 0.52, 0.3), V(-0.12, 0.74, 0.22)];
    look = [0.25, 0.1 + 0.1 * max(0, sin(t * 2.2 + id))];
  }

  if (o.act) {
    const m = { hy, hz, hx, lean, twist, side, look, breath, feet, hand, arms, ham, tired, eyes, mouth, kneeHint, flip };
    o.act(m, out);
    ({ hy, hz, hx, lean, twist, side, look, breath, feet, hand, arms, ham, tired, eyes, mouth, kneeHint, flip } = m);
  }
  let R = root;
  if (pose === 'sleep') {
    const m = new T.Matrix4().makeRotationX(-PI / 2);
    m.setPosition(0, 0.17, 0);
    R = root.clone().multiply(m);
  }
  // spine
  const hip = V(hx, hy, hz),
    ax = V(sin(side), cos(side) * cos(lean), sin(lean) * cos(side)).normalize(),
    tl = 0.4,
    chest = hip.clone().addScaledVector(ax, tl),
    rt = V(cos(twist), 0, -sin(twist));
  rt.addScaledVector(ax, -rt.dot(ax)).normalize();
  const fw = V().crossVectors(rt, ax).normalize();
  if (pose === 'sleep') {
    const b = 0.5 + 0.5 * sin(t * 1.25 + id);
    breath = 0.07 * b;
    hand = [hip.clone().add(V(0.12, 0.22, 0.22 + 0.05 * b)), hip.clone().add(V(-0.1, 0.26, 0.22 + 0.05 * b))];
    look = [0.25, 0.1];
    eyes = 0.1;
    mouth = b;
  }
  span(R, P.torso, hip.clone().addScaledVector(ax, -0.05), chest, 0.5 * girth, 0.36 * girth + breath * 3, cloth, fw); // overalls
  span(
    R,
    P.torso,
    hip.clone().addScaledVector(ax, 0.22),
    chest.clone().addScaledVector(ax, 0.035),
    0.545 * girth,
    0.375 * girth + breath * 3,
    shirt,
    fw,
  ); // and the shirt's yoke
  for (const s of [1, -1])
    span(
      R,
      P.box,
      hip
        .clone()
        .addScaledVector(ax, 0.15)
        .addScaledVector(rt, s * 0.1)
        .addScaledVector(fw, 0.172 * girth + breath),
      chest
        .clone()
        .addScaledVector(rt, s * 0.115)
        .addScaledVector(fw, 0.145 * girth + breath),
      0.055,
      0.05,
      cloth,
      fw,
    );
  span(
    R,
    P.box,
    hip.clone().addScaledVector(ax, -0.035),
    hip.clone().addScaledVector(ax, 0.025),
    0.45 * girth,
    0.33 * girth,
    L.belt || '#2a1f18',
    fw,
  );
  o.coat?.({ R, P, hip, chest, ax, rt, fw, feet, hand, girth, cloth, shirt, breath });
  // legs
  feet.forEach((f, i) => {
    const s = i ? -1 : 1,
      a = hip
        .clone()
        .addScaledVector(rt, s * 0.105 * girth)
        .addScaledVector(ax, -0.02),
      foot = pose === 'sleep' ? hip.clone().add(V(s * 0.13, -0.44, 0.02)) : f,
      an = foot.clone().add(V(0, 0.05, 0)),
      [k, e] = reach(a, an, 0.22, 0.22, kneeHint);
    span(R, P.limb, k, a, 0.185 * girth, 0.19 * girth, cloth, fw, 0.05);
    span(R, P.limb, e, k, 0.15, 0.155, cloth, fw, 0.05);
    if (pose === 'sleep') block(R, P.box, e.clone().add(V(0, -0.02, 0.05)), [0.13, 0.1, 0.22], [0, 0, 0], boot);
    else
      block(
        R,
        P.box,
        e.clone().add(V(0, -0.045 * cos(flip) - 0.045 * sin(flip), -0.045 * sin(flip) + 0.045 * cos(flip))),
        [0.135, 0.11, 0.235],
        [flip, s * 0.12, 0],
        boot,
      );
  });
  // arms: thin at the shoulder, thick where the work is
  hand.forEach((h, i) => {
    const s = i ? -1 : 1,
      a = chest
        .clone()
        .addScaledVector(rt, s * 0.262 * girth)
        .addScaledVector(ax, -0.055),
      [k, e] = reach(a, h, 0.25, 0.25, arms[i]);
    block(R, P.ball, a, [0.2, 0.2, 0.2], [0, 0, 0], shirt);
    span(R, P.limb, k, a, 0.135, 0.135, shirt, fw, 0.03);
    span(R, P.limb, k, e, 0.15, 0.15, skin, fw, 0.03);
    block(R, P.box, e, [0.125, 0.125, 0.135], [0.3, 0.2 * s, 0], skin);
  });
  // head, sunk between the shoulders
  const nod = lean * -0.75 + look[1] - tired * 0.12,
    turn = twist * 0.5 + look[0],
    neck = chest.clone().addScaledVector(ax, 0.02),
    hd = neck.clone().addScaledVector(ax, 0.125).addScaledVector(fw, 0.035);
  const H = new T.Matrix4().makeRotationFromEuler(E.set(-nod + (pose === 'sleep' ? 0 : lean * 0.15), turn, side * 0.5, 'YXZ'));
  H.setPosition(hd.x, hd.y, hd.z);
  const HR = R.clone().multiply(H),
    h = (x, y, z) => V(x, y, z);
  span(R, P.limb, neck.clone().addScaledVector(ax, -0.05), hd, 0.15, 0.15, skin, fw);
  block(HR, P.box, h(0, 0.02, 0), [0.215, 0.235, 0.215], [0, 0, 0], skin);
  block(HR, P.box, h(0, -0.075, 0.02), [0.2, 0.1, 0.215], [0, 0, 0], beard ? hair : skin);
  if (beard) block(HR, P.box, h(0, -0.125, 0.055), [0.15, 0.1, 0.13], [0.2, 0, 0], hair);
  block(HR, P.box, h(0, 0.015, 0.13), [0.055, 0.075, 0.06], [0.2, 0, 0], skin);
  if (mouth > 0.05) block(HR, P.box, h(0, -0.062, 0.126), [0.085, 0.012 + 0.042 * mouth, 0.02], [0, 0, 0], '#3a1512');
  for (const s of [1, -1]) {
    block(HR, P.box, h(s * 0.055, 0.042, 0.108), [0.034, 0.036 * eyes + 0.004, 0.012], [0, 0, 0], '#1a1210');
    block(
      HR,
      P.box,
      h(s * 0.055, 0.082 - 0.012 * tired, 0.112),
      [0.07, 0.022, 0.022],
      [0, 0, s * (0.18 - 0.4 * tired - 0.25 * mouth)],
      hair,
    );
    block(HR, P.box, h(s * 0.115, 0.01, 0), [0.03, 0.06, 0.05], [0, 0, 0], skin);
  }
  if (o.hood?.({ R, HR, P, h, out, hat: o.hat, hair, mouth, eyes }));
  else if (o.hat === 'hard') {
    block(HR, P.helm, h(0, 0.095, -0.005), [0.285, 0.27, 0.295], [0, 0, 0], '#e0a326');
    block(HR, P.box, h(0, 0.1, 0.05), [0.27, 0.022, 0.31], [0, 0, 0], '#e0a326');
    block(HR, P.box, h(0, 0.17, 0.128), [0.07, 0.06, 0.04], [0, 0, 0], '#4a4038');
    const q = V(0, 0.17, 0.155).applyMatrix4(HR);
    out.head = q;
    out.beam = V(0, -0.18, 1).transformDirection(HR);
  } else if (o.hat === 'cap') {
    block(HR, P.helm, h(0, 0.085, -0.01), [0.255, 0.2, 0.265], [0, 0, 0], '#4f7a4d');
    block(HR, P.box, h(0, 0.1, 0.15), [0.17, 0.018, 0.13], [0.12, 0, 0], '#3f6540');
  } else block(HR, P.box, h(0, 0.145, -0.02), [0.225, 0.06, 0.225], [0, 0, 0], hair);
  // what is held
  if (!o.hold?.({ R, root, P, out, m: { ham, hand, hip, chest, ax, rt, fw, side, hx } })) {
    if (ham) out.iron = sledge(R, P, ham[0], ham[1], ham[2], 1.05).applyMatrix4(R);
    if (out.load) {
      const c = V(hx, 1.07, 0.05);
      block(R, P.box, c, [0.62, 0.4, 0.46], [side, 0.1, side * 2], '#80603c');
      for (const s of [-1, 0, 1])
        block(R, P.box, c.clone().add(V(s * 0.24, 0, 0)), [0.05, 0.43, 0.49], [side, 0.1, side * 2], '#5d4329');
    }
    if (out.mug) {
      block(R, P.limb, out.mug, [0.1, 0.12, 0.1], [0, 0, 0], '#b9b2a2');
    }
    if (out.beer) {
      const a = out.tilt,
        m = out.beer,
        u = (y, z) => m.clone().add(V(0, y * cos(a) + z * sin(a), z * cos(a) - y * sin(a)));
      block(R, P.limb, m, [0.15, 0.17, 0.15], [-a, 0, 0], '#e2a02c');
      block(R, P.ball, u(0.1, 0), [0.17, 0.09, 0.17], [-a, 0, 0], '#fff6e2');
      block(R, P.box, m.clone().add(V(0.1, 0, 0)), [0.05, 0.1, 0.03], [-a, 0, 0], '#c9ccd0');
    }
  }
  if (out.lamp) {
    block(R, P.box, out.lamp.clone().add(V(0, 0.075, 0)), [0.11, 0.025, 0.11], [0, 0, 0], '#3a332c');
    block(R, P.box, out.lamp.clone().add(V(0, -0.075, 0)), [0.12, 0.025, 0.12], [0, 0, 0], '#3a332c');
    out.lamp.applyMatrix4(R);
  }
  out.mouthAt = V(0, 0.12, 0.12).applyMatrix4(HR);
  return out;
}
