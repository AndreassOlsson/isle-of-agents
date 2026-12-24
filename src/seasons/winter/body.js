// The crew at Christmas: the same miners at the same rocks, in Santa hats. What is finished is wrapped, so the ones in line
// to show something carry a present.
import { V, mix, span, block } from '../../island/worker.js';
import { C, hash, clockOf, gift, PAPER } from './kinds.js';
const { sin, cos, min, PI } = Math;
const mug = (R, P, p, tilt = 0) => {
  const at = (y, z = 0, x = 0) => p.clone().add(V(x, y * cos(tilt) + z * sin(tilt), z * cos(tilt) - y * sin(tilt))),
    r = [-tilt, 0, 0];
  block(R, P.limb, p, [0.16, 0.17, 0.16], r, C.cream);
  block(R, P.limb, at(0.015), [0.166, 0.05, 0.166], r, C.cran);
  block(R, P.limb, at(0.086), [0.13, 0.012, 0.13], r, '#4a2a1c');
  block(R, P.box, at(0.1, 0.02, 0.02), [0.05, 0.04, 0.05], [-tilt, 0.5, 0], '#fff8ee');
  block(R, P.box, at(0.1, -0.03, -0.025), [0.045, 0.035, 0.045], [-tilt, 1.1, 0], '#fbeee2');
  block(R, P.box, at(0, 0, 0.1), [0.05, 0.1, 0.03], r, C.cream);
};

/** Called for each of them, every frame. Everybody gets the same hat, so this season does not tell agents from people. */
export function dress(M, c, pose, t, ctx) {
  const id = c.n,
    r = (k) => hash(id, k);
  return {
    ...(pose === 'work' && { t: clockOf(t, id) }),
    act(m, out) {
      if (pose === 'sleep') out.flop = 0.2;
    },
    hood({ HR, P, h, out }) {
      const f = out.flop || 0,
        d = mix(0.62 + 0.1 * sin(t * 1.3 + id), 0.06, f),
        az = (r(43) - 0.5) * 2.4 + 0.3 * f * sin(t * 21 + id);
      block(HR, P.box, h(0, 0.125, -0.005), [0.275, 0.085, 0.275], [0, 0, 0], C.cream);
      let p = h(0, 0.15, -0.01),
        a = 0.12;
      for (const [w, l] of [
        [0.285, 0.14],
        [0.222, 0.13],
        [0.165, 0.12],
        [0.115, 0.11],
      ]) {
        const q = p.clone().add(V(sin(az) * sin(a) * l, cos(a) * l, -cos(az) * sin(a) * l));
        span(HR, P.limb, q, p, w, w, C.cran, V(0, 0, 1), 0.035);
        p = q;
        a = min(2.7, a + d);
      }
      block(HR, M.bob, p, [0.12, 0.12, 0.12], [0, 0, 0], C.cream);
      // breath, in the cold
      const q = (t * (pose === 'work' ? 0.55 : 0.27) + r(44)) % 1;
      if (q < 0.5 && pose !== 'sleep') {
        const e = q * 2,
          z = 0.13 * sin(e * PI) * (0.5 + e),
          w = h(0, -0.03 + 0.12 * e, 0.2 + 0.34 * e).applyMatrix4(HR);
        if (z > 0.02) block(ctx.I0, ctx.fx.puff, w, [z, z, z], [e, id, 0], '#cfd8e6');
      }
      return true;
    },
    hold({ R, P, m, out }) {
      if (out.load) {
        const [a, b] = PAPER[(r(45) * 6) | 0];
        gift(R, M.box, block, V(m.hx, 0.87, 0.05), [0.62, 0.42, 0.48], a, b, 0.1, m.side);
      }
      if (out.mug) mug(R, P, out.mug);
      if (out.beer) mug(R, P, out.beer, out.tilt);
      return !!(out.load || out.mug || out.beer); // the hammer is the miner's own
    },
  };
}
