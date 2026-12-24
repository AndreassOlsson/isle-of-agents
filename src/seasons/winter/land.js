// The yard on Christmas Eve: snow on all that was there, windows in the mountain, one great tree, and strings of lights
// from its top out to posts round the rim, so that everybody works under them.
import * as T from 'three';
import { V, sp, es, mix, span, block } from '../../island/worker.js';
import { C, hash, gift, PAPER } from './kinds.js';
const { sin, cos, max, min, abs, PI, floor, round, hypot, atan2, pow } = Math,
  I0 = new T.Matrix4(),
  UP = V(0, 1, 0);
const BULB = ['#ffc56b', '#ff8a66', '#ffe2ae', '#6fc3bd', '#f7a24a']; // old lamps: amber mostly, a coral, one sea green
const FIR = [3.72, 3.82];

export function makePools(ctx) {
  const add = new T.MeshBasicMaterial({
      toneMapped: false,
      vertexColors: true,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneFactor,
      blendSrcAlpha: T.ZeroFactor,
      blendDstAlpha: T.OneFactor,
      transparent: true,
      depthWrite: false,
    }),
    disc = new T.RingGeometry(0, 0.5, 8, 2).toNonIndexed();
  {
    const p = disc.attributes.position,
      c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) c.fill(pow(max(0, 1 - hypot(p.getX(i), p.getY(i)) * 2), 2.2), i * 3, i * 3 + 3);
    disc.setAttribute('color', new T.BufferAttribute(c, 3));
  }
  const n = max(46, ctx.crew.size + 12);
  return {
    box: ctx.moving('box', n * 34 + 200),
    cyl: ctx.moving('cyl', n * 12),
    cone: ctx.moving('cone', n * 5),
    ball: ctx.moving('ball', n * 4),
    torso: ctx.moving(ctx.P.torso.m.geometry, n * 3),
    trim: ctx.moving(ctx.P.torso.m.geometry, n * 3, ctx.mat, false),
    bob: ctx.moving('rock', n + 10, ctx.mat, false),
    lit: ctx.moving('box', n + 20, ctx.lit, false),
    bulb: ctx.moving(new T.OctahedronGeometry(0.5), 1600, ctx.lit, false),
    halo: ctx.moving(disc, 1600, add, false),
    plain: ctx.moving('box', 1500, ctx.mat, false),
    flake: ctx.moving(
      new T.TetrahedronGeometry(0.5),
      700,
      new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }),
      false,
    ),
  };
}

