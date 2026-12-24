// The island in three dimensions. Which place somebody belongs to, and the pose that goes with it, is in places.js. This file
// builds the land, gives everybody a spot, and moves them. Time is handed in to frame(t), so a still is always the same still.
import * as T from 'three';
import { place, LAND, PATHS, along, routeOf } from './places.js';
import { shapes, worker, span, block, Pool, V, c01, sp, es, mix, SWING, HEAVE, HIT, LAND_AT } from './worker.js';
const PI = Math.PI,
  { sin, cos, abs, max, min, pow, hypot, atan2, floor, ceil, round } = Math;
const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647,
  hash = (x, y = 0) => {
    const s = sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - floor(s);
  };
const noise = (x, y) => {
  const i = floor(x),
    j = floor(y),
    f = x - i,
    g = y - j,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
};
const PIT = [6.55, 6.65],
  RP = 3.85;
// How much land a crew needs, and where each stands on it. The places are in places.js; the spacing is here, in metres, so
// that a worker keeps an arm's length however many come. A hundred have twice the island thirty have. Some places need more
// room than others, so a crew that is mostly digging gets a larger island than one that is mostly waiting.
const NEEDS = { field: 2.35, front: 4, gate: 4 };
export const landFor = (figures) => {
  const n = {};
  for (const f of figures) n[f.place] = (n[f.place] || 0) + 1;
  const crew = max(30, figures.length, ...Object.entries(NEEDS).map(([a, k]) => (n[a] || 0) * k));
  return 1.48 * Math.sqrt(min(130, crew) / 30);
};
function room(area, n, K) {
  const g = (a, x, y) => [a[0] + x / K, a[1] + y / K],
    ring = (c, r, from, to, gap, k) => {
      const o = [];
      for (let R = r; o.length < k; R += gap[1]) {
        const m = max(1, floor((abs(to - from) * R) / gap[0]));
        for (let i = 0; i <= m && o.length < k; i++) {
          const a = from + ((to - from) * i) / m;
          o.push(g(c, cos(a) * R, sin(a) * R));
        }
      }
      return o;
    },
    seats = (c, cols, dy) =>
      Array.from({ length: n }, (_, i) => {
        const b = floor(i / 3);
        return g(c, (b % cols) * 2.75 + 0.4 + (i % 3) * 0.72, floor(b / cols) * dy + 0.12);
      });
  if (area === 'field') {
    const R = RP * K - 1.25;
    let o;
    // room to swing a pick, and a little less of it when there are more of them than that leaves places for
    for (let near = 1; ; near *= 0.95) {
      o = [];
      for (let i = -20; i <= 20; i++)
        for (let j = -20; j <= 20; j++) {
          const d = (i + (j & 1) * 0.5) * 3.0 * near,
            q = j * 2.15 * near + 0.3,
            x = (q + d) / 1.414,
            y = (q - d) / 1.414;
          if (hypot(x, y) < R) o.push([x, y]);
        }
      if (o.length >= n || near < 0.3) break;
    }
    o.sort((a, b) => hypot(...a) - hypot(...b));
    return Array.from({ length: n }, (_, i) => g(PIT, ...o[i % o.length]));
  }
  if (area === 'queue') return ring(PIT, RP * K + 0.75, -0.12, -1.62, [1.02, 1.25], n);
  if (area === 'camp') return ring(LAND.fire, 2.5, -3.35, -1.25, [2.1, 2.2], n);
  if (area === 'bench') return seats([7.2, 0.55], K < 1.8 ? 2 : 3, 1.35);
  if (area === 'done') return Array.from({ length: n }, (_, i) => sit(i, K).p);
  if (area === 'front' && n > 3) {
    // more than the near corner holds: in a bow along the edge, two or three deep
    const rows = n < 9 ? 1 : n < 25 ? 2 : 3,
      m = ceil(n / rows);
    return Array.from({ length: n }, (_, i) => {
      const k = floor(i / m),
        here = min(m, n - k * m),
        r = 5.15 * K - k * 1.05,
        a = PI / 4 + ((i % m) - (here - 1) / 2 + (k % 2) * 0.5 * (here === m)) * min(1.75 / r, 1.15 / m);
      return g(PIT, cos(a) * r, sin(a) * r);
    });
  }
  if (area === 'front')
    return Array.from({ length: n }, (_, i) => {
      const d = (i - (n - 1) / 2) * 3.0;
      return g([10.75, 10.75], d / 1.414, -d / 1.414);
    });
  if (area === 'gate')
    return Array.from({ length: n }, (_, i) => {
      // one line up to five, then two abreast, and closer together rather than into the ones at the front
      const q = SCALE(K),
        r = hypot(q[0] - PIT[0], q[1] - PIT[1]),
        two = n > 5,
        j = two ? (i + 1) >> 1 : i,
        step = two ? min(1.12, (0.52 * r * K) / (n >> 1)) : 1.12,
        a = atan2(q[1] - PIT[1], q[0] - PIT[0]) - (i ? 1.45 + (j - 1) * step : 0) / (r * K),
        R = r - (two && i && i % 2 === 0 ? 0.95 / K : 0);
      return [PIT[0] + cos(a) * R, PIT[1] + sin(a) * R];
    });
  if (area === 'door')
    return Array.from({ length: n }, (_, i) => g([LAND.house[0], LAND.house[1]], 3.0 + (i ? 0.5 : 0), 1.3 + i * 1.1));
  if (area === 'porch') return ring(LAND.table, 1.15, 0.6, 5.4, [1.3, 1.2], n);
  return null;
}
// where the finished ones sit: long tables, three a side, filled two and two so that nobody faces an empty bench for long
const COLS = (K) => (K > 2 ? 2 : 1),
  TABLE = (k, K) => [1.62 + ((k % COLS(K)) * 3.1) / K - (K > 2 ? 0.35 : 0), 7.55 + (floor(k / COLS(K)) * 2.15) / K];
const sit = (i, K) => {
  const t = floor(i / 6),
    j = i % 6,
    c = TABLE(t, K),
    s = j % 2 ? 1 : -1;
  return {
    p: [c[0] + (((j >> 1) - 1) * 0.74) / K, c[1] + (s * 0.74) / K],
    yaw: s > 0 ? PI : 0,
    first: s < 0,
    beat: hash(t * 3 + (j >> 1), 5),
  };
};
// and where the ones with something to show stand in line for the scales, outside the pit, clear of the ones who dig
const SCALE = (K) => {
  const a = 2.02,
    r = RP + 1.75 / K;
  return [PIT[0] + cos(a) * r, PIT[1] + sin(a) * r];
};
export const MODES = {
  night: { hemi: ['#7487b8', '#3a3140', 1.35], key: ['#a9c0ff', 2.0, [-7, 11, 5]], warm: 1 },
  day: { hemi: ['#cfe3ee', '#8c7a55', 1.5], key: ['#fff0cf', 3.1, [7, 12, 2.5]], warm: 0.12 },
};

