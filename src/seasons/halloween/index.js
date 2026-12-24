// Halloween: the mine's crew is dead and still on shift. They make jack-o'-lanterns. The zombies cut them, out of
// pumpkins full of candy, and come apart doing it; the ghosts cannot lift a thing, so they climb inside and are the light.
// Cold moon and wet earth; what is warm on the island comes out of a face. (things.js, bodies.js, sound.js)
import * as T from 'three';
import { V, span, block, mix } from '../../island/worker.js';
import { rand, pick, blend, local, kit, pumpkin, shed, sweet, Tape } from './things.js';
import { body, patch, Linen } from './bodies.js';
import { Ghouls, BEATS } from './sound.js';
const { PI, sin, cos, abs, floor, round, hypot, atan2 } = Math,
  I0 = new T.Matrix4();

// colours: everything that was there gets older, wetter and colder
const PART = {
  mountain: ['#46535a', 0.72],
  house: ['#4a5054', 0.66],
  benches: ['#565a55', 0.62],
  tables: ['#5f5a50', 0.5],
  scales: ['#50585a', 0.4],
  ropes: ['#4f4a42', 0.55],
  ladder: ['#565049', 0.5],
  clock: ['#4d4f4e', 0.5],
  under: ['#3f4547', 0.45],
};
const GRASS = { '#5d7d3c': '#6a6b3b', '#6f8d44': '#7c7440', '#4d6d38': '#53603c' },
  DIRT = { '#8a6a45': '#5f4d3d', '#7a5b3b': '#524334' },
  GLASS = { '#ffc261': '#c3d873' };
const paint = (c, what) =>
  what === 'tables' && c === '#ff9a3c'
    ? '#b3662c'
    : what === 'grass'
      ? GRASS[c] || c
      : what === 'dirt'
        ? DIRT[c] || c
        : what === 'stone'
          ? blend(c, '#474f4c', 0.72)
          : what === 'tufts'
            ? '#a08f55'
            : GLASS[c] ||
              (PART[what] && !['#ffc05a', '#ffb649', '#ff9a3c', '#f3e6c4', '#1d1a18'].includes(c) ? blend(c, ...PART[what]) : c);

const LEAF = ['#b4672c', '#c98b35', '#8e4a2a', '#a87a35'].map((c) => new T.Color(c)),
  SOIL = ['#4b3a2f', '#5b4838', '#433630'].map((c) => new T.Color(c));
function ground(x, y, k, { path, pit, step, h }) {
  if (pit > 0.3 && step < 0.13) {
    const row = hypot(x - 6, y - 6) < 1 ? 0 : sin((x + y) * 1.05 * PI + 0.4 * sin(x * 2));
    return k.lerp(SOIL[row > 0.1 ? 1 : row > -0.5 ? 0 : 2], 0.82);
  } // a dug field, in rows
  if (pit <= 0.02 && path > 0.5 && rand(x * 3.7, y * 2.9) > 0.8) k.lerp(LEAF[floor(h * 4) % 4], 0.6);
  return k;
}