export function land(ctx, M) {
  const { K, put, at, G, PIT, RP, spots, placed, noise } = ctx,
    had = new Set(ctx.scene.children),
    bulbs = [],
    big = 0.5 + 0.5 * K,
    W = { bulbs, big, plain: [] },
    thin = (o, p, s, c, t = [0, 0, 0]) => {
      const m = new T.Matrix4();
      block(o, { put: (q) => m.copy(q) }, p, s, t, c);
      W.plain.push([m, c]);
    },
    m4 = new T.Matrix4(),
    xf = (o, p) => V(...p).applyMatrix4(o);
  const bar = (a, b, w, d, col, shape = 'box', glow = false, front = V(0, 0, 1)) => {
    const y = V().subVectors(b, a),
      l = y.length() || 1e-4;
    y.divideScalar(l);
    const x = V().crossVectors(y, front);
    if (x.lengthSq() < 1e-5) x.set(1, 0, 0);
    x.normalize();
    const z = V().crossVectors(x, y),
      o = new T.Matrix4().makeBasis(x, y, z).setPosition(a.clone().lerp(b, 0.5));
    put(V(0, 0, 0), [w, l, d], col, [0, 0, 0], shape, o, glow);
  };
  const string = (a, b, sag, gap = 0.42, s = 1, wire = true) => {
    const n = max(2, round(a.distanceTo(b) / gap)),
      f = (u) =>
        a
          .clone()
          .lerp(b, u)
          .add(V(0, -sag * 4 * u * (1 - u), 0));
    for (let i = 0; i < n; i++) {
      if (wire) {
        const m = new T.Matrix4();
        span(I0, { put: (q) => m.copy(q) }, f(i / n), f((i + 1) / n), 0.022, 0.022, 0);
        W.plain.push([m, '#2b2f3a']);
      }
      if (i) bulbs.push({ p: f(i / n).add(V(0, -0.05, 0)), s: 0.095 * s, k: bulbs.length, g: wire ? 0.09 : 0.2 });
    }
  };

  // ---- snow on what is there -------------------------------------------------------------------------------------
  const E = new T.Vector3(),
    Q = new T.Quaternion(),
    S = new T.Vector3(),
    snow = (i) => ['#eef3fa', '#e3ebf5', '#f4f6fa'][i % 3];
  placed.forEach(({ part, k, m }, i) => {
    m.decompose(E, Q, S);
    const o = m.clone();
    if (part === 'trees' && k === 'cone') {
      o.multiply(m4.makeScale(0.8, 0.62, 0.8).setPosition(0, 0.22, 0));
      put(V(0, 0, 0), [1, 1, 1], snow(i), [0, 0, 0], 'cone', o);
    } else if (k === 'rock' && (part === 'mountain' || (part === 'rocks' && S.x > 0.2))) {
      const h = part === 'mountain' ? S.y * 0.13 : S.y * 0.22;
      o.multiply(m4.makeScale(0.9, 0.9, 0.9));
      o.premultiply(new T.Matrix4().makeTranslation(0, h, 0));
      put(V(0, 0, 0), [1, 1, 1], snow(i), [0, 0, 0], 'rock', o);
    } else if (part === 'house' && k === 'box' && S.x > 2.3 && S.z < 0.5 && E.y > 1.5) {
      o.multiply(m4.makeScale(1.03, 1.5, 1.0).setPosition(0, 0.95, 0));
      put(V(0, 0, 0), [1, 1, 1], snow(i), [0, 0, 0], 'box', o);
    } else if (part === 'tents') {
      o.multiply(m4.makeScale(0.44, 0.36, 0.44).setPosition(0, 0.35, 0));
      put(V(0, 0, 0), [1, 1, 1], snow(i), [0, 0, 0], 'cone', o);
    }
  });
  // what hangs from the edge
  for (let i = 0; i < 30 * K; i++) {
    const a = (i / (30 * K)) * 2 * PI,
      r = ctx.edge(a) - 0.24,
      h = 0.26 + 0.5 * hash(i, 3) * hash(i, 4),
      x = cos(a) * r,
      z = sin(a) * r;
    if (hash(i, 9) > 0.25)
      put(
        V(x, -0.16 - h / 2 + G(x / K + 6, z / K + 6) * 0.5, z),
        [0.07 + 0.07 * hash(i, 5), h, 0.07 + 0.07 * hash(i, 5)],
        '#b9d3ea',
        [PI, 0, 0],
        'cone',
      );
  }

  // ---- the workshop, in the mountain ----------------------------------------------------------------------------
  const rail = spots.railTurn,
    D = new T.Matrix4().makeRotationY(rail).setPosition(spots.mine.x, spots.mine.y, spots.mine.z),
    d = (p, s, c, r = [0, 0, 0], k = 'box', glow = false) => put(V(...p), s, c, r, k, D, glow);
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) d([s * (0.8 + 0.35), 0.14 + i * 0.24, -0.35], [0.78, 0.22, 1.3], i % 2 ? '#7a5539' : '#694831');
  for (let i = 0; i < 7; i++) d([0, 2.24 + i * 0.22, -0.35], [2.95 - i * 0.4, 0.21, 1.3], i % 2 ? '#7a5539' : '#694831');
  for (const s of [-1, 1]) {
    d([s * 0.92, 2.88, -0.28], [2.62, 0.13, 1.75], '#5a3a2c', [0, 0, -s * 0.88]);
    d([s * 0.94, 3.0, -0.26], [2.66, 0.2, 1.8], '#eef3fa', [0, 0, -s * 0.88]);
    d([s * 0.98, 2.74, 0.6], [2.55, 0.16, 0.09], C.cream, [0, 0, -s * 0.88]);
  }
  d([0, 1.0, -0.72], [1.55, 2.0, 0.05], '#ff9d3f', [0, 0, 0], 'box', true);
  d([0, 0.95, -0.66], [1.1, 1.7, 0.05], '#ffc46c', [0, 0, 0], 'box', true);
  for (const y of [0.75, 1.35]) {
    d([0, y, -0.52], [1.5, 0.06, 0.22], '#5a3a2c');
    for (let i = 0; i < 5; i++)
      gift(
        D,
        { put: (m, c) => put(V(0, 0, 0), [1, 1, 1], c, [0, 0, 0], 'box', m) },
        block,
        V(-0.56 + i * 0.28, y + 0.03, -0.52),
        [0.18, 0.16 + 0.12 * hash(i, y), 0.16],
        ...PAPER[(i * 2 + (y > 1 ? 1 : 0)) % 6],
        0,
        0,
        false,
      );
  }
  d([0, 2.06, 0.34], [1.9, 0.2, 0.14], '#8b6040');
  for (const s of [-1, 1]) {
    d([s * 0.8, 1.0, 0.33], [0.15, 2.0, 0.12], '#8b6040');
    const a = s * 1.95;
    d([s * (0.86 + 0.36 * cos(PI - abs(a)) * -1 * -1), 0.98, 0.4 + 0.36], [0.72, 1.9, 0.08], C.cran, [0, s * -1.15, 0]);
    d([s * 1.02, 0.98, 0.8], [0.1, 1.7, 0.1], C.cream, [0, s * -1.15, 0]);
  }
  put(V(0, 2.95, 0.36), [0.66, 0.66, 0.08], C.cream, [PI / 2, 0, 0], 'cyl', D);
  put(V(0, 2.95, 0.38), [0.52, 0.52, 0.08], '#ffcf7d', [PI / 2, 0, 0], 'cyl', D, true);
  d([0, 2.95, 0.43], [0.52, 0.04, 0.03], '#5a3a2c');
  d([0, 2.95, 0.43], [0.04, 0.52, 0.03], '#5a3a2c');
  for (const s of [-1, 1]) {
    d([s * 1.17, 1.15, 0.32], [0.42, 0.56, 0.05], '#ffc46c', [0, 0, 0], 'box', true);
    d([s * 1.17, 1.15, 0.355], [0.05, 0.56, 0.03], C.cream);
    d([s * 1.17, 1.15, 0.355], [0.42, 0.05, 0.03], C.cream);
    d([s * 1.17, 0.83, 0.38], [0.54, 0.08, 0.14], '#eef3fa');
  }
  {
    const q = xf(D, [0, 1.1, 1.0]);
    ctx.lamp(q.x, q.y, q.z, 13, 5.6, '#ffa14d');
    const e = (s) => xf(D, [s * 1.78, 1.78, 0.68]),
      top = xf(D, [0, 3.86, 0.68]);
    for (const s of [-1, 1]) string(e(s), top, -0.02, 0.27, 1.05, false);
  }
  // the other windows, wherever the rock has a face: a bay of timber with the light on and snow on its roof
  {
    const mat = new T.MeshBasicMaterial({ side: T.DoubleSide }),
      rocks = placed
        .filter((q) => q.part === 'mountain')
        .map((q) => {
          const x = new T.Mesh(ctx.P.ball.m.geometry, mat);
          x.matrixAutoUpdate = false;
          x.matrixWorld.copy(q.m);
          return x;
        }),
      ray = new T.Raycaster(),
      dir = V(-1, 0, -1).normalize(),
      side = V(1, 0, -1).normalize(),
      got = [];
    let tries = 0;
    for (const [e, y] of [
      [-3.0, 1.5],
      [-2.2, 2.5],
      [-1.35, 1.75],
      [-1.25, 3.2],
      [-0.45, 2.5],
      [-0.1, 3.9],
      [0.55, 3.1],
      [0.35, 1.7],
      [1.25, 4.1],
      [1.35, 2.35],
      [2.1, 3.4],
      [-1.9, 1.0],
      [0.95, 1.0],
      [3.3, 3.9],
    ]) {
      const o = V(0, 0, 0)
        .addScaledVector(side, e * K * 0.88)
        .addScaledVector(dir, 1)
        .add(V(0, y * (0.45 + 0.55 * K) * 0.78, 0));
      o.addScaledVector(dir, -4 * K);
      ray.set(o, dir);
      const h = ray.intersectObjects(rocks, false)[0];
      if (!h) continue;
      const L = V(h.point.x, h.point.y, h.point.z);
      if (hypot(L.x - spots.mine.x, L.z - spots.mine.z) < 1.9 && L.y < 4.2) continue;
      const s = (0.62 + 0.34 * hash(tries++, 6)) * big * 0.92,
        tw = PI / 4 + (hash(tries, 8) - 0.5) * 0.5,
        o2 = new T.Matrix4()
          .makeRotationY(tw)
          .setPosition(L)
          .multiply(new T.Matrix4().makeScale(s, s, s)),
        f = (p, z, c, r = [0, 0, 0], g = false) => put(V(...p), z, c, r, 'box', o2, g);
      f([0, 0, -0.25], [0.74, 0.86, 0.9], '#6b4931');
      f([0, 0, 0.21], [0.5, 0.62, 0.03], ['#ffc56b', '#ffb457', '#ffd48a'][tries % 3], [0, 0, 0], true);
      f([0, 0, 0.235], [0.05, 0.62, 0.03], '#4a3120');
      f([0, 0.02, 0.235], [0.5, 0.05, 0.03], '#4a3120');
      f([0, -0.4, 0.27], [0.8, 0.09, 0.16], '#eef3fa');
      for (const e2 of [-1, 1]) {
        f([e2 * 0.24, 0.56, -0.18], [0.62, 0.1, 1.06], '#5a3a2c', [0, 0, -e2 * 0.72]);
        f([e2 * 0.25, 0.64, -0.17], [0.64, 0.14, 1.08], '#eef3fa', [0, 0, -e2 * 0.72]);
        f([e2 * 0.4, 0, 0.22], [0.18, 0.62, 0.04], (e2 * tries) % 2 ? C.cran : C.spruce);
      }
      got.push(xf(o2, [0, 0.62, 0.4]));
    }
    dir.negate();
    for (const [e, y] of [
      [-1.9, 1.5],
      [-0.7, 2.6],
      [0.5, 1.6],
      [1.6, 2.7],
      [2.6, 1.3],
    ]) {
      ray.set(
        V(0, y * (0.45 + 0.55 * K) * 0.78, 0)
          .addScaledVector(side, e * K * 0.88)
          .addScaledVector(dir, -20 * K),
        dir,
      );
      const h = ray.intersectObjects(rocks, false)[0];
      if (!h) continue;
      const s = 0.8 * big,
        o2 = new T.Matrix4()
          .makeRotationY(PI * 1.25)
          .setPosition(h.point)
          .multiply(new T.Matrix4().makeScale(s, s, s)),
        f = (p, z, c, r = [0, 0, 0], g = false) => put(V(...p), z, c, r, 'box', o2, g);
      f([0, 0, -0.25], [0.74, 0.86, 0.9], '#6b4931');
      f([0, 0, 0.21], [0.5, 0.62, 0.03], '#ffc56b', [0, 0, 0], true);
      f([0, 0, 0.235], [0.05, 0.62, 0.03], '#4a3120');
      for (const e2 of [-1, 1]) f([e2 * 0.25, 0.6, -0.17], [0.64, 0.16, 1.08], '#eef3fa', [0, 0, -e2 * 0.72]);
    }
    mat.dispose();
    W.windows = got;
  }

  // ---- the great tree and its lights ------------------------------------------------------------------------------
  const base = at(FIR),
    H = 3.55 * big;
  W.top = base.clone().add(V(0, H + 0.12, 0));
  put(V(base.x, base.y + 0.3 * big, base.z), [0.26 * big, 0.8 * big, 0.26 * big], '#5a3f28', [0, 0, 0], 'cyl');
  const skirt = 6;
  for (let i = 0; i < skirt; i++) {
    const u = i / (skirt - 1),
      w = mix(1.95, 0.52, u) * big,
      h = mix(1.05, 0.72, u) * big,
      y = base.y + mix(0.95, 3.18, u) * big;
    put(V(base.x, y, base.z), [w, h, w], ['#27503f', '#2d5a45', '#33644c'][i % 3], [0, i * 1.3, 0], 'cone');
    put(V(base.x, y + h * 0.2, base.z), [w * 0.7, h * 0.6, w * 0.7], '#e6edf6', [0, i * 1.3 + 0.4, 0], 'cone');
  }
  for (let i = 0; i < 74; i++) {
    const u = i / 73,
      a = u * 9.2 * PI,
      r = mix(1.02, 0.12, u) * big * (1 - 0.1 * abs(sin(u * skirt * PI))),
      y = base.y + mix(0.55, 3.35, u) * big;
    bulbs.push({ p: V(base.x + cos(a) * r, y, base.z + sin(a) * r), s: 0.115, k: i * 3 });
  }
  for (let i = 0; i < 18; i++) {
    const u = hash(i, 80) * 0.8,
      a = i * 2.4,
      r = mix(0.98, 0.2, u) * big;
    put(
      V(base.x + cos(a) * r, base.y + mix(0.42, 3.1, u) * big, base.z + sin(a) * r),
      [0.17, 0.17, 0.17],
      [C.cran, C.must, C.cream][i % 3],
      [i, i, 0],
      'rock',
    );
  }
  {
    const p = W.top;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 2 * PI,
        o = new T.Matrix4().makeRotationY(PI / 4).setPosition(p);
      const tip = V(sin(a) * 0.42 * big, cos(a) * 0.42 * big, 0).applyMatrix4(o);
      bar(p.clone(), tip, 0.23 * big, 0.12, '#ffe7ad', 'cone', true, V(sin(PI / 4), 0, cos(PI / 4)));
    }
  }
  const posts = [0.16, 0.62, 1.12, 1.56, 2.5, 3.05].map((a) =>
    at([PIT[0] + cos(a) * (RP + 0.42 / K), PIT[1] + sin(a) * (RP + 0.42 / K)]),
  );
  posts.push(at([10.9, 4.6]).setY(0.3));
  posts.forEach((p, i) => {
    const h = 1.62;
    if (i < 6) {
      bar(p.clone().setY(p.y - 0.2), p.clone().setY(p.y + h), 0.1, 0.1, '#5a4031');
      put(V(p.x, p.y + h + 0.03, p.z), [0.2, 0.1, 0.2], '#eef3fa', [0, i, 0]);
      put(V(p.x, p.y + 0.02, p.z), [0.5, 0.22, 0.5], '#eef3fa', [0, i, 0], 'ball');
    }
    if (i === 1 || i === 3) return;
    const e = p.clone().setY(p.y + h - 0.04);
    string(W.top.clone().add(V(0, -0.2, 0)), e, 0.55 * big, 0.4, 1.1);
  });
  for (let i = 0; i < 5; i++)
    if (i !== 3) string(posts[i].clone().setY(posts[i].y + 1.56), posts[i + 1].clone().setY(posts[i + 1].y + 1.56), 0.32, 0.4);
  // a lantern hung on two of the posts, so that faces have light from the front too, and one by the benches
  for (const i of [1, 3]) {
    const p = posts[i];
    put(V(p.x, p.y + 1.28, p.z - 0.14), [0.17, 0.22, 0.17], '#ffcf7d', [0, 0.4, 0], 'box', I0, true);
    put(V(p.x, p.y + 1.42, p.z - 0.14), [0.22, 0.05, 0.22], '#4b4f5c', [0, 0.4, 0]);
    ctx.lamp(p.x, p.y + 1.5, p.z - 0.5, 9 * K, 5.4 * K, '#ffb469');
    W.lanterns = [...(W.lanterns || []), V(p.x, p.y + 1.28, p.z - 0.14)];
  }
  {
    const p = at([7.0, 1.55]);
    bar(p.clone(), p.clone().add(V(0, 1.5, 0)), 0.09, 0.09, '#5a4031');
    put(V(p.x, p.y + 1.6, p.z), [0.18, 0.22, 0.18], '#ffcf7d', [0, 0.4, 0], 'box', I0, true);
    put(V(p.x, p.y + 1.75, p.z), [0.24, 0.08, 0.24], '#eef3fa', [0, 0.4, 0]);
    ctx.lamp(p.x + 0.3, p.y + 1.6, p.z + 0.1, 9 * K, 4.6 * K, '#ffb469');
    W.lanterns.push(V(p.x, p.y + 1.6, p.z));
  }
  // round the other trees, and along the eaves of the house
  ctx.tree.forEach(({ p, s }, k) => {
    if (hash(k, 90) < 0.3) return;
    for (let i = 0; i < 13; i++) {
      const u = i / 12,
        a = u * 4.6 * PI + k,
        r = mix(0.6, 0.1, u) * s;
      bulbs.push({ p: V(p.x + cos(a) * r, p.y + mix(0.42, 2.0, u) * s, p.z + sin(a) * r), s: 0.085, k: i + k * 5, g: 0.12 });
    }
  });
  {
    const h = spots.house;
    for (const s of [-1, 1])
      string(V(h.x - 1.28, 1.22, h.z + s * 0.98), V(h.x + 1.13, 1.22, h.z + s * 0.98), 0.05, 0.24, 1, false);
    for (const s of [-1, 1]) string(V(h.x + 1.17, 1.24, h.z + s * 1.0), V(h.x + 1.17, 2.24, h.z), 0, 0.24, 1, false);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * PI;
      put(
        V(h.x + 1.075, 0.92 + 0.13 * sin(a), h.z + 0.2 + 0.13 * cos(a)),
        [0.08, 0.1, 0.1],
        i % 3 ? '#2d5a45' : C.cran,
        [a, 0, 0],
        'ball',
      );
    }
  }

  // ---- the list, and it is checked twice ----------------------------------------------------------------------------
  {
    const LX = -0.62,
      LZ = -0.62,
      o = (W.list = new T.Matrix4().makeRotationY(PI / 4).setPosition(spots.scales)),
      b = (p, s, c, r, k = 'box') => put(V(...p), s, c, r, k, o);
    b([0.1, 0.05, 0], [1.25, 0.12, 1.0], '#7a5539');
    b([0.1, 0.125, 0], [1.1, 0.04, 0.85], '#8f6748');
    for (const s of [-1, 1]) b([LX + s * 0.52, 1.42, LZ - 0.1], [0.1, 2.9, 0.1], '#6b4931');
    b([LX, 2.8, LZ - 0.1], [1.26, 0.17, 0.17], '#8f6748');
    b([LX, 2.93, LZ - 0.1], [1.3, 0.1, 0.24], '#eef3fa');
    const paper = '#f3e8cf';
    b([LX, 1.55, LZ], [0.84, 2.46, 0.03], paper);
    let y = 0.33,
      z = LZ;
    for (const [dy, dz] of [
      [-0.18, 0.1],
      [-0.08, 0.2],
      [-0.01, 0.26],
      [0.0, 0.26],
      [0.0, 0.26],
    ]) {
      bar(xf(o, [LX, y, z]), xf(o, [LX, y + dy, z + dz]), 0.84, 0.03, paper, 'box', false, V(-1, 0.8, -1));
      y += dy;
      z += dz;
    }
    put(V(LX, 0.16, z + 0.05), [0.2, 0.86, 0.2], paper, [0, 0, PI / 2], 'cyl', o);
    b([LX, 2.6, LZ + 0.02], [0.46, 0.08, 0.01], C.cran);
    W.rows = 8;
    for (let i = 0; i < 8; i++)
      b([LX - 0.15 + 0.03 * hash(i, 2), 2.42 - i * 0.17, LZ + 0.02], [0.34 + 0.1 * hash(i, 3), 0.045, 0.008], '#5a4636');
    const q = xf(o, [-0.5, 2.35, 0.8]);
    ctx.lamp(q.x, q.y, q.z, 7, 4, '#ffb45e');
  }
  // cocoa, in a copper too big to move
  {
    const c = spots.tables[0],
      q = at([(c.x + 0.3) / K + 6, (c.z - 1.9) / K + 6]);
    put(V(q.x, q.y + 0.1, q.z), [0.7, 0.16, 0.7], '#4b4f5c', [0, 0, 0], 'cyl');
    put(V(q.x, q.y + 0.22, q.z), [0.5, 0.1, 0.5], '#ff8a3a', [0, 0, 0], 'cyl', I0, true);
    put(V(q.x, q.y + 0.55, q.z), [0.78, 0.62, 0.78], '#b4683c', [0, 0, 0], 'cyl');
    for (const y of [0.3, 0.84]) put(V(q.x, q.y + y, q.z), [0.84, 0.07, 0.84], '#d08a54', [0, 0, 0], 'cyl');
    put(V(q.x, q.y + 0.875, q.z), [0.68, 0.03, 0.68], '#4a2a1c', [0, 0, 0], 'cyl');
    bar(V(q.x + 0.1, q.y + 0.8, q.z), V(q.x + 0.42, q.y + 1.35, q.z + 0.1), 0.05, 0.05, '#c99b66');
    W.cocoa = q;
  }
  // something on the tables besides elbows: a saffron bun, a few parcels under
  const stillGift = (p, s, i, turn) =>
    gift(I0, { put: (m, c) => put(V(0, 0, 0), [1, 1, 1], c, [0, 0, 0], 'box', m) }, block, p, s, ...PAPER[i % 6], turn);
  spots.tables.forEach((p, k) => {
    for (const [x, z] of [
      [-0.55, 0.05],
      [0.5, -0.04],
    ]) {
      put(V(p.x + x, p.y + 0.625, p.z + z), [0.34, 0.03, 0.26], C.cream, [0, 0, 0], 'cyl');
      for (let i = 0; i < 3; i++)
        put(
          V(p.x + x - 0.09 + i * 0.09, p.y + 0.67, p.z + z + (i % 2 ? 0.04 : -0.04)),
          [0.13, 0.09, 0.13],
          '#e0a13a',
          [0, 0, 0],
          'ball',
        );
    }
  });
  // finished ones, stacked by the door, under the tree, at the end of the rails
  [
    [-0.95, 1.35, 0.52],
    [-1.45, 1.15, 0.62],
    [-1.15, 1.75, 0.4],
    [1.35, 1.45, 0.56],
    [1.75, 1.05, 0.46],
    [1.85, 1.6, 0.36],
  ].forEach(([x, z, s], i) => {
    const p = xf(D, [x, 0, z]);
    p.y = G(p.x / K + 6, p.z / K + 6);
    stillGift(p, [s, s * (0.7 + 0.5 * hash(i, 4)), s * 0.9], i, rail + i);
    if (i === 1 || i === 3)
      stillGift(p.clone().setY(p.y + s * (0.7 + 0.5 * hash(i, 4)) + 0.02), [s * 0.6, s * 0.45, s * 0.6], i + 2, i);
  });
  for (let i = 0; i < 9; i++) {
    const a = -0.5 + (i / 8) * 3.6 - 1.1,
      r = (0.8 + 0.28 * (i % 2)) * big,
      p = V(base.x + cos(a) * r, 0, base.z + sin(a) * r),
      s = 0.3 + 0.24 * hash(i, 12);
    p.y = G(p.x / K + 6, p.z / K + 6);
    stillGift(p, [s, s * (0.6 + 0.7 * hash(i, 13)), s * 0.9], i + 1, a * 2);
  }
  // someone has built a miner, with the hat and the hammer he will want back in June
  {
    const p = at([11.65, 5.45]),
      o = new T.Matrix4()
        .makeRotationY(PI / 4 - 0.15)
        .setPosition(p)
        .multiply(new T.Matrix4().makeScale(1.12, 1.12, 1.12)),
      b = (q, s, c, r = [0, 0, 0], k = 'box') => put(V(...q), s, c, r, k, o);
    b([0, 0.32, 0], [0.86, 0.74, 0.82], '#eef3fa', [0, 0.4, 0], 'ball');
    b([0, 0.82, 0], [0.62, 0.54, 0.58], '#e6edf6', [0, 1, 0], 'ball');
    b([0, 1.2, 0.02], [0.42, 0.4, 0.4], '#f4f6fa', [0, 2, 0], 'ball');
    b([0, 1.36, 0.01], [0.44, 0.22, 0.44], '#e0a326', [0, 0, 0], 'ball');
    b([0, 1.31, 0.07], [0.42, 0.03, 0.48], '#e0a326');
    b([0, 1.2, 0.26], [0.05, 0.05, 0.24], '#e07b35', [(-PI / 2) * 0, 0, 0]);
    for (const s of [-1, 1]) b([s * 0.08, 1.26, 0.2], [0.045, 0.045, 0.04], '#22252e');
    for (const y of [0.72, 0.88]) b([0, y, 0.28], [0.05, 0.05, 0.05], '#22252e');
    b([0, 1.03, 0.02], [0.46, 0.1, 0.44], C.cran, [0, 0, 0], 'cyl');
    b([0.42, 0.55, 0.22], [0.045, 1.1, 0.045], C.wood, [0, 0, -0.08]);
    b([0.38, 1.1, 0.22], [0.22, 0.22, 0.44], '#59606b');
    b([0.32, 0.8, 0.12], [0.36, 0.05, 0.05], C.bark, [0, -0.4, -0.1]);
    b([-0.36, 0.92, 0.05], [0.36, 0.05, 0.05], C.bark, [0, 0, -0.5]);
  }
  // where they have walked
  for (let i = 0; i < 130 * K; i++) {
    const a = hash(i, 100) * 12,
      b2 = hash(i, 101) * 12,
      pd = ctx.path(a, b2);
    if (pd > 0.75 || ctx.pit(a, b2) > 0.05 || abs(hypot(a - 6, b2 - 6)) > 5.7) continue;
    const p = at([a, b2], 0.012),
      y = hash(i, 102) * 6;
    for (const s of [-1, 1])
      thin(
        I0,
        V(p.x + cos(y) * s * 0.09 + sin(y) * s * 0.14, p.y, p.z - sin(y) * s * 0.09 + cos(y) * s * 0.14),
        [0.11, 0.03, 0.22],
        '#a3b1c8',
        [0, y, 0],
      );
  }

  // the light over the yard: what the flood was, from above the star
  const L = (W.sun = new T.SpotLight('#ffc78e', 1, 14.5 * K, 1.02, 0.8, 1.4));
  L.position.set(base.x + 1.7 * big, H + 1.7, base.z + 1.7 * big);
  L.target.position.set(0.95 * K, -0.6, 1.2 * K);
  L.castShadow = true;
  L.shadow.mapSize.set(1024, 1024);
  L.shadow.bias = -0.002;
  L.shadow.normalBias = 0.03;
  L.shadow.camera.near = 0.9;
  ctx.scene.add(L, L.target);
  for (const o of ctx.scene.children)
    if (!had.has(o) && o.isInstancedMesh && (o.geometry === ctx.P.ball.m.geometry || o.geometry === M.bob.m.geometry))
      o.castShadow = false; // small and round, or lying on something that casts its own
  return W;
}