const BEATS = [
  ['heave', HEAVE],
  ['hit', HIT],
  ['land', LAND_AT],
]; // when in a blow something is heard
// season: what the time of year changes (docs/SEASONS.md). Without one this is the mine. was: the island this one takes
// over from, so that a change of season keeps the picture's canvas, the crew and everybody's place.
export function Island(
  canvas,
  { home, now, mode = 'night', shadow = 2048, scale = 1.16, land = 0, season = {}, was = null } = {},
) {
  const K = was?.K || land || landFor(home.figures),
    paint = (c, what) => season.paint?.(c, what) ?? c,
    NIGHT = { ...MODES.night, ...season.light?.night },
    DAY = { ...MODES.day, ...season.light?.day };
  let here = 'land',
    off = false;
  const part = (name) => {
    here = name;
    off = !!season.without?.includes(name);
  };
  const R = was?.R || new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFShadowMap;
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.15;
  R.setClearColor(0, 0);
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(20, 1, 1, 400),
    mat = new T.MeshStandardMaterial({ flatShading: true, roughness: 0.92 }),
    vmat = new T.MeshStandardMaterial({ flatShading: true, roughness: 0.96, vertexColors: true });
  const hemi = new T.HemisphereLight(),
    key = new T.DirectionalLight();
  key.castShadow = true;
  key.shadow.mapSize.set(shadow, shadow);
  Object.assign(key.shadow.camera, { left: -8.4 * K, right: 8.4 * K, top: 8.4 * K, bottom: -8.4 * K, near: 1, far: 30 + 14 * K });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  scene.add(hemi, key);
  const warm = [],
    lamp = (x, y, z, i, d, c = '#ff9a3c') => {
      const l = new T.PointLight(paint(c, here), i, d, 1.7);
      l.position.set(x, y, z);
      l.base = i;
      if (!off) {
        scene.add(l);
        warm.push(l);
      }
      return l;
    };

  // ---- the land -------------------------------------------------------------------------------------------------
  const edge = (a) => {
    const x = cos(a),
      z = sin(a),
      k = pow(pow(abs(x), 5) + pow(abs(z), 5), -0.2) * 6.55,
      back = max(0, -(x + z) / 1.414);
    return K * (k * (0.93 + 0.05 * noise(a * 5 + 3, 1)) + 0.9 * pow(back, 6));
  };
  const pathD = (x, y) => {
    let m = 9;
    for (const L of PATHS)
      for (let i = 1; i < L.length; i++) {
        const [ax, ay] = L[i - 1],
          [bx, by] = L[i],
          dx = bx - ax,
          dy = by - ay,
          t = c01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
        m = min(m, hypot(x - ax - dx * t, y - ay - dy * t));
      }
    return m;
  };
  const pit = (x, y) => {
    const d = hypot((x - PIT[0]) * 0.92, y - PIT[1]) + 0.5 * noise(x * 1.3, y * 1.3) - 0.25;
    return 0.4 * sp(d, RP + 0.28, RP - 0.02) + 0.34 * sp(d, RP - 0.32, RP - 0.66);
  };
  const G = (x, y) => {
    const h = 0.1 * noise(x * 0.9 + 5, y * 0.9) - pit(x, y);
    return season.height ? season.height(x, y, h) : h;
  }; // the ground's height, in the island's own x, y
  const at = (p, h = 0) => V((p[0] - 6) * K, G(p[0], p[1]) + h, (p[1] - 6) * K);
  const C = (c) => new T.Color(c),
    CP = (what) => (c) => C(paint(c, what)),
    grass = ['#5d7d3c', '#6f8d44', '#4d6d38'].map(CP('grass')),
    dirt = ['#8a6a45', '#7a5b3b'].map(CP('dirt')),
    stone = ['#8d8a83', '#75736f', '#a19c92'].map(CP('stone'));
  {
    const pos = [],
      col = [],
      A = round(74 * K),
      N = round(22 * K),
      P = [],
      J = rnd(5);
    for (let i = 0; i <= N; i++) {
      P.push([]);
      for (let j = 0; j < A; j++) {
        const a = ((j + (i % 2) * 0.5) / A) * 2 * PI + (i < N ? (J() - 0.5) * 0.05 : 0),
          r = edge(a) * pow(i / N, 0.82) * (i < N && i ? 1 + (J() - 0.5) * 0.025 : 1),
          x = cos(a) * r,
          z = sin(a) * r;
        P[i].push([x, G(x / K + 6, z / K + 6), z]);
      }
    }
    const tri = (a, b, c, k) => {
        pos.push(...a, ...b, ...c);
        for (let i = 0; i < 3; i++) col.push(k.r, k.g, k.b);
      },
      top = (a, b, c) => {
        const x = (a[0] + b[0] + c[0]) / 3 / K + 6,
          z = (a[2] + b[2] + c[2]) / 3 / K + 6,
          h = hash(x * 3.1, z * 2.7),
          pd = pathD(x, z) + (h - 0.5) * 0.25,
          d = pit(x, z),
          st = max(a[1], b[1], c[1]) - min(a[1], b[1], c[1]);
        let k;
        if (d > 0.02) k = st > 0.13 ? stone[(h * 3) | 0] : dirt[(h * 2) | 0].clone().lerp(stone[0], 0.45 + 0.3 * h);
        else k = grass[(h * 3) | 0];
        k = k.clone();
        if (d <= 0.3 && pd < 0.42) k = dirt[(h * 2) | 0].clone();
        if (hypot(x - LAND.fire[0], z - LAND.fire[1]) < 1.5 + h) k.lerp(dirt[0], 0.7);
        k = season.ground?.(x, z, k, { path: pd, pit: d, step: st, h }) ?? k;
        tri(a, b, c, k.multiplyScalar(0.92 + 0.16 * hash(z, x)));
      };
    for (let i = 0; i < N; i++)
      for (let j = 0; j < A; j++) {
        const q = (j + 1) % A,
          a = P[i][j],
          b = P[i][q],
          c = P[i + 1][j],
          d = P[i + 1][q];
        if (i % 2) {
          top(a, b, d);
          top(a, d, c);
        } else {
          top(a, b, c);
          top(b, d, c);
        }
      }
    // the underside: turf, soil, clay, stone, hanging down to a point that is not quite in the middle
    const DEEP = 1.15 * K,
      lay = [
        [0, 1, '#4d6d38'],
        [-0.16, 1.012, '#5b4129'],
        [-0.55, 0.985, '#6b4a2e'],
        [-1.05, 0.955, '#8a6844'],
        [-1.6, 0.86, '#77706a'],
        [-2.6, 0.66, '#66625f'],
        [-3.8, 0.42, '#575452'],
        [-5.1, 0.2, '#4a4848'],
        [-6.2, 0.05, '#403f41'],
      ];
    let prev = P[N];
    for (let l = 1; l < lay.length; l++) {
      const [y, s, c] = lay[l],
        row = [];
      for (let j = 0; j < A; j++) {
        const a = ((j + (l % 2) * 0.5) / A) * 2 * PI,
          r = edge(a) * s * (1 + (noise(cos(a) * 3 + l * 7, sin(a) * 3) - 0.5) * (0.03 + 0.1 * l)),
          dr = (noise(cos(a) * 4 + 9, sin(a) * 4 + l) - 0.5) * 0.28 * l;
        row.push([cos(a) * r - 0.2 * l * 0.3, y * (l > 3 ? DEEP : 1) + (l > 1 ? dr : 0), sin(a) * r]);
      }
      const k = C(paint(c, 'under'));
      for (let j = 0; j < A; j++) {
        const q = (j + 1) % A,
          w = () => k.clone().multiplyScalar(0.86 + 0.28 * hash(j * 3.3, l * 9.1));
        tri(prev[j], prev[q], row[j], w());
        tri(prev[q], row[q], row[j], w());
      }
      prev = row;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new T.Mesh(g, vmat);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }

  // ---- what stands on it, all of it out of a few shapes ---------------------------------------------------------
  const still = {
    box: new Pool(new T.BoxGeometry(1, 1, 1), 1600, mat),
    cone: new Pool(new T.ConeGeometry(0.5, 1, 7).toNonIndexed(), 1200, mat),
    cyl: new Pool(new T.CylinderGeometry(0.5, 0.5, 1, 8).toNonIndexed(), 200, mat),
    rock: new Pool(
      (() => {
        const g = new T.DodecahedronGeometry(0.5, 0),
          p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const h = 1 + 0.28 * (hash(p.getX(i) * 9 + p.getY(i) * 5, p.getZ(i) * 7) - 0.5);
          p.setXYZ(i, p.getX(i) * h, p.getY(i) * h, p.getZ(i) * h);
        }
        g.computeVertexNormals();
        return g;
      })(),
      500,
      mat,
    ),
    tent: new Pool(new T.ConeGeometry(0.5, 1, 4).toNonIndexed(), 40, mat),
  };
  const I = new T.Matrix4(),
    J = rnd(21),
    placed = [],
    B = (p, s, c, r = [0, 0, 0], k = 'box', o = I) => {
      if (off) return;
      const q = still[k];
      block(o, q, p, s, r, paint(c, here));
      if (season.land && q.i) {
        const m = new T.Matrix4();
        q.m.getMatrixAt(q.i - 1, m);
        placed.push({ part: here, k, m, c });
      }
    };
  Object.values(still).forEach((p) => {
    p.begin();
    scene.add(p.m);
  });
  const glowAt = [],
    glows = [],
    glowGeo = new T.BoxGeometry(1, 1, 1),
    shine = (p, s, c, r = 0) => {
      const m = new T.Mesh(glowGeo, new T.MeshBasicMaterial({ color: paint(c, here), toneMapped: false }));
      m.position.copy(p);
      m.scale.set(...s);
      m.rotation.y = r;
      if (!off) scene.add(m);
      glows.push(m);
      return m;
    };
  // the mountain at the back, and the way in
  part('mountain');
  const Q = 0.45 + 0.55 * K;
  for (let i = 0; i < 26; i++) {
    const d = (i / 25 - 0.5) * 9.4 + 1.0,
      s = -0.75 + 0.9 * J() + abs(d) * 0.2,
      h = (3.7 - abs(d - 1.6) * 0.62) * (0.62 + 0.6 * J()),
      x = (s + d) / 2,
      y = (s - d) / 2;
    if (hypot(x - 3.7, y + 0.5) < 1.15 && y > -1.6) continue;
    B(
      V((x - 6) * K, h * 0.32 * Q - 0.25, (y - 6) * K),
      [(1.5 + J() * 0.9) * K, h * 1.25 * Q, (1.4 + J() * 0.8) * K],
      ['#7f7c78', '#6d6b69', '#918c84', '#625f60'][(J() * 4) | 0],
      [J() * 0.5 - 0.25, J() * 3, J() * 0.4 - 0.2],
      'rock',
    );
  }
  const MA = [3.62, -0.35],
    MB = [5.75, 3.95],
    mdir = atan2(MB[0] - MA[0], MB[1] - MA[1]),
    onRail = (u) => [mix(MA[0], MB[0], u), mix(MA[1], MB[1], u)];
  part('mine');
  {
    const o = new T.Matrix4().makeRotationY(mdir),
      c = at(MA);
    o.setPosition(c.x, c.y - 0.02, c.z);
    for (const [x, y, z, w, h, d, c] of [
      [-1.35, 0.7, -0.55, 1.5, 2.5, 1.5, 0],
      [1.4, 0.6, -0.6, 1.5, 2.3, 1.5, 1],
      [0, 2.35, -0.75, 2.6, 1.5, 1.6, 2],
      [-0.9, 2.6, -1.2, 1.6, 2.2, 1.6, 1],
      [1.0, 2.2, -1.3, 1.7, 2.0, 1.5, 0],
      [0, 1.0, -1.35, 2.6, 2.6, 1.7, 1],
    ])
      B(V(x, y, z), [w, h, d], ['#7f7c78', '#6d6b69', '#918c84'][c], [x * 0.2, x * 2 + 1, 0.1], 'rock', o);
    for (const [w, h, z, k] of [
      [1.42, 1.72, -0.42, '#120c0a'],
      [1.14, 1.5, -0.4, '#3a180b'],
      [0.86, 1.22, -0.38, '#7c3210'],
      [0.54, 0.84, -0.36, '#e0701f'],
      [0.28, 0.46, -0.34, '#ffc25a'],
    ])
      shine(V(0, h / 2, z).applyMatrix4(o), [w, h, 0.02], k, mdir);
    for (const s of [-1, 1]) B(V(s * 0.8, 0.9, 0.0), [0.24, 1.85, 0.26], '#7a5230', [0, 0, s * 0.05], 'box', o);
    B(V(0, 1.86, 0.0), [2.15, 0.26, 0.3], '#8a5f38', [0, 0, 0.03], 'box', o);
    B(V(0.1, 2.12, 0.05), [0.95, 0.24, 0.08], '#c9b98f', [0, 0, -0.05], 'box', o);
    const q = V(0, 1.0, 0.7).applyMatrix4(o);
    lamp(q.x, q.y, q.z, 9, 4.6);
  }
  // rails out of it, down to the pit, and a cart
  part('rails');
  {
    const n = round(19 * K);
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1),
        p = onRail(u);
      B(at(p, 0.04), [0.66, 0.05, 0.12], '#6b4a2e', [0, mdir, (J() - 0.5) * 0.1]);
      for (const s of [-1, 1])
        B(at([p[0] + (cos(mdir) * s * 0.2) / K, p[1] - (sin(mdir) * s * 0.2) / K], 0.09), [0.045, 0.05, 0.27], '#8b8e96', [
          -atan2(G(...onRail(min(1, u + 0.05))) - G(...onRail(max(0, u - 0.05))), 0.48),
          mdir,
          0,
        ]);
    }
  }
  part('cart');
  const cart = new T.Group();
  {
    const m = (c) => new T.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.8 }),
      add = (g, c, p, s) => {
        const x = new T.Mesh(g, m(c));
        x.position.set(...p);
        x.scale.set(...s);
        x.castShadow = x.receiveShadow = true;
        cart.add(x);
        return x;
      };
    add(new T.BoxGeometry(1, 1, 1), '#5f5147', [0, 0.36, 0], [0.56, 0.36, 0.72]);
    add(new T.BoxGeometry(1, 1, 1), '#3c3632', [0, 0.55, 0], [0.62, 0.05, 0.78]);
    for (const x of [-0.2, 0.2])
      for (const z of [-0.24, 0.24])
        add(new T.CylinderGeometry(0.5, 0.5, 1, 8).rotateZ(PI / 2), '#2f2d2f', [x, 0.16, z], [0.05, 0.2, 0.2]);
    for (let i = 0; i < 7; i++)
      add(
        still.rock.m.geometry,
        ['#8d8a83', '#e0a326', '#75736f'][i % 3],
        [(J() - 0.5) * 0.34, 0.6 + J() * 0.08, (J() - 0.5) * 0.5],
        [0.26, 0.22, 0.26],
      );
    cart.rotation.y = mdir;
    cart.visible = !off;
    scene.add(cart);
  }
  // the foreman's house: whoever is asked for an answer in there is another agent
  part('house');
  {
    const [hx, hy] = LAND.house,
      c = at([hx + 1, hy + 0.8]);
    for (let i = 0; i < 6; i++)
      B(V(c.x, 0.13 + i * 0.21, c.z), [2.0 + (J() - 0.5) * 0.08, 0.2, 1.6 + (J() - 0.5) * 0.08], i % 2 ? '#7a5a3b' : '#6a4c31');
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++)
        B(V(c.x - 0.08, 1.36 + (3 - i) * 0.24, c.z + s * (0.14 + i * 0.25)), [2.42, 0.09, 0.36], i % 2 ? '#7d3a26' : '#8e4630', [
          s * 0.78,
          0,
          0,
        ]);
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1]) B(V(c.x + s * 0.93, 1.4 + i * 0.2, c.z), [0.12, 0.2, 1.4 - i * 0.4], '#6a4c31');
    B(V(c.x + 1.02, 0.62, c.z + 0.2), [0.06, 1.05, 0.58], '#4a3120');
    B(V(c.x + 1.06, 0.62, c.z + 0.38), [0.05, 0.06, 0.06], '#d9a441');
    shine(V(c.x + 1.02, 0.85, c.z - 0.42), [0.03, 0.36, 0.4], '#ffc261');
    shine(V(c.x + 0.1, 0.82, c.z + 0.815), [0.6, 0.4, 0.03], '#ffc261');
    for (const [a, b] of [[c.x + 0.1, c.z + 0.83]]) {
      B(V(a, 0.82, b), [0.05, 0.42, 0.04], '#4a3120');
      B(V(a, 0.82, b), [0.62, 0.05, 0.04], '#4a3120');
    }
    B(V(c.x - 0.5, 2.35, c.z - 0.3), [0.3, 0.9, 0.3], '#6d6a68');
    lamp(c.x + 1.5, 1.0, c.z - 0.1, 5, 3.6);
    lamp(c.x + 0.1, 0.8, c.z + 1.4, 5, 3.4);
  }
  const hc = at([LAND.house[0] + 1, LAND.house[1] + 0.8]),
    chimney = V(hc.x - 0.5, 2.8, hc.z - 0.3);
  // benches: a plank on two stumps, and for the ones who are done a table with something on it
  part('benches');
  const bench = ([x, y], c = '#8a6238') => {
    B(at([x + 1.12 / K, y + 0.06 / K], 0.3), [2.3, 0.09, 0.42], c);
    for (const s of [0.25, 1.85]) B(at([x + s / K, y + 0.06 / K], 0.13), [0.26, 0.3, 0.32], '#5d4329', [0, 0, 0], 'cyl');
  };
  const nb = max(2, Math.ceil((home.figures.filter((f) => f.place === 'bench').length + 3) / 3)),
    nd = max(1, Math.ceil((home.figures.filter((f) => f.place === 'done').length + 1) / 6)),
    dc = K > 1.6 ? 2 : 1;
  const bc = K < 1.8 ? 2 : 3;
  for (let i = 0; i < nb; i++) bench([7.2 + ((i % bc) * 2.75) / K, 0.55 + (floor(i / bc) * 1.35) / K]);
  part('tables');
  for (let k = 0; k < nd; k++) {
    const [x, y] = TABLE(k, K);
    for (const d of [-0.12, 0.12]) B(at([x, y + d / K], 0.57), [2.35, 0.08, 0.27], d > 0 ? '#a5764c' : '#96693f');
    for (const e of [-0.9, 0.9]) B(at([x + e / K, y], 0.27), [0.1, 0.54, 0.44], '#5d4329');
    for (const e of [-1, 1]) {
      B(at([x, y + (e * 0.78) / K], 0.3), [2.3, 0.08, 0.34], '#8a6238');
      for (const w of [-0.85, 0.85]) B(at([x + w / K, y + (e * 0.78) / K], 0.13), [0.12, 0.28, 0.26], '#5d4329');
    }
    const c = at([x, y], 0.72);
    shine(c, [0.12, 0.18, 0.12], '#ffc05a');
    lamp(c.x, c.y + 0.5, c.z, 7, 3.6);
  }
  // the barrel they fill up from
  part('barrel');
  {
    const [x, y] = TABLE(0, K),
      q = at([x + 0.3 / K, y - 1.9 / K]);
    for (const s of [-0.22, 0.22]) B(V(q.x + s, q.y + 0.14, q.z), [0.12, 0.28, 0.5], '#5d4329');
    B(V(q.x, q.y + 0.55, q.z), [0.62, 0.86, 0.62], '#8a5a32', [0, 0, PI / 2], 'cyl');
    for (const s of [-0.3, 0.3]) B(V(q.x + s, q.y + 0.55, q.z), [0.65, 0.05, 0.65], '#4a4a50', [0, 0, PI / 2], 'cyl');
    B(V(q.x + 0.5, q.y + 0.42, q.z), [0.14, 0.06, 0.06], '#d9a441');
  }
  // the scales: whatever comes up from the pit is weighed before it counts
  part('scales');
  const sc = SCALE(K),
    sp0 = at(sc),
    dial = new T.Group();
  {
    const o = new T.Matrix4().makeRotationY(PI / 4).setPosition(sp0),
      b = (p, s, c, r, k = 'box') => B(V(...p), s, c, r, k, o);
    b([0, 0.06, 0], [1.25, 0.12, 1.0], '#6b6f78');
    b([0, 0.13, 0], [1.05, 0.03, 0.82], '#8b939f');
    b([-0.72, 0.95, 0], [0.14, 1.9, 0.14], '#6b4727');
    b([-0.72, 1.95, 0.02], [0.86, 0.16, 0.86], '#7a3a28', [PI / 2, 0, 0], 'cyl');
    dial.position.copy(V(-0.72, 1.95, 0.13).applyMatrix4(o));
    dial.rotation.y = PI / 4;
    const f = new T.Mesh(
      new T.CylinderGeometry(0.35, 0.35, 0.04, 16).rotateX(PI / 2),
      new T.MeshStandardMaterial({ color: '#f6ecd2', roughness: 1, emissive: '#5a4a2c' }),
    );
    dial.add(f);
    for (let i = -3; i <= 3; i++) {
      const m = new T.Mesh(new T.BoxGeometry(0.025, 0.07, 0.01), new T.MeshBasicMaterial({ color: '#3a2a20' }));
      m.position.set(sin(i * 0.6) * 0.28, cos(i * 0.6) * 0.28, 0.03);
      m.rotation.z = -i * 0.6;
      dial.add(m);
    }
    const n = new T.Mesh(
      new T.BoxGeometry(0.035, 0.3, 0.015).translate(0, 0.11, 0),
      new T.MeshBasicMaterial({ color: '#d2432a' }),
    );
    n.position.z = 0.04;
    dial.add(n);
    dial.needle = n;
    dial.visible = !off;
    scene.add(dial);
    const q = V(-0.72, 2.3, 0.6).applyMatrix4(o);
    lamp(q.x, q.y, q.z, 7, 4);
  }
  // ropes keep the line a line
  part('ropes');
  for (let i = 0; i < 5; i++) {
    const a0 = atan2(sc[1] - PIT[1], sc[0] - PIT[0]) - (1.2 + i * 1.5) / (hypot(sc[0] - PIT[0], sc[1] - PIT[1]) * K),
      P1 = (u) => {
        const r = RP + 0.92 / K;
        return at([PIT[0] + cos(u) * r, PIT[1] + sin(u) * r], 0);
      },
      da = 1.5 / (hypot(sc[0] - PIT[0], sc[1] - PIT[1]) * K),
      a = P1(a0),
      b = P1(a0 - da);
    B(V(a.x, a.y + 0.3, a.z), [0.08, 0.62, 0.08], '#8a6238');
    if (i === 2) {
      const l = V(a.x, a.y + 0.72, a.z);
      shine(l, [0.12, 0.15, 0.12], '#ffb649');
      lamp(l.x, l.y + 0.5, l.z, 6, 3.4);
    }
    if (i < 4) {
      const o = new T.Matrix4(),
        y = V(b.x - a.x, b.y - a.y, b.z - a.z),
        l = y.length();
      o.makeRotationY(atan2(y.x, y.z)).setPosition((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.5, (a.z + b.z) / 2);
      B(V(0, 0, 0), [0.035, 0.035, l], '#c9b98f', [0, 0, 0], 'box', o);
    }
  }
  part('ladder');
  {
    const a0 = atan2(LAND.ladder[1] - 6, 6),
      er = edge(a0),
      x = cos(a0) * er + 5.8,
      y = sin(a0) * er + 6;
    for (const s of [-0.2, 0.2]) B(V(x - 6 + 0.12, -1.0, y - 6 + s), [0.07, 2.9, 0.07], '#9a7040', [0, 0, -0.1]);
    for (let i = 0; i < 9; i++) B(V(x - 6 + 0.12 + (i - 4) * 0.03, -2.2 + i * 0.3, y - 6), [0.06, 0.06, 0.42], '#8a6238');
  }
  part('clock');
  {
    const p = at(LAND.clock);
    B(V(p.x, 1.0, p.z), [0.11, 2.0, 0.11], '#6b4727');
    B(V(p.x, 2.05, p.z), [0.62, 0.62, 0.12], '#5d4329', [0, PI / 4, 0]);
    shine(V(p.x + 0.05, 2.05, p.z + 0.05), [0.48, 0.48, 0.06], '#f3e6c4', PI / 4);
    B(V(p.x + 0.1, 2.12, p.z + 0.1), [0.035, 0.2, 0.03], '#1d1a18', [0, PI / 4, 0]);
    B(V(p.x + 0.14, 2.05, p.z + 0.06), [0.15, 0.035, 0.03], '#1d1a18', [0, PI / 4, 0]);
  }
  part('trees');
  const trees = [],
    tree = (x, y, s) => {
      const p = at([x, y]);
      trees.push({ p, s });
      B(V(p.x, p.y + 0.25 * s, p.z), [0.18 * s, 0.6 * s, 0.18 * s], '#5a3f28', [0, 0, 0], 'cyl');
      for (let i = 0; i < 4; i++)
        B(
          V(p.x, p.y + (0.62 + i * 0.42) * s, p.z),
          [(1.25 - i * 0.27) * s, 0.78 * s, (1.25 - i * 0.27) * s],
          ['#35573a', '#3f6640', '#476f44', '#55804b'][i],
          [(J() - 0.5) * 0.08, J() * 3, 0],
          'cone',
        );
    };
  [
    ...Array.from({ length: round(26 * (K - 1)) }, (_, i) => {
      const a = hash(i, 31) * 2 * PI,
        r = 5.75 + 0.5 * hash(i, 8);
      return [6 + cos(a) * r, 6 + sin(a) * r, 0.7 + 0.6 * hash(i, 5)];
    }).filter(([x, y]) => x + y > 5 && !(x + y > 17 && abs(x - y) < 6) && !(x > 10.5 && y < 4.4) && !(x < 3 && y > 6.5)),
    [7.1, -0.1, 1.15],
    [7.6, -0.3, 0.8],
    [11.6, 1.6, 1.25],
    [11.3, 0.5, 0.8],
    [11.5, 7.9, 0.7],
    [0.55, 11.3, 1.2],
    [1.5, 11.9, 0.8],
    [12.3, 11.0, 0.6],
    [7.9, 12.2, 0.7],
    [0.2, 4.2, 0.8],
  ].forEach((a) => tree(...a));
  part('rocks');
  for (let i = 0; i < 46 * K; i++) {
    const a = J() * 2 * PI,
      r = 3.2 + J() * 2.8,
      x = PIT[0] + cos(a) * r,
      y = PIT[1] + sin(a) * r,
      s = 0.12 + 0.26 * J() * J();
    if (hypot(x - 6, y - 6) > 5.6 || pathD(x, y) < 0.4) continue;
    B(at([x, y], s * 0.2), [s, s * 0.8, s], ['#8d8a83', '#75736f', '#a19c92'][(J() * 3) | 0], [J(), J() * 3, J()], 'rock');
  }
  part('tufts');
  for (let i = 0; i < 70 * K * K; i++) {
    const x = 0.4 + J() * 11.4,
      y = 0.4 + J() * 11.4;
    if (pit(x, y) > 0 || pathD(x, y) < 0.5 || hypot(x - 6, y - 6) > 6) continue;
    for (let k = 0; k < 3; k++)
      B(at([x + J() * 0.2, y + J() * 0.2], 0.07), [0.05, 0.24, 0.05], '#7d9a4a', [J() * 0.7 - 0.35, 0, J() * 0.7 - 0.35], 'cone');
  }
  const camp = [[0, 0, 1]];
  const tents = place(home, now()).tents.map((q, i, l) => ({ ...q, p: room('camp', l.length, K)[i] })),
    tentTurn = (p) => atan2(LAND.fire[0] + 0.4 - p[0], LAND.fire[1] + 0.4 - p[1]);
  part('tents');
  tents.forEach((q, i) => {
    const p = at(q.p),
      a = tentTurn(q.p);
    B(
      V(p.x - sin(a) * 0.28, p.y + 0.46, p.z - cos(a) * 0.28),
      [1.25, 0.98, 1.45],
      ['#b08d57', '#a07a4b', '#8e7a55', '#b59763'][i % 4],
      [0, a + PI / 4, 0],
      'tent',
    );
  });
  part('flood');
  const flood = new T.SpotLight(paint('#ffc684', 'flood'), 66 * K * K, 13.5 * K, 1.06, 0.75, 1.45);
  {
    const p = at([4.05, 4.15]);
    const h = 3.05 * (0.5 + 0.5 * K);
    B(V(p.x, h / 2 - 0.5, p.z), [0.12, h + 1.2, 0.12], '#5d4329');
    B(V(p.x, 0.3, p.z), [0.4, 0.5, 0.4], '#75736f', [0, 0.4, 0], 'rock');
    B(V(p.x + 0.16, h + 0.11, p.z + 0.16), [0.62, 0.32, 0.2], '#3a3632', [0.55, PI / 4, 0]);
    shine(V(p.x + 0.24, h + 0.05, p.z + 0.24), [0.5, 0.2, 0.06], '#fff0c8', PI / 4).rotation.set(0.55, PI / 4, 0, 'YXZ');
    flood.position.set(p.x + 0.34, h, p.z + 0.34);
    flood.target.position.set(0.9 * K, -0.6, 1.2 * K);
    flood.castShadow = true;
    flood.shadow.mapSize.set(1024, 1024);
    flood.shadow.bias = -0.002;
    flood.shadow.normalBias = 0.03;
    flood.shadow.camera.near = 0.4;
    flood.base = 62 * K * K;
    if (!off) {
      scene.add(flood, flood.target);
      glowAt.push(Object.assign(flood.position.clone(), { s: 1.9, o: 0.8 }));
    }
  }
  part('post');
  {
    const p = at([10.9, 4.6]);
    B(V(p.x, 0.9, p.z), [0.1, 1.9, 0.1], '#5d4329');
    shine(V(p.x, 1.92, p.z), [0.17, 0.22, 0.17], '#ffc261');
    lamp(p.x - 0.1, 1.95, p.z + 0.3, 13, 5.2 * K);
    if (!off) glowAt.push(V(p.x, 1.92, p.z));
  }
  // the fire
  part('fire');
  const fire = at(LAND.fire);
  for (let i = 0; i < 8; i++)
    B(
      V(fire.x + cos((i * PI) / 4) * 0.32, fire.y + 0.06, fire.z + sin((i * PI) / 4) * 0.32),
      [0.2, 0.16, 0.2],
      '#75736f',
      [0, i, 0],
      'rock',
    );
  for (let i = 0; i < 3; i++) B(V(fire.x, fire.y + 0.1, fire.z), [0.5, 0.08, 0.08], '#4a3120', [0, i * 1.05, 0.15]);
  const flames = [0, 1, 2, 3].map((i) => {
      const m = new T.Mesh(
        new T.ConeGeometry(0.5, 1, 5),
        new T.MeshBasicMaterial({ color: paint(['#ff6a1f', '#ff8f2b', '#ffc04a', '#ffe08a'][i], 'fire'), toneMapped: false }),
      );
      m.visible = !off;
      scene.add(m);
      return m;
    }),
    fireLight = lamp(fire.x, 1.15, fire.z, 11, 5.5);
  Object.values(still).forEach((p) => p.end());
  part('season');

  // soft light round a lamp: a picture turned to the eye
  const gc = document.createElement('canvas');
  gc.width = gc.height = 64;
  {
    const g = gc.getContext('2d'),
      q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, 'rgba(255,214,150,1)');
    q.addColorStop(0.25, 'rgba(255,160,70,.42)');
    q.addColorStop(1, 'rgba(255,120,30,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, 64, 64);
  }
  const gt = new T.CanvasTexture(gc),
    halos = [],
    halo = (i) =>
      halos[i] ||
      (halos[i] = (() => {
        const s = new T.Sprite(
          new T.SpriteMaterial({
            map: gt,
            blending: T.AdditiveBlending,
            depthWrite: false,
            transparent: true,
            toneMapped: false,
          }),
        );
        scene.add(s);
        return s;
      })());
  const his = [lamp(0, -9, 0, 5, 3.4), lamp(0, -9, 0, 5, 3.4), lamp(0, -9, 0, 6, 3.4)],
    lampBox = [0, 1, 2, 3, 4, 5, 6, 7].map(() => shine(V(0, -99, 0), [0.085, 0.11, 0.085], '#ffd98c'));
  // loose things in the air: chips, dust, smoke, sleep
  const P = shapes(mat, (2.2 * max(46, home.figures.length + 12)) | 0);
  Object.values(P).forEach((p) => scene.add(p.m));
  const rocks = new Pool(still.rock.m.geometry, 160, mat);
  scene.add(rocks.m);
  const fx = {
    chip: new Pool(new T.TetrahedronGeometry(0.5), 700, mat),
    spark: new Pool(new T.BoxGeometry(1, 1, 1), 900, new T.MeshBasicMaterial({ toneMapped: false })),
    puff: new Pool(
      new T.IcosahedronGeometry(0.5, 0),
      600,
      new T.MeshStandardMaterial({ flatShading: true, roughness: 1, transparent: true, opacity: 0.78 }),
    ),
  };
  Object.values(fx).forEach((p) => {
    scene.add(p.m);
    p.m.receiveShadow = false;
    p.m.castShadow = false;
  });

  // ---- who is here ----------------------------------------------------------------------------------------------
  let isl,
    crew = was?.crew || new Map(),
    board = home,
    clock = 0,
    ctx = null;
  const turn = { bench: 0, done: 0, queue: -PI / 2 + 0.25, door: -PI / 2, front: PI / 4, gate: -PI / 4 - 0.3, porch: 0 };
  function read(h, first) {
    board = h;
    isl = place(h, now());
    {
      const by = {};
      for (const f of isl.figures) (by[f.area] ??= []).push(f);
      for (const [a, l] of Object.entries(by)) {
        const q = room(a, l.length, K);
        if (q)
          l.forEach((f, i) => {
            f.p = q[i];
            f.i = i;
          });
      }
    }
    const seen = new Set(),
      by = {};
    for (const f of isl.figures) (by[f.area] ??= []).push(f);
    for (const [area, list] of Object.entries(by)) {
      if (area === 'queue' || area === 'gate' || first) continue;
      const free = list.map((f) => [f.p, f.i]),
        left = [];
      for (const f of list) {
        const c = crew.get(f.id),
          i = c && c.f.area === area ? free.findIndex(([p]) => hypot(p[0] - c.f.p[0], p[1] - c.f.p[1]) < 0.05) : -1;
        if (i >= 0) [f.p, f.i] = free.splice(i, 1)[0];
        else left.push(f);
      }
      left.forEach((f) => {
        [f.p, f.i] = free.shift();
      });
    }
    isl.figures.forEach((f, i) => {
      seen.add(f.id);
      let c = crew.get(f.id);
      if (!c) {
        c = { id: f.id, n: +(f.id.match(/\d+/) || [i])[0] * 0.618 + i * 0.01, off: hash(i, 7) * SWING, go: null };
        crew.set(f.id, c);
        if (!first) c.go = { line: routeOf(null, f.p), t: 0 };
      } else if (c.f.area !== f.area)
        c.go = {
          line:
            c.f.area === 'bench' || f.area === 'queue'
              ? [c.f.p, [9.6, 3.7], f.p]
              : [c.f.area, f.area].sort().join() === 'field,front'
                ? [c.f.p, f.p] // straight across
                : routeOf(c.f.p, f.p),
          t: 0,
        };
      else if (hypot(c.f.p[0] - f.p[0], c.f.p[1] - f.p[1]) > 0.3) c.go = { line: [c.f.p, f.p], t: 0 };
      c.f = f;
      if (c.go) {
        c.go.len = c.go.line.slice(1).reduce((s, q, k) => s + hypot(q[0] - c.go.line[k][0], q[1] - c.go.line[k][1]), 0);
      }
    });
    for (const [id, c] of crew)
      if (!seen.has(id)) {
        if (c.f && c.f.area === 'done' && !c.bye) {
          c.bye = true;
          c.go = { line: [c.f.p, [2.6, 10], [4.6, 10.6], LAND.ladder], t: 0 };
          crew.delete(id);
        } else crew.delete(id);
      }
  }
  read(home, !was);

  const view = was?.view || { yaw: PI / 4, pitch: 0.6, dist: 38, x: 0, y: -0.55, z: 0 },
    size = { w: 0, h: 0 };
  let light = MODES[mode],
    k = mode === 'night' ? 1 : 0;
  const LA = (a, b) => C(a).lerp(C(b), 1 - k);
  function lights() {
    const n = NIGHT,
      d = DAY;
    hemi.color.copy(LA(n.hemi[0], d.hemi[0]));
    hemi.groundColor.copy(LA(n.hemi[1], d.hemi[1]));
    hemi.intensity = mix(d.hemi[2], n.hemi[2], k);
    key.color.copy(LA(n.key[0], d.key[0]));
    key.intensity = mix(d.key[1], n.key[1], k);
    key.position.set(...n.key[2].map((v, i) => mix(d.key[2][i], v, k)));
  }
  const screen = (v) => {
    const q = v.clone().project(cam);
    return [(q.x * 0.5 + 0.5) * size.w, (-0.5 * q.y + 0.5) * size.h];
  };
  const tags = [];
  let api;
  function frame(t, only) {
    clock = t;
    lights();
    const ga = mix(DAY.warm, NIGHT.warm, k);
    Object.values(P).forEach((p) => p.begin());
    rocks.begin();
    Object.values(fx).forEach((p) => p.begin());
    if (ctx) {
      ctx.t = t;
      ctx.night = k;
      ctx.pools.forEach((p) => p.begin());
    }
    let hal = 0,
      asks = 0;
    tags.length = 0;
    const glow = (p, s, o, c = '#ffffff') => {
      const h = halo(hal++);
      h.visible = true;
      h.material.color.set(c);
      h.position.copy(p);
      h.scale.setScalar(s);
      h.material.opacity = o * ga;
    };
    for (const c of crew.values()) {
      const f = c.f;
      let p = f.p,
        pose = f.pose,
        yaw = turn[f.area] ?? 0,
        h = 0,
        step = 0,
        moving = false;
      const own =
        pose === 'work' ? t + (hash(c.n, 21) + hash(c.n, 22) - 1) * 0.26 + (hash(c.n, 23) > 0.9 ? 0.42 : 0) : t + c.off * 1.7;
      if (f.area === 'field') {
        yaw = hash(c.n, 6) > 0.5 ? 1.82 : -0.25;
        yaw += 0.3 * (hash(c.n, 3) - 0.5);
      }
      if (f.area === 'queue') yaw = atan2(PIT[0] - p[0], PIT[1] - p[1]) + 0.3 * (hash(c.n, 8) - 0.5);
      if (f.area === 'camp') {
        yaw = tentTurn(f.p) + PI;
      }
      if (f.area === 'done') {
        const q = sit(c.f.i, K);
        yaw = q.yaw;
        pose = 'drink';
        c.sit = q;
      }
      if (f.area === 'gate') yaw = c.f.i ? atan2(PIT[1] - p[1], p[0] - PIT[0]) : PI / 4;
      if (f.area === 'porch') yaw = atan2(LAND.table[0] - p[0], LAND.table[1] - p[1]);
      if (f.area === 'front') yaw = PI / 4 + (view.yaw - PI / 4) * 0.8;
      if (f.seat) h = f.area === 'bench' || f.area === 'done' ? 0 : 0;
      if (c.go) {
        if (c.go.t0 === undefined) c.go.t0 = t;
        const v = pose === 'work' || pose === 'stand' ? 0.78 : pose === 'carry' ? 0.85 : 1.3;
        step = (t - c.go.t0) * v;
        const q = step / (c.go.len * K || 0.01);
        if (q >= 1) c.go = null;
        else {
          moving = true;
          const a = along(c.go.line, q),
            b = along(c.go.line, min(1, q + 0.04));
          p = a;
          yaw = atan2(b[0] - a[0], b[1] - a[1]) || yaw;
          c.yaw = c.yaw === undefined ? yaw : c.yaw + atan2(sin(yaw - c.yaw), cos(yaw - c.yaw)) * 0.12;
          yaw = c.yaw;
          pose = pose === 'carry' ? 'carry' : pose === 'work' || pose === 'stand' ? 'drag' : 'walk';
        }
      }
      if (!c.go) c.yaw = undefined;
      const S = scale * (season.size || 1) * (0.9 + 0.2 * hash(c.n, 5)),
        q = at(p, h),
        root = new T.Matrix4().makeRotationY(yaw).setPosition(q);
      root.scale(V(S, S, S));
      if (pose === 'sleep') {
        q.x += sin(yaw + PI) * -0.0;
      }
      const dressed = season.dress?.(c, pose, t, ctx),
        mine = dressed?.t ?? own; // a season may set its own time
      const o = (season.worker || worker)(
        P,
        {
          root,
          pose,
          t: pose === 'drink' ? t : own,
          id: c.n,
          hat: f.tell.hat,
          thing: f.tell.thing,
          step,
          moving,
          beat: c.sit?.beat || 0,
          first: c.sit?.first,
          c,
          area: f.area,
          ctx,
          ...dressed,
        },
        worker,
      );
      c.at = q;
      const u = o.u,
        beat = () => {
          if (u === undefined) return;
          if (c.pu !== undefined)
            for (const [k, a] of season.beats || BEATS) if (c.pu < a && u >= a && u - c.pu < 0.3) api.on?.(k, q, c.n);
          c.pu = u;
        };
      if (season.work && f.area === 'field' && !moving) {
        season.work(ctx, { c, root, pose, t: mine, u, o, q });
        if (pose === 'work') beat();
      } else if (pose === 'work' || (pose === 'quiet' && f.area === 'field')) {
        // the rock it is at
        const rp = V(pose === 'work' ? 0.06 : -0.05, 0.1, pose === 'work' ? 1.02 : -0.42).applyMatrix4(root),
          u = o.u ?? 0,
          hit = pose === 'work' ? sp(u, HIT - 0.005, HIT + 0.006) * (1 - sp(u, HIT + 0.01, HIT + 0.09)) : 0,
          rs = scale * (0.78 + 0.22 * hash(c.n, 9));
        rp.y = G(rp.x / K + 6, rp.z / K + 6) + 0.16 * rs - 0.05 * hit;
        block(
          I,
          rocks,
          rp,
          [rs * (1 + 0.07 * hit), rs * 0.74 * (1 - 0.14 * hit), rs * (1 + 0.07 * hit)],
          [0.2, c.n * 3, 0.1],
          hash(c.n, 2) > 0.5 ? '#8b8780' : '#77746f',
        );
        block(
          I,
          rocks,
          rp.clone().add(V(0.24 * rs, 0.16 * rs, 0.1 * rs)),
          [rs * 0.3, rs * 0.3, rs * 0.3],
          [1, c.n, 0.4],
          '#e6ab2e',
        );
        if (pose === 'work') {
          const e = (u - HIT) * SWING,
            top = rp.clone().add(V(0, 0.34 * rs, 0)),
            n = floor(mine / SWING);
          if (e > 0 && e < 0.85) {
            for (let i = 0; i < 11; i++) {
              const a = hash(i + n * 13, c.n) * 6.28,
                v = 1.2 + 2.2 * hash(i, n + c.n),
                up = 1.6 + 2.6 * hash(i + 3, n),
                y = top.y + up * e - 5.4 * e * e;
              if (y < rp.y - 0.2) continue;
              const w = top.clone().add(V(cos(a) * v * e, 0, sin(a) * v * e));
              w.y = y;
              if (i < 6) {
                const z = 0.05 + 0.09 * hash(i, 4);
                block(I, fx.chip, w, [z, z, z], [e * 9, a, e * 7], '#8d8a83');
              } else if (e < 0.5) {
                const z = 0.045 * (1 - e * 1.7);
                block(I, fx.spark, w, [z, z * 2.4, z], [a, e * 5, 0], e < 0.15 ? '#fff0b8' : '#ffa030');
              }
            }
            for (let i = 0; i < 6; i++) {
              const a = i * 1.05 + c.n,
                r = 0.2 + 0.75 * pow(e, 0.55),
                z = 0.34 * sin(min(1, e / 0.85) * PI) * (0.6 + 0.6 * hash(i, n));
              block(I, fx.puff, rp.clone().add(V(cos(a) * r, 0.05 + 0.25 * e, sin(a) * r)), [z, z, z], [a, e, 0], '#a3937c');
            }
          }
          if (e > 0 && e < 0.16) glow(top, 1.5 * (1 - e / 0.16), 0.9);
          beat();
          const l = (u - LAND_AT) * SWING;
          if (l > 0 && l < 0.5)
            for (let i = 0; i < 5; i++) {
              const a = i * 1.26 + c.n,
                r = 0.15 + 0.5 * pow(l * 2, 0.5),
                z = 0.2 * sin(l * 2 * PI);
              block(
                I,
                fx.puff,
                V(cos(a) * r, 0.05 + 0.1 * l, sin(a) * r - 0.1).applyMatrix4(root),
                [z, z, z],
                [a, l, 0],
                '#a3937c',
              );
            }
        }
      }
      if (pose === 'drink') {
        const u = o.toast;
        if (c.pt !== undefined && c.pt < 0.865 && u >= 0.865 && c.sit.first) api.on?.('clink', q, c.n);
        c.pt = u;
      }
      if (pose === 'drag')
        for (let i = 0; i < 3; i++) {
          const u = (t * 1.4 + i / 3 + c.n) % 1,
            z = 0.16 * sin(u * PI);
          block(
            I,
            fx.puff,
            V(-0.2 + 0.1 * i, 0.05 + 0.2 * u, -1.15 - 0.3 * u).applyMatrix4(root),
            [z, z, z],
            [i, u * 3, 0],
            '#a3937c',
          );
        }
      if (pose === 'sleep' || pose === 'quiet')
        for (let i = 0; i < 3; i++) {
          const u = (t * 0.28 + i / 3 + c.off) % 1,
            z = (0.05 + 0.09 * u) * (pose === 'quiet' ? 0 : 1) * min(1, (1 - u) * 5);
          if (!z) continue;
          const w = q.clone().add(V(-sin(yaw) * -0.0 + 0.25 * sin(u * 5 + i), 0.95 + u * 1.25, 0.1 * cos(u * 4))),
            m = new T.Matrix4().makeRotationY(view.yaw).setPosition(w);
          for (const [a, b] of [
            [
              [-1, 1],
              [1, 1],
            ],
            [
              [1, 1],
              [-1, -1],
            ],
            [
              [-1, -1],
              [1, -1],
            ],
          ])
            span(
              m,
              fx.spark,
              V(a[0] * z, a[1] * z, 0),
              V(b[0] * z, b[1] * z, 0),
              z * 0.5,
              z * 0.3,
              '#c9d3ee',
              V(0, 0, 1),
              z * 0.3,
            );
        }
      if (o.head) {
        if (k > 0.3) glow(o.head, 0.34, 0.75);
      }
      if (o.lamp) {
        const l = his[asks],
          b = lampBox[asks];
        if (l) {
          l.position.copy(o.lamp).add(V(0.15, 0.05, 0.15));
        }
        if (b) {
          b.position.copy(o.lamp);
          b.rotation.y = yaw;
        }
        glow(o.lamp, 1.5 + 0.08 * sin(t * 9), 0.95);
        asks++;
      }
      if (f.his || f.area === 'field')
        tags.push({ f, yaw, p: V(0, 1.42, 0).applyMatrix4(root), q: V(0, 0.55, 0).applyMatrix4(root) });
      else
        tags.push({
          f,
          yaw,
          p: V(0, pose === 'sleep' ? 0.7 : 1.42, 0).applyMatrix4(root),
          q: V(0, pose === 'sleep' ? 0.2 : 0.55, 0).applyMatrix4(root),
        });
    }
    for (let i = asks; i < his.length; i++) his[i].position.y = -9;
    for (let i = asks; i < lampBox.length; i++) lampBox[i].position.y = -99;
    // fire, smoke, the cart
    flames.forEach((m, i) => {
      const a = t * (7 + i * 2.3) + i * 2;
      const s = [0.42, 0.34, 0.25, 0.15][i],
        h = [0.78, 0.72, 0.56, 0.36][i] * (1 + 0.22 * sin(a) + 0.1 * sin(a * 2.7));
      m.scale.set(s, h, s);
      m.position.set(fire.x + 0.05 * sin(a * 0.7), fire.y + 0.1 + h / 2, fire.z + 0.05 * cos(a * 0.9));
      m.rotation.y = a * 0.3;
    });
    const fl = 1 + 0.13 * sin(t * 13) + 0.09 * sin(t * 23.7);
    warm.forEach((l) => (l.intensity = l.base * ga * (l === fireLight ? fl : 1)));
    flood.intensity = flood.base * ga;
    for (const g of glowAt) glow(g, g.s || 1.3, g.o || 0.7, paint('#ffffff', 'halo'));
    if (flames[0].visible) glow(V(fire.x, fire.y + 0.45, fire.z), 2.6 * fl, 0.75, paint('#ffffff', 'halo'));
    if (!season.without?.includes('house'))
      for (let i = 0; i < 6; i++) {
        const u = (t * 0.13 + i / 6) % 1,
          z = 0.16 + 0.5 * u;
        block(
          I,
          fx.puff,
          chimney.clone().add(V(0.35 * u * u + 0.1 * sin(u * 6 + i), u * 2.0, -0.3 * u)),
          [z * (1 - pow(u, 6)), z * (1 - pow(u, 6)), z * (1 - pow(u, 6))],
          [u * 2, i, 0],
          '#9aa0ab',
        );
      }
    if (flames[0].visible)
      for (let i = 0; i < 9; i++) {
        const u = (t * 0.45 + hash(i)) % 1,
          z = 0.035 * (1 - u);
        block(
          I,
          fx.spark,
          V(fire.x + 0.3 * sin(i * 9 + u * 4), fire.y + 0.6 + u * 1.7, fire.z + 0.3 * cos(i * 5 + u * 3)),
          [z, z, z],
          [u, i, 0],
          paint('#ff9a3c', 'fire'),
        );
      }
    {
      const u = (t * 0.045) % 1,
        s = 0.02 + 0.8 * (u < 0.42 ? es(u / 0.42) : u < 0.5 ? 1 : u < 0.92 ? 1 - es((u - 0.5) / 0.42) : 0),
        p = at(onRail(s), 0.02);
      cart.position.copy(p);
      cart.position.y = p.y + 0.03 + 0.01 * abs(sin(t * 20)) * (u < 0.42 || (u > 0.5 && u < 0.92) ? 1 : 0);
    }
    {
      const w = [...crew.values()].find((c) => c.f.area === 'gate' && c.f.i === 0 && !c.go);
      dial.needle.rotation.z = w ? -0.9 - 0.25 * sin(t * 5.1) * sin(t * 0.9) - 0.06 * sin(t * 17) : 1.7;
    }
    if (ctx) {
      ctx.glow = glow;
      season.frame?.(ctx, t, k);
      ctx.pools.forEach((p) => p.end());
    }
    for (let i = hal; i < halos.length; i++) halos[i].visible = false;
    Object.values(P).forEach((p) => p.end());
    rocks.end();
    Object.values(fx).forEach((p) => p.end());
    cam.position.set(
      view.x + sin(view.yaw) * cos(view.pitch) * view.dist,
      view.y + sin(view.pitch) * view.dist,
      view.z + cos(view.yaw) * cos(view.pitch) * view.dist,
    );
    cam.lookAt(view.x, view.y, view.z);
    if (!only) R.render(scene, cam);
  }
  function resize(w, h, d) {
    size.w = w;
    size.h = h;
    R.setPixelRatio(d);
    R.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = 20;
    cam.updateProjectionMatrix();
  }
  // ---- what a season gets to work with ----------------------------------------------------------------------------
  if (season.land || season.frame || season.work || season.worker || season.dress) {
    const pools = [],
      add = (p, cast) => {
        p.m.castShadow = p.m.receiveShadow = cast;
        scene.add(p.m);
        return p;
      },
      lit = new T.MeshBasicMaterial({ toneMapped: false });
    const extra = {},
      GEO = {
        box: [still.box, 6000],
        cone: [still.cone, 3000],
        cyl: [still.cyl, 3000],
        rock: [still.rock, 1500],
        ball: [P.ball, 3000],
      },
      more = (k, glow) =>
        (extra[k + glow] ||= (() => {
          const p = add(new Pool(GEO[k][0].m.geometry, GEO[k][1], glow ? lit : mat), !glow);
          p.begin();
          return p;
        })());
    ctx = {
      V,
      K,
      season,
      scene,
      mat,
      at,
      G,
      pit,
      path: pathD,
      edge,
      hash,
      noise,
      rnd,
      LAND,
      PATHS,
      PIT,
      RP,
      tree: trees,
      placed,
      crew,
      view,
      fx,
      P,
      block,
      span,
      night: k,
      t: 0,
      pools,
      glow: () => {},
      spots: {
        house: hc,
        chimney,
        fire,
        scales: sp0,
        clock: at(LAND.clock),
        flood: flood.position,
        mine: at(MA),
        pit: at(PIT),
        tables: Array.from({ length: nd }, (_, i) => at(TABLE(i, K))),
        tents: tents.map((q) => ({ at: at(q.p), turn: tentTurn(q.p) })),
        rail: (u) => at(onRail(u)),
        railTurn: mdir,
      },
      /** put something that stands still: position, size, colour, turn, shape (box cone cyl rock ball), inside a matrix; glow: it shines */
      put: (p, s, c, r = [0, 0, 0], k = 'box', o = I, glow = false) => block(o, more(k, glow ? '*' : ''), p, s, r, c),
      /** a pool of moving things, emptied before every frame: fill it in frame(), work() or a worker's hooks with block() or span() */
      moving: (geo, n, m = mat, shadow = true) => {
        const p = add(new Pool(typeof geo === 'string' ? GEO[geo][0].m.geometry : geo, n, m), shadow);
        pools.push(p);
        return p;
      },
      lit,
      lamp,
      /** something that is heard, where it happens */ say: (kind, p, id = 0) => api.on?.(kind, p, id),
    };
    season.land?.(ctx);
    Object.values(extra).forEach((p) => p.end());
    pools.forEach((p) => {
      p.begin();
      p.end();
    });
  }
  function dispose() {
    const seen = new Set(),
      bin = (x) => {
        if (x && !seen.has(x)) {
          seen.add(x);
          x.dispose?.();
        }
      };
    scene.traverse((o) => {
      bin(o.geometry);
      [o.material].flat().forEach((m) => {
        if (m) {
          bin(m.map);
          bin(m);
        }
      });
      if (o.isInstancedMesh) o.dispose();
      if (o.isLight) o.dispose?.();
    });
  }
  api = {
    season,
    crew,
    size,
    dispose,
    K,
    scene,
    cam,
    R,
    mats: [mat, vmat],
    at,
    hemi,
    key,
    edge,
    frame,
    resize,
    view,
    tags,
    screen,
    read: (h) => read(h, false),
    board: () => board,
    isl: () => isl,
    night: (v) => {
      k = v;
    },
    info: () => R.info.render,
  };
  return api;
}
