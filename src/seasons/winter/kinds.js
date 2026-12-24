// What the yard agrees on: the colours and the beat. One swing of the hammer is 3.6 s, which is four bars of the carol, and
// every blow falls on the first beat of a bar, so they keep time with the music without anybody trying.
import { SWING, HIT, V } from '../../island/worker.js';
export const ROUND = SWING,
  hash = (x, y = 0) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
export const C = {
  cran: '#bb3341',
  deep: '#7e2433',
  spruce: '#3b745d',
  must: '#dfa63c',
  cream: '#f1e7d3',
  ink: '#41659a',
  rose: '#dc9080',
  wood: '#a06f42',
  bark: '#6b4a30',
  pale: '#c99b66',
  iron: '#4b4f5c',
  snow: '#e9eff6',
};
/** when the four bars begin: at a blow */
export const barOf = (t) => Math.floor(t / ROUND - HIT);
/** a worker's own clock. Most strike together, the others half a swing later, and nobody is a machine */
export const clockOf = (t, id) => t + (hash(id, 61) > 0.62 ? ROUND / 2 : 0) + 0.05 * (hash(id, 62) - 0.5);
/** a present: a box, two ribbons and a bow, standing on p */
export function gift(root, box, block, p, s, paper, band, turn = 0, tilt = 0, bow = true) {
  const o = new root.constructor()
    .makeRotationFromEuler({ isEuler: true, x: tilt, y: turn, z: tilt * 0.6, order: 'YXZ' })
    .setPosition(p);
  o.premultiply(root);
  const [w, h, d] = s,
    b = Math.min(w, d) * 0.17;
  block(o, box, V(0, h / 2, 0), s, [0, 0, 0], paper);
  block(o, box, V(0, h * 0.505, 0), [b, h * 1.03, d * 1.03], [0, 0, 0], band);
  block(o, box, V(0, h * 0.505, 0), [w * 1.03, h * 1.03, b], [0, 0, 0], band);
  if (bow)
    for (const e of [-1, 1])
      block(o, box, V(e * b * 0.75, h * 1.03 + b * 0.42, 0), [b * 1.35, b * 0.75, b * 0.7], [0, 0.3 * e, e * 0.5], band);
  return o;
}
export const PAPER = [
  [C.cran, C.cream],
  [C.cream, C.cran],
  [C.spruce, C.must],
  [C.must, C.deep],
  [C.ink, C.cream],
  [C.rose, C.spruce],
];