export function frame(ctx, M, W, t, night) {
  const { K } = ctx,
    view = ctx.view;
  W.sun.intensity = mix(6, 40, night) * K * K;
  const face = new T.Matrix4().makeRotationFromEuler(new T.Euler(-view.pitch, view.yaw, 0, 'YXZ')),
    o = new T.Matrix4(),
    c = new T.Color(),
    d = new T.Color(),
    dim = mix(0.1, 1, night);
  W.bulbs.forEach(({ p, s, k, g: gl = 0.2 }, i) => {
    const n = (k * 7) % 5,
      w = 0.5 + 0.5 * sin(t * 0.55 + k * 0.9),
      v = es(max(0, sin(t * 0.23 + k * 2.1)));
    c.set(BULB[n]).lerp(d.set(BULB[(n + 2) % 5]), v);
    const g = 0.72 + 0.28 * w;
    block(I0, M.bulb, p, [s, s * 1.35, s], [0, k, 0], c.multiplyScalar(mix(0.85, g, night) * 1.15));
    if (night > 0.02) {
      o.copy(face).setPosition(p);
      block(o, M.halo, V(0, 0, 0.06), [s * 6, s * 6, 1], [0, 0, 0], d.copy(c).multiplyScalar(gl * dim * g));
    }
  });
  for (const [m, k] of W.plain) M.plain.put(m, k);
  for (const p of W.lanterns) ctx.glow(p, 1.1, 0.6);
  ctx.glow(W.top, 2.3 * W.big, 0.7);
  for (const p of W.windows.slice(0, 9)) ctx.glow(p.clone().add(V(0, -0.55, 0)), 1.3, 0.18);
  ctx.glow(V(ctx.spots.mine.x + 0.3, 1.3, ctx.spots.mine.z + 0.8), 3.2, 0.35);
  // snow: falls through the whole of the air, past the island too, and never in a hurry
  const eye = V(
      view.x + sin(view.yaw) * cos(view.pitch) * view.dist,
      view.y + sin(view.pitch) * view.dist,
      view.z + cos(view.yaw) * cos(view.pitch) * view.dist,
    ),
    w = V(0, 0, 0),
    R = 8.2 * K,
    H = 11 * (0.6 + 0.4 * K);
  for (let i = 0; i < 360; i++) {
    const h = (hash(i, 3) - t * (0.03 + 0.022 * hash(i, 4))) % 1,
      y = ((h + 1) % 1) * H - 3.4,
      x = (hash(i, 1) * 2 - 1) * R + 0.35 * sin(t * 0.5 + i),
      z = (hash(i, 2) * 2 - 1) * R + 0.35 * cos(t * 0.41 + i * 2);
    if (y < 0.02 && ctx.edge(atan2(z, x)) > hypot(x, z)) continue;
    const s = (0.045 + 0.045 * hash(i, 5)) * min(1, eye.distanceTo(w.set(x, y, z)) / 16 - 0.25);
    if (s < 0.012) continue;
    block(I0, M.flake, V(x, y, z), [s, s, s], [t * 0.6 + i, i, 0], night > 0.5 ? '#dfe8f8' : '#ffffff');
  }
  // the sledge on the rails: out full, home empty
  {
    const u = (t * 0.045) % 1,
      s = 0.02 + 0.8 * (u < 0.42 ? es(u / 0.42) : u < 0.5 ? 1 : u < 0.92 ? 1 - es((u - 0.5) / 0.42) : 0),
      go = u < 0.42 || (u > 0.5 && u < 0.92),
      p = ctx.spots.rail(s);
    p.y += 0.05 + 0.012 * abs(sin(t * 20)) * go;
    const q = new T.Matrix4().makeRotationY(ctx.spots.railTurn).setPosition(p),
      b = (a, z, col, r = [0, 0, 0], pool = M.box) => block(q, pool, V(...a), z, r, col);
    b([0, 0.34, 0], [0.62, 0.1, 0.92], '#6b4931');
    for (const e of [-1, 1]) {
      b([e * 0.31, 0.5, 0], [0.06, 0.34, 0.92], C.cran);
      b([e * 0.31, 0.68, 0], [0.09, 0.05, 0.96], C.must);
      b([e * 0.22, 0.13, 0.02], [0.06, 0.06, 1.1], C.iron);
      b([e * 0.22, 0.24, 0.6], [0.06, 0.26, 0.06], C.iron, [-0.5, 0, 0]);
      for (const z of [-0.3, 0.3]) b([e * 0.22, 0.22, z], [0.06, 0.18, 0.06], C.iron);
    }
    b([0, 0.52, 0.46], [0.62, 0.38, 0.06], C.cran, [0.25, 0, 0]);
    b([0, 0.6, -0.46], [0.62, 0.54, 0.06], C.cran, [-0.2, 0, 0]);
    if (u < 0.47)
      for (const [x, z, w, k] of [
        [-0.12, -0.18, 0.34, 0],
        [0.14, 0.16, 0.32, 3],
        [-0.12, 0.22, 0.26, 2],
        [0.16, -0.2, 0.24, 4],
      ])
        gift(q, M.box, block, V(x, 0.4, z), [w, w * 1.1, w], ...PAPER[k], x * 3, 0.05 * sin(t * 9 + k) * go);
    b([0, 0.78, 0.5], [0.09, 0.12, 0.09], '#ffd98c', [0, 0, 0], M.lit);
  }
  // steam off the copper; the ticks on the list, one after another, and then once more from the top
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.22 + i / 4) % 1,
      z = 0.1 + 0.22 * u;
    block(
      I0,
      ctx.fx.puff,
      W.cocoa.clone().add(V(0.08 * sin(u * 6 + i), 0.95 + u * 0.9, 0)),
      [z * (1 - u), z * (1 - u), z * (1 - u)],
      [u * 2, i, 0],
      '#d8dbe2',
    );
  }
  {
    const q = (t * 0.3) % 20,
      col = '#a62b3a';
    for (let i = 0; i < 16; i++) {
      const e = sp(q, i, i + 0.35) * (1 - sp(q, 19, 20));
      if (e <= 0) continue;
      const x = -0.42 + (i > 7 ? 0.14 : 0),
        y = 2.42 - (i % 8) * 0.17;
      block(W.list, M.box, V(x - 0.035, y - 0.01, -0.595), [0.022, 0.06 * min(1, e * 3), 0.012], [0, 0, 0.7], col);
      if (e > 0.33)
        block(W.list, M.box, V(x + 0.015, y + 0.015, -0.595), [0.022, 0.13 * sp(e, 0.33, 1), 0.012], [0, 0, -0.5], col);
    }
  }
}