function land(ctx) {
  const { put, at, K, G, spots, placed, tree, PIT, RP } = ctx,
    k = (ctx.kit = kit(ctx));
  ctx.I0 = I0;
  k.linen = new Linen(ctx.crew.size + 24);
  ctx.scene.add(k.linen.m);
  const still = (ctx.still = {
      pumpkin: new Tape(),
      rod: new Tape(),
      cut: new Tape(),
      tri: new Tape(),
      candy: new Tape(),
      aura: null,
    }),
    lanterns = (ctx.lanterns = []);
  const free = (x, y) => hypot(x - 6, y - 6) < 6.1;
  // a pumpkin that stands somewhere; those with a face throw their light when it is dark
  const lay = (p, s, seed, yaw = PI / 4, face = 0, tilt = 0, col, hot = 0) => {
    const w = local(null, V(p.x, p.y + s * 0.35, p.z), [tilt, yaw, tilt * 0.6], [s, s, s]);
    pumpkin(still, w, seed, { face: face ? 1 : undefined, lit: face, col, hot });
    if (face) lanterns.push({ p: V(p.x, p.y + s * 0.35, p.z), yaw, s, g: p.y, seed });
  };
  const stick = (a, b, w, c, o = I0) => {
    const d = V().subVectors(b, a),
      l = d.length(),
      m = new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    m.setPosition(a.clone().lerp(b, 0.5));
    put(V(0, 0, 0), [w, l + w * 0.5, w], c, [0, 0, 0], 'cyl', m.premultiply(o));
  };

  // trees with nothing on them, all bent the way the wind goes
  const BARK = ['#3b3834', '#453f38', '#332f2e'];
  tree.forEach(({ p, s }, i) => {
    if (p.x + p.z > 9.0 * K && abs(p.x - p.z) < 4 * K) return;
    const c = BARK[i % 3],
      r = (q) => rand(i + 3, q);
    let a = p.clone().add(V(0, -0.1, 0)),
      d = V(-0.12 + 0.2 * r(1), 1, 0.05 - 0.2 * r(2));
    const S = s * 1.25;
    for (let j = 0; j < 4; j++) {
      const b = a.clone().addScaledVector(d, (0.62 - 0.09 * j) * S);
      stick(a, b, (0.2 - 0.042 * j) * S, c);
      if (j)
        for (let q = 0; q < 2; q++) {
          const g = r(j * 5 + q) * 6.28 + q * PI,
            e = b.clone().add(V(cos(g) * 0.52, 0.3 + 0.22 * r(j + q * 3), sin(g) * 0.52).multiplyScalar(S * (1 - 0.16 * j))),
            f = e.clone().add(V(cos(g + 0.9) * 0.22, 0.3, sin(g + 0.9) * 0.22).multiplyScalar(S * 0.9));
          stick(b, e, 0.065 * S, c);
          stick(e, f, 0.038 * S, c);
          if (r(j * 7 + q) > 0.45)
            stick(e, e.clone().add(V(cos(g - 1) * 0.26, 0.1, sin(g - 1) * 0.26).multiplyScalar(S)), 0.034 * S, c);
        }
      a = b;
      d = V(d.x + (r(j + 20) - 0.62) * 0.7, 1, d.z + (r(j + 30) - 0.4) * 0.7).normalize();
    }
    for (let j = 0; j < 7; j++) {
      const g = r(j + 50) * 6.28,
        z = (0.15 + 0.55 * r(j + 60)) * S;
      put(
        V(p.x + cos(g) * z, p.y + 0.035, p.z + sin(g) * z),
        [0.12, 0.02, 0.09],
        pick(['#b4672c', '#c98b35', '#8e4a2a'], r(j + 70)),
        [0.2 * r(j), g, 0.2],
      );
    }
  });

  // the way in is a crypt, and somebody is at home
  {
    const o = new T.Matrix4().makeRotationY(spots.railTurn).setPosition(spots.mine.x, spots.mine.y - 0.02, spots.mine.z),
      b = (x, y, z, s, c, r, sh, gl) => put(V(x, y, z), s, c, r || undefined, sh, o, gl),
      ST = ['#7b8583', '#69736f', '#8b938c'];
    b(0, 0.06, 0.35, [2.5, 0.16, 1.5], ST[1]);
    b(0, 0.19, 0.2, [2.2, 0.14, 1.2], ST[0]);
    b(0, 1.12, -0.55, [1.95, 1.9, 1.5], ST[1]);
    for (const s of [-1, 1]) {
      b(s * 0.84, 1.1, 0.32, [0.24, 1.7, 0.24], ST[2], 0, 'cyl');
      b(s * 0.84, 0.33, 0.32, [0.36, 0.14, 0.36], ST[0]);
      b(s * 0.84, 1.93, 0.32, [0.36, 0.12, 0.36], ST[0]);
      b(s * 0.62, 2.42, -0.1, [1.45, 0.13, 1.75], '#4f5a5a', [0, 0, -s * 0.46]);
    }
    b(0, 2.06, -0.05, [2.3, 0.18, 1.6], ST[0]);
    b(0, 2.28, 0.3, [1.1, 0.3, 0.2], ST[2]);
    b(0, 2.47, 0.3, [0.6, 0.2, 0.2], ST[2]);
    b(0, 3.02, 0.2, [0.09, 0.5, 0.09], ST[2]);
    b(0, 3.08, 0.2, [0.32, 0.09, 0.09], ST[2]);
    b(0, 0.88, 0.21, [0.92, 1.3, 0.03], '#0d1412', 0, 'box', true);
    b(0, 0.7, 0.222, [0.7, 0.95, 0.02], '#1c3326', 0, 'box', true);
    b(0.05, 0.55, 0.232, [0.46, 0.62, 0.02], '#3f6d3c', 0, 'box', true);
    b(-0.62, 0.86, 0.52, [0.07, 1.25, 0.62], '#2c3330', [0, -0.35, 0]); // the door stands open
    const q = V(0, 1.0, 0.95).applyMatrix4(o);
    ctx.lamp(q.x, q.y, q.z, 4.2, 4.2, '#a8dc6a');
    ctx.eyes = [-1, 1].map((s) => local(o, V(s * 0.085, 1.12, 0.24)));
  }

  // where the scheduled ones sleep: a stone with a nightcap on it, a wall of dug earth, and a blanket of the same
  spots.tents.forEach(({ at: p, turn }, i) => {
    const o = new T.Matrix4().makeRotationY(turn + PI).setPosition(p),
      b = (x, y, z, s, c, r, sh) => put(V(x, y, z), s, c, r || undefined, sh, o),
      r = (q) => rand(i + 1, q),
      st = pick(['#8a928c', '#77807c', '#949a90'], r(1)),
      lean = (r(2) - 0.5) * 0.22,
      sh = floor(r(3) * 3);
    b(0, 0.4, 1.12, [0.72, 0.92, 0.17], st, [-0.1, 0, lean]);
    if (sh === 0) b(-0.42 * lean, 0.84, 1.16, [0.72, 0.5, 0.17], st, [PI / 2 - 0.1, 0, 0], 'cyl');
    else if (sh === 1) {
      b(-0.9 * lean, 1.12, 1.19, [0.17, 0.62, 0.15], st, [-0.1, 0, lean]);
      b(-0.9 * lean, 1.16, 1.19, [0.52, 0.16, 0.15], st, [-0.1, 0, lean]);
    } else b(-0.4 * lean, 0.88, 1.16, [0.56, 0.14, 0.17], st, [-0.1, 0, lean]);
    for (const [x, y, w] of [
      [0, 0.58, 0.36],
      [0, 0.46, 0.26],
      [-0.04, 0.34, 0.3],
    ])
      b(x, y, 1.02 - y * 0.06, [w, 0.035, 0.03], '#4f5854', [-0.1, 0, lean]);
    const cap = [
        ['#b8483f', '#eee4d0'],
        ['#4c7c86', '#eee4d0'],
        ['#b08a3a', '#eee4d0'],
      ][i % 3],
      cy = sh === 1 ? 1.44 : sh === 0 ? 1.12 : 0.97,
      cx = -lean * cy;
    b(cx, cy, 1.17, [0.34, 0.09, 0.3], cap[1], [0, 0, lean], 'cyl');
    b(cx, cy + 0.16, 1.17, [0.3, 0.3, 0.27], cap[0], [0, 0, lean], 'cone');
    b(cx + 0.17, cy + 0.2, 1.13, [0.13, 0.3, 0.12], cap[0], [0, 0, -2.1], 'cone');
    b(cx + 0.3, cy + 0.08, 1.12, [0.1, 0.1, 0.1], cap[1], 0, 'ball');
    b(0, 0.03, 0.12, [0.9, 0.06, 1.62], '#2b2420');
    for (let j = 0; j < 14; j++) {
      const a = (j / 14) * 2 * PI + 0.3;
      b(
        sin(a) * 0.56,
        0.02,
        0.12 + cos(a) * 0.92,
        [0.24 + 0.08 * r(j + 5), 0.15, 0.24],
        pick(['#4b3a2f', '#5b4838', '#57483c'], r(j + 9)),
        [r(j), j, 0],
        'rock',
      );
    } // a made bed: a pillow, and a quilt out of old shirts
    b(0, 0.1, 0.74, [0.56, 0.12, 0.3], '#e9e2d0', [-0.12, 0.06, 0]);
    const Q = [
      ['#8d4a40', '#c9b48a', '#5d7a80'],
      ['#5f7a63', '#d0bb92', '#8d5a44'],
      ['#6a6489', '#cdbb98', '#5d7a80'],
    ][i % 3];
    for (let x = 0; x < 3; x++)
      for (let z = 0; z < 4; z++)
        b(
          (x - 1) * 0.235,
          x === 1 ? 0.315 : 0.255,
          -0.52 + z * 0.2,
          [0.245, 0.05, 0.205],
          Q[(x + z * 2 + floor(r(x + z * 5) * 2)) % 3],
          [0, 0, (1 - x) * 0.34],
        );
    for (const x of [-1, 1]) b(x * 0.37, 0.14, -0.22, [0.05, 0.22, 0.8], Q[1], [0, 0, x * 0.1]);
    b(0, 0.15, -0.63, [0.72, 0.24, 0.05], Q[1], [0.1, 0, 0]);
  });

  // the great one, among the graves, where the camp fire was. Its face is what lights that end of the island
  {
    const p = spots.fire,
      s = 1.42;
    lay(V(p.x, p.y - 0.06, p.z), s, 1815, PI / 4, 1, 0, '#b04a12', 1);
    ctx.great = ctx.lamp(p.x + 1.5, p.y + 0.8, p.z + 1.5, 9, 6.4, '#ff9234');
    for (let i = 0; i < 5; i++) {
      const a = 2 + i * 0.8,
        z = 1.15 + 0.25 * rand(i, 5);
      lay(at([p.x / K + 6 + ((cos(a) * z) / K) * -1, p.z / K + 6 + (sin(a) * z) / K]), 0.34 + 0.22 * rand(i, 6), i + 40);
    }
  }

  // the scarecrow over the field: a lantern for a head, one in each hand. It is the flood light, and it is in charge
  {
    const p = at([5.65, 2.45]),
      h = 2.2 * (0.6 + 0.4 * K),
      o = new T.Matrix4().makeRotationY(PI / 4).setPosition(p),
      b = (x, y, z, s, c, r, sh) => put(V(x, y, z), s, c, r, sh, o),
      W = V(0, h, 0);
    stick(V(0, -0.3, 0), V(0, h, 0), 0.13, '#4d4238', o);
    stick(V(-1.0, h - 0.62, 0), V(1.0, h - 0.5, 0), 0.09, '#4d4238', o);
    b(0, h - 0.86, 0, [0.72, 0.92, 0.4], '#3f4d4f', [0, 0, 0.03]);
    b(0, h - 0.62, 0.01, [0.84, 0.34, 0.44], '#4a5a5b', [0, 0, 0.06]);
    b(0.16, h - 0.95, 0.2, [0.22, 0.22, 0.03], '#a2703f', [0, 0, 0.2]);
    for (const s of [-1, 1]) {
      b(s * 0.6, h - 0.56 + s * 0.035, 0, [0.52, 0.26, 0.28], '#4a5a5b', [0, 0, 0.06]);
      for (let i = 0; i < 4; i++) {
        b(s * (0.9 + 0.04 * i), h - 0.6 + s * 0.05, -0.08 + i * 0.05, [0.03, 0.22, 0.03], '#c0a560', [0, 0, s * (0.9 + i * 0.3)]);
      }
      for (let i = 0; i < 4; i++)
        b(s * (0.08 + i * 0.08), h - 1.42 + 0.05 * (i % 2), 0.1, [0.14, 0.34, 0.05], '#3f4d4f', [0, 0, s * 0.1 * i]);
    }
    const hd = V(0, h + 0.06, 0.04).applyMatrix4(o);
    lay(V(hd.x, hd.y - 0.3, hd.z), 0.88, 11, PI / 4, 1, 0.12, '#a84a14', 1);
    b(0, h + 0.5, 0, [1.12, 0.05, 1.12], '#2f3335', [0.12, 0, -0.08], 'cyl');
    b(0, h + 0.76, -0.02, [0.66, 0.58, 0.62], '#363b3d', [0.05, 0, -0.12], 'cone');
    b(-0.1, h + 1.08, -0.05, [0.22, 0.34, 0.2], '#363b3d', [0.1, 0, 1.0], 'cone');
    b(0, h + 0.56, 0, [0.64, 0.08, 0.62], '#8a5a34', [0.12, 0, -0.08], 'cyl');
    for (const s of [-1, 1]) {
      const q = V(s * 0.98, h - 1.18 + s * 0.06, 0.02);
      stick(V(s * 0.98, h - 0.56 + s * 0.06, 0), q.clone().add(V(0, 0.16, 0)), 0.02, '#6d7472', o);
      const w = q.applyMatrix4(o);
      lay(V(w.x, w.y - 0.16, w.z), 0.48, 17 + s * 4, PI / 4 + s * 0.35, 1);
    }
    const l = V(0, h - 0.1, 2.7).applyMatrix4(o);
    ctx.lamp(l.x, l.y, l.z, 19 * K, 7.4 * K, '#ffa04a');
  }
  // the moon on the field: broad, pale, no shadow of its own
  {
    const l = (ctx.moonlight = new T.SpotLight('#b9d2c6', 1, 24 * K, 0.8, 0.9, 1.2));
    l.position.set(-7 * K, 9 * K, 1 * K);
    l.target.position.set(0.7 * K, -0.5, 0.8 * K);
    ctx.scene.add(l, l.target);
  }

  // the post by the queue, bent, with one hung on it
  {
    const p = at([10.9, 4.6]),
      t = V(p.x - 0.3, p.y + 1.95, p.z + 0.1);
    stick(V(p.x, p.y - 0.2, p.z), V(p.x + 0.04, p.y + 1.2, p.z), 0.12, '#4d4238');
    stick(V(p.x + 0.04, p.y + 1.2, p.z), V(p.x - 0.06, p.y + 2.05, p.z + 0.03), 0.1, '#4d4238');
    stick(V(p.x - 0.06, p.y + 2.05, p.z + 0.03), V(p.x - 0.46, p.y + 2.1, p.z + 0.16), 0.07, '#4d4238');
    const w = V(p.x - 0.44, p.y + 1.62, p.z + 0.16);
    stick(V(w.x, w.y + 0.2, w.z), V(w.x, p.y + 2.08, w.z), 0.02, '#6d7472');
    lay(V(w.x, w.y - 0.19, w.z), 0.54, 23, PI / 4 - 0.3, 1);
    ctx.lamp(w.x - 0.1, w.y + 1.1, w.z + 0.3, 7, 4.8 * K, '#ff9a3c');
  }

  // the ones that grow round the field, on their vines; every fifth has been cut already
  let n = 0;
  for (let i = 0; i < 90 * K && n < 30 * K; i++) {
    const a = rand(i, 61) * 2 * PI,
      r = RP + 0.45 + 1.9 * rand(i, 62),
      x = PIT[0] + cos(a) * r,
      y = PIT[1] + sin(a) * r;
    if (hypot(x - 6, y - 6) > 5.7 || ctx.path(x, y) < 0.55 || ctx.pit(x, y) > 0.1) continue;
    const q = [x, y],
      d = hypot(x - PIT[0], y - PIT[1]),
      A = atan2(y - PIT[1], x - PIT[0]);
    if ((A < 0.05 && A > -1.75 && d < RP + 1.4) || (A > 0.9 && A < 2.7 && d < RP + 2.4)) continue;
    if (hypot(x - 2, y - 7.6) < 1.9 || hypot(x - 5.65, y - 2.45) < 0.5 || hypot(x - 0.9, y - 5.6) < 2.6) continue;
    const s = 0.26 + 0.42 * rand(i, 63) ** 2,
      face = n % 5 === 0;
    lay(
      at(q),
      face ? s + 0.16 : s,
      i + 70,
      face ? PI / 4 + (rand(i, 64) - 0.5) * 0.8 : rand(i, 64) * 6,
      face ? 1 : 0,
      face ? 0 : (rand(i, 65) - 0.5) * 0.5,
    );
    if (!(n % 2)) {
      let v = [x, y],
        g = rand(i, 66) * 6.28;
      for (let j = 0; j < 4; j++) {
        g += (rand(i + j, 67) - 0.5) * 1.8;
        const e = [v[0] + (cos(g) * 0.26) / K, v[1] + (sin(g) * 0.26) / K];
        if (ctx.pit(...e) > 0.05) break;
        stick(at(v, 0.04), at(e, 0.04), 0.035, '#5b6437');
        if (j % 2) {
          const w = at(e, 0.1);
          put(w, [0.24, 0.03, 0.2], '#66713c', [0.3, g, 0.25], 'rock');
        }
        v = e;
      }
    }
    n++;
  }

  // coffins under the ones who wait; what a table is for, is dividing it
  placed
    .filter((b) => b.part === 'benches' && b.k === 'box')
    .forEach(({ m }, i) => {
      const p = V().setFromMatrixPosition(m),
        b = (x, y, s, c, r) => put(V(p.x + x, y + p.y - 0.3, p.z), s, c, r),
        W = ['#4b4038', '#443c3a'][i % 2];
      b(-0.25, 0.14, [1.55, 0.27, 0.38], W);
      b(0.72, 0.14, [0.5, 0.25, 0.32], W, [0, 0.0, 0]);
      b(-1.05, 0.14, [0.28, 0.25, 0.3], W);
      for (const x of [-0.6, 0.3]) b(x, 0.15, [0.16, 0.035, 0.43], '#a98f4e');
    });
  spots.tables.forEach((p, i) => {
    for (let j = 0; j < 54; j++) {
      const a = rand(j, i + 81) * 6.28,
        r = 0.4 * Math.sqrt(rand(j, i + 82)),
        y = 0.63 + 0.2 * (1 - r / 0.4) * rand(j, 83);
      sweet(
        still,
        null,
        V(p.x + cos(a) * r * 1.25 + 0.35 * (j % 2 ? 1 : -1), p.y + y, p.z + sin(a) * r * 0.52),
        0.085,
        j + i * 60,
      );
    }
  });
  // the scales have a candle on them, to judge a face by
  {
    const o = new T.Matrix4().makeRotationY(PI / 4).setPosition(spots.scales);
    for (const [x, z, h] of [
      [0.48, -0.32, 0.26],
      [0.38, -0.4, 0.17],
      [0.53, -0.16, 0.12],
    ]) {
      put(V(x, 0.14 + h / 2, z), [0.09, h, 0.09], '#e8e0c8', [0, 0, 0], 'cyl', o);
      put(V(x, 0.19 + h, z), [0.035, 0.09, 0.035], '#ffd36b', [0, 0.7, 0], 'cone', o, true);
    }
  }
  // and what got dropped on the way
  for (let i = 0; i < 46 * K; i++) {
    const L = ctx.PATHS[i % 3],
      u = rand(i, 91) * (L.length - 1),
      j = floor(u),
      f = u - j,
      x = mix(L[j][0], L[j + 1][0], f) + (rand(i, 92) - 0.5) * 0.6,
      y = mix(L[j][1], L[j + 1][1], f) + (rand(i, 93) - 0.5) * 0.6;
    if (free(x, y)) sweet(still, null, at([x, y], 0.035), 0.07, i + 300);
  }
  ctx.mist = Array.from({ length: round(30 * K) }, (_, i) => {
    const low = i % 4,
      a = rand(i, 101) * 6.28,
      r = low ? RP * Math.sqrt(rand(i, 102)) : 4 + 2 * rand(i, 102);
    return {
      x: (low ? PIT[0] : 6) + cos(a) * r,
      y: (low ? PIT[1] : 6) + sin(a) * r,
      s: (1.9 + 1.9 * rand(i, 103)) * (low ? 1 : 1.1),
      h: 0.12 + 0.34 * rand(i, 104),
      v: 0.05 + 0.08 * rand(i, 105),
      o: rand(i, 106) * 6,
    };
  });
  ctx.bats = Array.from({ length: 7 }, (_, i) => i);
  ctx.wings = ctx.moving('box', 40, undefined, false);
}

