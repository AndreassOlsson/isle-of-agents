// The hen. She sits where the mountain was and is about as big. A Swedish flower hen: rust brown, a white spot on every
// feather, a dark tail. The eggs are hers.
import * as T from 'three';
const { sin, cos, PI, max, min, hypot } = Math,
  mix = (a, b, t) => a + (b - a) * t;
const RUST = ['#9c4f24', '#87411d', '#ad5d2b', '#76371a'],
  DARK = ['#2b2a33', '#383440', '#20222b'],
  RED = '#c42f22';
class Mesh {
  constructor() {
    this.p = [];
    this.c = [];
    this.k = new T.Color();
  }
  tri(a, b, c, col, f = 1) {
    this.p.push(...a, ...b, ...c);
    this.k.set(col).multiplyScalar(f);
    for (let i = 0; i < 3; i++) this.c.push(this.k.r, this.k.g, this.k.b);
  }
  quad(a, b, c, d, col, f) {
    this.tri(a, b, c, col, f);
    this.tri(a, c, d, col, f);
  }
  // rings along a line: [x, y, up, down, wide]; tilt turns a ring to follow a neck
  loft(rows, n, colour) {
    const R = rows.map(([x, y, u, d, w, tilt = 0]) =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * 2 * PI,
          h = sin(a) * (sin(a) > 0 ? u : d);
        return [x - h * sin(tilt), y + h * cos(tilt), cos(a) * w];
      }),
    );
    for (let k = 0; k < R.length - 1; k++)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        this.quad(R[k][i], R[k][j], R[k + 1][j], R[k + 1][i], colour(k, i), 0.92 + (0.16 * ((k * 7 + i * 5) % 9)) / 9);
      }
    for (const [r, k] of [
      [R[0], 0],
      [R[R.length - 1], R.length - 1],
    ])
      for (let i = 1; i < n - 1; i++) this.tri(...(k ? [r[0], r[i], r[i + 1]] : [r[0], r[i + 1], r[i]]), colour(k, i));
    return R;
  }
  // a flat feather: root, the way it lies, its breadth, and out from the body
  feather(p, l, w, o, col, tip) {
    const at = (a, b, c) => p.map((v, i) => v + l[i] * a + w[i] * b + o[i] * c),
      a = at(0, 0, 0.3),
      b = at(0.55, 0.5, 0.6),
      c = at(1, 0, 1),
      d = at(0.55, -0.5, 0.6),
      m = at(0.5, 0, 1.25);
    this.tri(a, b, m, col);
    this.tri(b, c, m, col, 0.9);
    this.tri(c, d, m, col, 1.08);
    this.tri(d, a, m, col, 0.96);
    if (tip) {
      const x = at(0.7, 0.15, 1.34),
        y = at(0.92, 0.1, 1.38),
        z = at(0.92, -0.1, 1.38),
        v = at(0.7, -0.15, 1.34);
      this.quad(x, y, z, v, tip);
    }
  }
  make(mat) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    const m = new T.Mesh(g, mat);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

