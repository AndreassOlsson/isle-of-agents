// The egg: seven bands by six columns, so that one stroke of the brush can paint one column, a band at a time. The fourth
// band is a zigzag, and that is also where the shell breaks. One egg is 1 tall, its blunt end down, its middle in the origin.
import * as T from 'three';
const { sin, cos, PI, abs } = Math,
  LINE = [0, 0.15, 0.29, 0.42, 0.58, 0.71, 0.85, 1],
  ZIG = [0, 0, 0, 0.042, 0.042, 0, 0, 0];
const ring = (f, a) => {
  const y = -cos(f * PI) * 0.5;
  return [cos(a) * 0.39 * sin(f * PI) * (1 - 0.3 * y), y, sin(a) * 0.39 * sin(f * PI) * (1 - 0.3 * y)];
};
function band(b, columns = 1, out = []) {
  for (let c = 0; c < columns; c++)
    for (let j = 0; j < 2; j++) {
      const a = (4 * PI) / 3 + ((c * 2 + j) * PI) / 6,
        e = a + PI / 6,
        s = j ? -1 : 1,
        lo = LINE[b],
        hi = LINE[b + 1],
        zl = ZIG[b],
        zh = ZIG[b + 1];
      const p = ring(lo + zl * s, a),
        q = ring(lo - zl * s, e),
        r = ring(hi + zh * s, a),
        t = ring(hi - zh * s, e);
      if (b > 0) out.push(...p, ...r, ...q);
      if (b < 6) out.push(...q, ...r, ...t);
      if (b === 0) out.push(...p, ...r, ...t);
      if (b === 6) out.push(...p, ...r, ...q);
    }
  return out;
}
const geo = (pos) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  },
  some = (a, b) => {
    const o = [];
    for (let i = a; i <= b; i++) band(i, 6, o);
    return geo(o);
  };

// Colours a dye pot gives: onion skin, birch leaf, yolk, ink. Not pastels.
export const INK = '#23406b',
  RED = '#b93624',
  YOLK = '#f0a81f',
  LEAF = '#4b7a35',
  CHALK = '#f4ead2';
const SETS = [
    [RED, CHALK, YOLK],
    [INK, YOLK, CHALK],
    [YOLK, RED, CHALK],
    [LEAF, CHALK, RED],
    [CHALK, RED, INK],
    [RED, YOLK, INK],
    [INK, CHALK, RED],
  ],
  BARE = ['#ead8b8', '#d9b48a', '#f1e6d2', '#cfa078'];
export const bare = (n) => BARE[abs(Math.floor(n)) % 4],
  dye = (n) => SETS[abs(Math.floor(n)) % SETS.length];
/** what is on the brush: never the white one, it does not show */ export const wet = (n, k) => {
  const s = dye(n).filter((c) => c !== CHALK);
  return s[k % s.length];
};
export const pattern = (n, b, c) => {
  const [A, B, C] = dye(n),
    k = abs(Math.floor(n / 7 + n)) % 3;
  return b === 3
    ? C
    : k === 0
      ? b % 2
        ? B
        : A
      : k === 1
        ? b === 2 || b === 4
          ? c % 2
            ? B
            : A
          : b === 1 || b === 5
            ? B
            : A
        : b === 0 || b === 6
          ? B
          : A;
};

const M = new T.Matrix4(),
  TURN = Array.from({ length: 6 }, (_, c) => new T.Matrix4().makeRotationY((-c * PI) / 3));
export function Eggs(ctx, n) {
  const shell = new T.MeshStandardMaterial({ flatShading: true, roughness: 0.62, side: T.DoubleSide }),
    quiet = (p) => {
      p.m.receiveShadow = true;
      return p;
    };
  const cell = LINE.slice(1).map((_, b) => quiet(ctx.moving(geo(band(b)), n * 6, shell, false))),
    rings = LINE.slice(1).map((_, b) => quiet(ctx.moving(geo(band(b, 6)), n, shell, false)));
  const core = ctx.moving(some(0, 6), n * 2, shell),
    cup = ctx.moving(some(0, 3), n, shell),
    cap = ctx.moving(some(4, 6), n * 2, shell),
    S = new T.Matrix4().makeScale(0.97, 0.97, 0.97);
  return {
    cup,
    cap,
    plain: core,
    /** an egg that is being painted: colour(band, column) */
    painted(m, colour) {
      core.put(M.multiplyMatrices(m, S), '#e9dcc0');
      for (let c = 0; c < 6; c++) {
        const q = new T.Matrix4().multiplyMatrices(m, TURN[c]);
        for (let b = 0; b < 7; b++) cell[b].put(q, colour(b, c));
      }
    },
    /** the top half of a shell on somebody's head */
    helmet(m) {
      for (const b of [4, 5, 6]) rings[b].put(m, '#eda92b');
    },
    /** one that is finished, a colour a band */
    done(m, n, from = 0, to = 6) {
      if (!from && to === 6) core.put(M.multiplyMatrices(m, S), '#e9dcc0');
      for (let b = from; b <= to; b++) rings[b].put(m, pattern(n, b, 0));
    },
  };
}