function frame(ctx, t, night) {
  const { kit: k, still, view, lanterns } = ctx;
  k.linen.end();
  for (const n of ['pumpkin', 'rod', 'cut', 'tri', 'candy']) still[n].play(k[n]);
  ctx.moonlight.intensity = mix(6, 125, night) * ctx.K;
  k.linen.m.material.emissiveIntensity = mix(0.1, 0.34, night);
  k.aura.m.material.opacity = mix(0.22, 1, night);
  k.fog.m.material.opacity = mix(0.4, 0.3, night);
  for (const l of lanterns)
    shed(
      k,
      view,
      l.p,
      l.yaw,
      l.s * 1.1,
      0.82 + 0.1 * sin(t * 11 + l.seed) * sin(t * 4.7 + l.seed * 2) + 0.08 * sin(t * 1.9 + l.seed),
      l.g,
    );
  const fog = night > 0.5 ? '#9db9b4' : '#d5dad7';
  for (const m of ctx.mist) {
    const d = t * m.v + m.o,
      p = ctx.at([m.x + 0.5 * sin(d), m.y + 0.5 * cos(d * 0.7)], m.h);
    k.fog.put(local(null, p, [-PI / 2, d * 0.2, 0], [m.s, m.s * 0.8, 1]), fog);
  }
  // two eyes in the crypt, that blink; and the bats that live over it
  {
    const b = t % 6.1 < 0.16 || t % 9.7 < 0.14 ? 0.08 : 1;
    for (const m of ctx.eyes) block(m, k.cut, V(0, 0, 0), [0.075, 0.055 * b, 0.02], [0, 0, 0], '#e8f59a');
  }
  const c = ctx.spots.mine;
  for (const i of ctx.bats) {
    const a = t * (0.42 + 0.05 * i) * (i % 2 ? 1 : -1) + i * 2.1,
      r = 1.7 + 0.5 * i,
      p = V(c.x + 1.2 + cos(a) * r, 3.9 + 0.35 * i + 0.4 * sin(t * 1.3 + i * 2), c.z + 1.0 + sin(a) * r * 0.8),
      f = 0.75 * sin(t * (15 + i) + i),
      yaw = -a + (i % 2 ? 0 : PI),
      o = local(null, p, [0, yaw, 0]),
      col = '#1d2024';
    block(o, ctx.wings, V(0, 0, 0), [0.08, 0.08, 0.17], [0, 0, 0], col);
    for (const s of [-1, 1]) {
      span(o, ctx.wings, V(s * 0.03, 0.01, 0), V(s * (0.03 + 0.2 * cos(f)), 0.2 * sin(f), 0.02), 0.02, 0.16, col);
      span(
        o,
        ctx.wings,
        V(s * (0.03 + 0.2 * cos(f)), 0.2 * sin(f), 0.02),
        V(s * (0.03 + 0.2 * cos(f) + 0.17 * cos(f * 0.3)), 0.2 * sin(f) - 0.11 * sin(f + 0.8), -0.05),
        0.02,
        0.1,
        col,
      );
    }
  }
}

