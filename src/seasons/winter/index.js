// Christmas: the mine under snow and lights, the miners in Santa hats, and everything that is finished comes as a present.
// Colours and the beat are in kinds.js, the hats in body.js, the yard in land.js, the carol in sound.js.
import * as T from 'three';
import { barOf } from './kinds.js';
import { dress } from './body.js';
import { makePools, land, frame } from './land.js';
import { Carol } from './sound.js';
const on = new WeakMap(),
  PAINT = { '#4d6d38': '#e4ebf4', '#5d7d3c': '#dfe7f2', '#6f8d44': '#eaf0f7', '#5b4129': '#aeb9cb', '#6b4a2e': '#6d6170' };
export default {
  name: 'Christmas',
  sound: Carol,
  light: {
    night: { hemi: ['#6f8bd0', '#4a4a70', 1.0], key: ['#9db8ff', 1.05, [-7, 11, 5]], warm: 1 },
    day: { hemi: ['#cfdff2', '#a79d9c', 1.05], key: ['#ffdcb0', 2.3, [8, 7.5, 2.5]], warm: 0.22 },
  },
  sky: {
    night: 'radial-gradient(90% 72% at 50% 40%,#2a3f66,#15233f 52%,#0a1122)',
    day: 'linear-gradient(#a9bfd6,#d5dce4 55%,#f1dfd0)',
  },
  without: ['mine', 'cart', 'barrel', 'scales', 'tufts', 'flood'],
  paint: (c, what) =>
    what === 'mountain'
      ? { '#7f7c78': '#66748c', '#6d6b69': '#566379', '#918c84': '#76839a', '#625f60': '#4c586d' }[c]
      : what === 'rocks'
        ? '#76839a'
        : what === 'trees'
          ? { '#35573a': '#27503f', '#3f6640': '#2d5a45', '#476f44': '#33644c', '#55804b': '#3b6d53' }[c]
          : what === 'tents'
            ? { '#b08d57': '#9c4040', '#a07a4b': '#d8c7a4', '#8e7a55': '#3f6a5a', '#b59763': '#b98a3c' }[c]
            : what === 'house' && c === '#7d3a26'
              ? '#6a2f2c'
              : what === 'dirt' || what === 'stone'
                ? undefined
                : PAINT[c],
  ground(x, y, k, { path, pit, step, h }) {
    const c = new T.Color(['#e2e9f3', '#d9e3f0', '#ebf0f7'][(h * 3) | 0]);
    if (pit > 0.02)
      return step > 0.13
        ? c.set(['#b7c5dc', '#c8d3e5', '#a9b8d2'][(h * 3) | 0])
        : c.set(['#cfc9c6', '#c2bcbd', '#d8d1c9'][(h * 3) | 0]);
    if (path < 0.42) return c.set(h > 0.5 ? '#bfc6d3' : '#b2bac9');
    return c;
  },
  dress: (c, pose, t, ctx) => dress(on.get(ctx).M, c, pose, t, ctx),
  land(ctx) {
    ctx.I0 = new T.Matrix4();
    const M = makePools(ctx);
    on.set(ctx, { M, W: land(ctx, M) });
  },
  frame(ctx, t, night) {
    const s = on.get(ctx);
    frame(ctx, s.M, s.W, t, night);
    const r = barOf(t);
    if (s.r !== undefined && r === s.r + 1) ctx.say('bar', ctx.spots.pit);
    s.r = r;
  },
};