const BODY = [
  [-2.55, 2.55, 0.22, 0.25, 0.14],
  [-2.1, 2.2, 0.55, 0.85, 0.55],
  [-1.3, 1.75, 0.85, 1.7, 1.15],
  [-0.4, 1.55, 0.85, 1.6, 1.5],
  [0.5, 1.6, 1.0, 1.65, 1.52],
  [1.25, 1.85, 1.1, 1.85, 1.28],
  [1.85, 2.05, 0.95, 1.7, 0.9],
  [2.2, 2.1, 0.45, 0.8, 0.42],
];
export function Hen(ctx, where, size) {
  const mat = new T.MeshStandardMaterial({ flatShading: true, roughness: 0.95, vertexColors: true, side: T.DoubleSide }),
    h = ctx.hash,
    all = new T.Group(),
    body = new Mesh(),
    head = new Mesh();
  body.loft(BODY, 12, (k, i) => RUST[(k * 3 + i) % 4]);
  const on = (x, a) => {
    let i = 0;
    while (i < BODY.length - 2 && x > BODY[i + 1][0]) i++;
    const A = BODY[i],
      B = BODY[i + 1],
      t = min(1, max(0, (x - A[0]) / (B[0] - A[0]))),
      g = (j) => mix(A[j], B[j], t);
    return [x, g(1) + sin(a) * (sin(a) > 0 ? g(2) : g(3)), cos(a) * g(4)];
  };
  for (let r = 0; r < 11; r++)
    for (let j = 0; j < 13; j++)
      for (const s of [1, -1]) {
        const a = PI / 2 - ((j + (r % 2) * 0.5) / 12.5) * 2.5,
          x = 1.95 - r * 0.36 + 0.06 * h(r, j);
        if (a < -0.9) continue;
        const p = on(x, a),
          back = on(x - 0.5, a - 0.05),
          out = [0, sin(a), cos(a) * s],
          side = on(x, a - 0.22);
        p[2] *= s;
        back[2] *= s;
        side[2] *= s;
        const l = back.map((v, i) => (v - p[i]) * 1.05),
          w = side.map((v, i) => (v - p[i]) * 1.5);
        body.feather(
          p,
          l,
          w,
          out.map((v) => v * 0.07),
          h(j, r + 40 * s) > 0.84 ? '#3b2320' : RUST[(r * 5 + j * 3) % 4],
          h(r + 20 * s, j) > 0.5 + 0.035 * j ? '#dcb98a' : null,
        );
      }
  // the wing, folded: three rows of long ones
  for (const s of [1, -1])
    for (let r = 0; r < 3; r++)
      for (let j = 0; j < 7 - r; j++) {
        const p = [0.95 - j * 0.33 - r * 0.16, 2.05 - r * 0.3 - j * 0.035, s * (1.62 - 0.03 * r - max(0, j - 3) * 0.07)];
        body.feather(
          p,
          [-0.95 - 0.12 * r, -0.1 - 0.1 * r, -0.05 * s],
          [0.03, -0.44, 0.06 * s],
          [0, 0.02, 0.09 * s],
          r === 2 ? DARK[j % 3] : r ? '#6d3216' : RUST[(j + r) % 4],
          r < 2 && j % 2 ? '#dcb98a' : null,
        );
      }
  for (let i = 0; i < 9; i++) {
    const a = 1.0 + i * 0.16,
      z = ((i % 3) - 1) * 0.28,
      l = 1.75 - 0.11 * Math.abs(i - 3);
    body.feather(
      [-1.95 + i * 0.03, 2.35, z],
      [-sin(a) * l * 0.9 + 0.15, l * (0.98 - 0.1 * i), z * 0.6],
      [0.32 - 0.02 * i, 0.22, 0],
      [0, 0, 0.08 * (z < 0 ? -1 : 1)],
      DARK[i % 3],
      i % 2 ? '#e9dcc4' : null,
    );
  }
  const NECK = [
    [-0.1, -0.3, 0.8, 1.0, 1.0, -0.15],
    [0.12, 0.45, 0.62, 0.72, 0.74, -0.62],
    [0.34, 1.05, 0.47, 0.5, 0.53, -0.85],
    [0.46, 1.55, 0.4, 0.4, 0.42, -0.95],
  ];
  head.loft(NECK, 10, (k, i) => ['#b5662c', '#c57a35', '#a85a26'][(k + i) % 3]);
  for (let r = 0; r < 4; r++)
    for (let j = 0; j < 9; j++) {
      const a = (j / 9) * 2 * PI + r * 0.35,
        y = 1.45 - r * 0.42,
        w = 0.43 + r * 0.16,
        x = 0.45 - r * 0.17;
      head.feather(
        [x + cos(a) * w * 0.95, y, sin(a) * w],
        [cos(a) * 0.15 - 0.05, -0.62, sin(a) * 0.15],
        [-sin(a) * 0.34, 0, cos(a) * 0.34],
        [cos(a) * 0.06, 0.02, sin(a) * 0.06],
        ['#c57a35', '#a85a26', '#d18b42'][(r + j) % 3],
        (r * 5 + j) % 3 ? '#f1e4cb' : '#2b2a33',
      );
    }
  head.loft(
    [
      [0.12, 1.8, 0.18, 0.2, 0.2],
      [0.3, 1.82, 0.4, 0.42, 0.38],
      [0.62, 1.84, 0.42, 0.42, 0.4],
      [0.9, 1.8, 0.28, 0.3, 0.26],
      [1.0, 1.78, 0.12, 0.16, 0.13],
    ],
    8,
    (k, i) => ['#b5662c', '#a85a26', '#c57a35'][(k + i) % 3],
  );
  head.loft(
    [
      [0.92, 1.78, 0.16, 0.15, 0.15],
      [1.2, 1.74, 0.1, 0.08, 0.08],
      [1.42, 1.62, 0.02, 0.02, 0.02],
    ],
    6,
    (k) => ['#e8a834', '#d89422', '#c98518'][k],
  );
  for (const [x, y, l, a] of [
    [0.18, 2.12, 0.42, -0.5],
    [0.4, 2.2, 0.58, -0.2],
    [0.64, 2.2, 0.56, 0.08],
    [0.86, 2.08, 0.38, 0.35],
  ])
    (head.feather([x, y - 0.1, 0], [sin(a) * l, cos(a) * l, 0], [0.34, 0, 0], [0, 0, 0.11], RED),
      head.feather([x, y - 0.1, 0], [sin(a) * l, cos(a) * l, 0], [0.34, 0, 0], [0, 0, -0.11], '#a92419'));
  for (const s of [1, -1]) {
    head.feather([0.92, 1.64, s * 0.1], [0.04, -0.52, s * 0.05], [0.26, 0, 0], [0, 0, s * 0.09], RED);
    head.loft(
      [
        [0.5, 1.84, 0.2, 0.22, 0.02],
        [0.501, 1.84, 0.001, 0.001, 0.001],
      ],
      4,
      () => RED,
    );
  }
  const B = body.make(mat),
    H = head.make(mat);
  H.position.set(1.45, 2.65, 0);
  all.add(B, H);
  const eye = [1, -1].map((s) => {
    const g = new T.Group(),
      a = new T.Mesh(
        new T.CylinderGeometry(0.15, 0.15, 0.06, 8).rotateX(PI / 2),
        new T.MeshStandardMaterial({ color: '#f0a81f', flatShading: true, emissive: '#5c3604' }),
      ),
      b = new T.Mesh(
        new T.CylinderGeometry(0.075, 0.075, 0.08, 7).rotateX(PI / 2),
        new T.MeshBasicMaterial({ color: '#120d10' }),
      ),
      lid = new T.Mesh(new T.BoxGeometry(0.36, 0.2, 0.09), new T.MeshStandardMaterial({ color: '#c98a58', flatShading: true }));
    g.add(a, b, lid);
    g.position.set(0.66, 1.9, s * 0.4);
    g.lid = lid;
    H.add(g);
    return g;
  });
  all.scale.setScalar(size);
  all.rotation.y = PI / 4 - 0.18;
  all.position.copy(where);
  ctx.scene.add(all);
  // she looks the way a hen looks: still, then all at once somewhere else. At night she mostly sleeps.
  return {
    all,
    frame(t, night) {
      const b = sin(t * 0.9),
        n = Math.floor(t / 2.3),
        q = min(1, (t / 2.3 - n) * 9),
        turn = (k) => (h(k, 3) - 0.35) * -1.5 * (h(k, 9) > 0.3 ? 1 : 0.2),
        doze = night > 0.5 && h(Math.floor(t / 16), 5) > 0.55 ? 1 : 0,
        blink = (t * 0.37) % 1 > 0.965 ? 1 : 0,
        shut = max(blink, doze * 0.75, night * 0.3);
      B.scale.set(1, 1 + 0.012 * b, 1 + 0.018 * b);
      H.position.y = 2.65 + 0.03 * b - doze * 0.22;
      H.rotation.set(
        0,
        mix(turn(n - 1), turn(n), q) * (1 - doze),
        (mix(h(n - 1, 7), h(n, 7), q) - 0.5) * 0.22 * (1 - doze) - doze * 0.16,
        'YXZ',
      );
      for (const e of eye) {
        e.lid.position.y = mix(0.22, 0.0, shut);
        e.lid.scale.y = mix(0.5, 1.7, shut);
      }
    },
  };
}