// a big low moon, up to the left and half behind the hill, which is where the light comes from
const MOON =
  'radial-gradient(ellipse 17vmin 1.5vmin at calc(25% + 9vmin) calc(20% + 5.5vmin),#22343ae6 35%,#0000),radial-gradient(ellipse 13vmin 1.1vmin at calc(25% + -9vmin) calc(20% + 8.6vmin),#22343ae6 35%,#0000),radial-gradient(ellipse 9vmin 0.8vmin at calc(25% + -10vmin) calc(20% + -4vmin),#2a3d42b0 35%,#0000),radial-gradient(circle 2.6vmin at calc(25% + -3vmin) calc(20% + -5vmin),#a9ae8a50 92%,#0000),radial-gradient(circle 1.5vmin at calc(25% + 4vmin) calc(20% + 2vmin),#a9ae8a50 90%,#0000),radial-gradient(circle 3.8vmin at calc(25% + 2vmin) calc(20% + 6.5vmin),#a9ae8a44 90%,#0000),radial-gradient(circle 2.2vmin at calc(25% + 6vmin) calc(20% + -6vmin),#a9ae8a33 85%,#0000),radial-gradient(circle 1.1vmin at calc(25% + -6vmin) calc(20% + 4vmin),#a9ae8a50 90%,#0000),radial-gradient(circle 14vmin at 25% 20%,#0000 60%,#8f987a66 98%,#0000 99%),radial-gradient(circle 14vmin at calc(25% + 0vmin) calc(20% + 0vmin),#dfe1c0 99%,#0000),radial-gradient(circle 44vmin at calc(25% + 0vmin) calc(20% + 0vmin),#a9bfa455 30%,#0000)';
export default {
  name: 'Halloween',
  sound: Ghouls,
  beats: BEATS,
  light: {
    night: { hemi: ['#7f9ca6', '#4a4640', 1.95], key: ['#cfe0cf', 2.1, [-10, 8, 1.5]], warm: 1 },
    day: { hemi: ['#d3dcde', '#76705f', 2.1], key: ['#e9ebe4', 1.15, [-4, 12, 6]], warm: 0.3 },
  },
  sky: { night: `${MOON},linear-gradient(#17262d,#101a20 60%,#0a1013)`, day: 'linear-gradient(#a3aeb1,#c0c6c2 50%,#cfccbf)' },
  without: ['mine', 'rails', 'cart', 'tents', 'flood', 'post', 'fire', 'trees', 'rocks', 'barrel'],
  paint,
  ground,
  land,
  frame,
  worker: body,
  work: patch,
};
