// The crew, dead. A zombie is the miner's own bones in what is left of his clothes, and comes apart; a ghost is a bed
// sheet with nothing in it, and weighs that. Where they stand and what it says is the same as ever.
import * as T from 'three';
import { V, c01, sp, es, mix, span, block, reach } from '../../island/worker.js';
import { rand, pick, blend, local, knife, lolly, bucket, pumpkin, lid, shed, sweet } from './things.js';
const { PI, sin, cos, abs, max, min, floor, pow } = Math,
  UP = V(0, 1, 0);
export const CYCLE = 6.4,
  isGhost = (n) => rand(n, 150) > 0.6; // seconds for one pumpkin; two in five are ghosts
const clock = (n, t) => {
    const x = t / CYCLE + rand(n, 31);
    return { u: x - floor(x), turn: floor(x) };
  },
  arc = (a, b, h, q) =>
    a
      .clone()
      .lerp(b, q)
      .add(V(0, h * 4 * q * (1 - q), 0));
export const AT = V(0, 0, 0.86); // where the pumpkin stands, seen from the one who works at it
const nothing = { put() {} },
  NONE = { box: nothing, torso: nothing, limb: nothing, ball: nothing, helm: nothing };
const SKIN = ['#a3bd80', '#8fb596', '#b9bf8a', '#83ab8c', '#adc0a4'],
  CLOTH = ['#5f7688', '#74805c', '#8a6b50', '#6e6880', '#5a7676'],
  SHIRT = ['#d0c4a8', '#a9553f', '#a9ac94', '#c29b58'],
  HAIR = ['#3a2f28', '#6b4a33', '#232323', '#8c8378'],
  BONE = '#e4dcc2',
  DARK = '#1b1e1a';

/** Halloween's worker, in place of the miner. The miner still says how he would stand; what is drawn is ours. */
export function body(P, o, miner) {
  let m;
  const out = miner(NONE, {
    ...o,
    hat: 'none',
    act: (x) => {
      m = x;
    },
    coat: null,
    hood: null,
    hold: null,
  });
  if (out.lamp) out.lamp = null;
  return (isGhost(o.id) ? ghost : zombie)(P, o, m, out);
}

// ---- the zombie ------------------------------------------------------------------------------------------------------
// One pumpkin: up with the knife, in with it, saw; stuck, both feet on the pumpkin; out it comes, and so does an arm, or
// the head. Then he has to find it and put it back.
//  u     hy    hz    lean  grip y z    blade   right foot   left foot   look  mouth
const CUT = [
  [0.0, 0.42, 0.0, 0.22, 0.6, 0.36, -0.35, 0.05, 0.12, 0.05, -0.14, -0.1, 0.1],
  [0.07, 0.4, 0.02, 0.42, 0.62, 0.3, 0.1, 0.05, 0.14, 0.05, -0.18, -0.1, 0.3],
  [0.125, 0.47, -0.06, -0.34, 1.22, -0.02, 2.15, 0.05, 0.16, 0.05, -0.22, 0.3, 0.7],
  [0.145, 0.48, -0.07, -0.38, 1.24, -0.06, 2.25, 0.05, 0.16, 0.05, -0.22, 0.34, 0.9],
  [0.17, 0.37, 0.2, 0.72, 0.93, 0.8, -1.57, 0.05, 0.22, 0.05, -0.26, -0.2, 1],
  [0.2, 0.37, 0.2, 0.7, 0.92, 0.8, -1.57, 0.05, 0.22, 0.05, -0.26, -0.2, 0.4],
  [0.42, 0.4, 0.2, 0.55, 1.0, 0.8, -1.57, 0.05, 0.22, 0.05, -0.26, -0.2, 0.5],
  [0.46, 0.52, 0.22, 0.02, 1.02, 0.78, -1.57, 0.3, 0.46, 0.34, 0.48, 0.1, 0.3],
  [0.555, 0.56, 0.2, -0.2, 1.05, 0.77, -1.52, 0.32, 0.46, 0.36, 0.48, 0.3, 1],
  [0.61, 0.98, -0.22, -1.0, 1.2, 0.5, -1.5, 0.95, 0.32, 1.1, 0.2, 0.1, 1],
  [0.665, 0.17, -0.52, -1.42, 1, 0.5, -1.5, 0.62, -0.08, 0.74, -0.14, 0.2, 1],
  [0.7, 0.2, -0.5, -1.3, 1, 0.5, -1.5, 0.4, 0.02, 0.5, -0.02, 0.2, 0.3],
  [0.76, 0.16, -0.46, 0.06, 1, 0.5, -1.5, 0.05, 0.06, 0.05, 0.02, -0.1, 0.2],
  [0.9, 0.17, -0.44, 0.16, 1, 0.5, -1.5, 0.05, 0.04, 0.05, 0.0, -0.1, 0.2],
  [0.955, 0.4, -0.1, 0.5, 0.8, 0.42, -1.45, 0.05, 0.1, 0.05, -0.2, -0.1, 0.4],
  [1, 0.42, 0, 0.22, 0.6, 0.36, -0.35, 0.05, 0.12, 0.05, -0.14, -0.1, 0.1],
];
const SPED = { 3: (x) => pow(x, 1.6), 8: (x) => 1 - pow(1 - x, 2), 9: (x) => pow(x, 1.8) };
export const zombieWork = (n, t) => {
  const { u, turn } = clock(n, t);
  return {
    u,
    turn,
    seed: n * 1.7 + turn * 3.13,
    gone: rand(n + 5, turn) > 0.42 ? 'arm' : 'head',
    scale: 0.94 + 0.24 * rand(n, 12) + 0.08 * rand(turn, n),
  };
};

function zombie(P, o, m, out) {
  const { root, pose, t, id } = o,
    K = o.ctx.kit,
    r = (k) => rand(id, k),
    girth = 0.84 + 0.24 * r(1),
    L = {
      skin: pick(SKIN, r(2)),
      cloth: pick(CLOTH, r(3)),
      shirt: pick(SHIRT, r(4)),
      hair: pick(HAIR, r(5)),
      boot: '#2d2723',
      girth,
      id,
      hat: o.hat,
    };
  let R = root,
    loose = null,
    headAt = null,
    twist = 0,
    blade = null;
  const lop = r(6) > 0.5 ? 1 : -1;
  m.hand = m.hand.map((h) => h.clone());
  m.feet = m.feet.map((h) => h.clone());
  m.tilt = lop * (0.1 + 0.12 * r(7));
  m.breath *= 0.5;
  m.lean += 0.08;
  if (pose === 'work') {
    const w = zombieWork(id, t),
      u = w.u;
    out.u = u;
    out.job = w;
    let n = 0;
    while (n < CUT.length - 2 && u >= CUT[n + 1][0]) n++;
    const A = CUT[n],
      B = CUT[n + 1],
      q = (SPED[n] || es)(sp(u, A[0], B[0])),
      k = (i) => mix(A[i], B[i], q);
    const saw = sp(u, 0.19, 0.21) * (1 - sp(u, 0.4, 0.43)),
      s = sin(((u - 0.2) / 0.055) * PI) * saw,
      pull = sp(u, 0.45, 0.47) * (1 - sp(u, 0.55, 0.558)),
      shake = pull * sin(t * 47) * 0.014 * (1 + sp(u, 0.47, 0.55)),
      fly = sp(u, 0.556, 0.6) * (1 - sp(u, 0.64, 0.67));
    m.hy = k(1) + 0.055 * s;
    m.hz = k(2);
    m.hx = shake;
    m.lean = k(3) - 0.16 * s;
    m.twist = 0.1 * s;
    m.side = shake * 3;
    m.look = [0, k(11)];
    m.mouth = k(12);
    m.flip = fly * 1.2;
    m.tired = 0.3;
    m.eyes = 1 + 0.5 * fly;
    m.feet = [
      V(0.13 + 0.05 * fly, k(7) + fly * 0.08 * sin(t * 25), k(8)),
      V(-0.13 - 0.05 * fly, k(9) - fly * 0.08 * sin(t * 25), k(10)),
    ];
    m.arms = [V(1, -0.1, -0.5), V(-1, -0.1, -0.5)];
    const ang = k(6),
      dir = V(0, sin(ang), cos(ang)),
      g = V(shake, k(4) + 0.13 * s, k(5)),
      stuck = V(0.1, 0.82, 0.4);
    if (u < 0.556 || u > 0.955) blade = [g.clone().addScaledVector(dir, -0.14), dir];
    else {
      const a = sp(u, 0.556, 0.665),
        quiver = 0.16 * sin(t * 38) * (1 - sp(u, 0.665, 0.74)),
        spin = mix(-1.52, -1.52 - 2 * PI, a) + (a === 1 ? quiver : 0),
        d = V(0, sin(spin), cos(spin)),
        e = arc(V(0, 1.1, 0.74), stuck, 0.95, a),
        lift = es(sp(u, 0.925, 0.955));
      blade = [e.lerp(V(0, 0.94, 0.42), lift), d];
    } // thrown up, and comes down standing in the ground
    const [e, d] = blade;
    m.hand = [e.clone().addScaledVector(d, 0.07), e.clone().addScaledVector(d, 0.2)];
    const flail = (i) => V((i ? -1 : 1) * (0.42 + 0.1 * sin(t * 21)), m.hy + 0.42 + 0.16 * cos(t * 19 + i * 2), m.hz + 0.1),
      sat = sp(u, 0.67, 0.76),
      up = es(sp(u, 0.92, 0.955)),
      rest = (i) => V((i ? -1 : 1) * 0.36, mix(0.1, 0.16, sat), m.hz + 0.12);
    if (u > 0.556 && u < 0.955) {
      const h = [0, 1].map((i) => flail(i).lerp(rest(i), sp(u, 0.63, 0.69)));
      m.hand = h.map((x, i) => x.lerp(e.clone().addScaledVector(d, i ? 0.2 : 0.07), up));
    }
    if (w.gone === 'arm' && u > 0.556 && u < 0.9) {
      // off it goes; it lands, and means to go on without him
      const a = sp(u, 0.556, 0.675),
        lies = V(0.52, 0.07, -0.02),
        inch = sp(u, 0.69, 0.8),
        hump = abs(sin(inch * PI * 3)) * (inch < 1 ? 1 : 0),
        p = arc(V(0.24, 0.95, 0.1), lies, 1.15, a).add(V(0.16 * inch, 0, 0.24 * inch)),
        got = es(sp(u, 0.775, 0.815)),
        screw = es(sp(u, 0.825, 0.855)),
        sh = V(0.24 * girth, m.hy + 0.34, m.hz + 0.06);
      p.lerp(V(0.1, 0.52, m.hz + 0.34), es(sp(u, 0.815, 0.84))).lerp(sh, screw);
      const turnBy = sp(u, 0.845, 0.895);
      loose = {
        m: local(null, p, [mix(mix(9.4, 1.57, a), 0, screw), mix(-0.5, 0, screw) + turnBy * PI * 3, 0]),
        bend: 0.5 * hump + 0.1,
        i: 0,
      };
      if (got) m.hand[1] = V(-0.36, 0.16, m.hz + 0.12).lerp(p.clone().add(V(0, -0.02, 0.05)), got);
      m.twist = -0.55 * got * (1 - screw);
      m.lean += 0.34 * got * (1 - screw);
      m.look = [mix(0.75, 0.35, screw) * sp(u, 0.69, 0.73), -0.15];
      m.tilt *= 1 + 0.5 * sin(turnBy * PI * 6);
    } else if (w.gone === 'head' && u > 0.556 && u < 0.9) {
      // the body sits up, holds out its hands, and gets it back; the wrong way round
      const a = sp(u, 0.556, 0.785),
        lap = V(0, 0.52, m.hz + 0.34),
        on = es(sp(u, 0.81, 0.85)),
        neck = V(0, m.hy + 0.5, m.hz + 0.1),
        p = arc(V(0, 1.1, 0.1), lap, 1.55, a).lerp(neck, on);
      headAt = local(null, p, [mix(-13.2, 0, a) - 0.3 * (1 - on) * sp(u, 0.785, 0.79), mix(0, PI, sp(u, 0.79, 0.81)), 0]);
      if (on === 1) {
        headAt = null;
        twist = PI * (1 - es(sp(u, 0.86, 0.895)));
      }
      const c = es(sp(u, 0.715, 0.775)),
        feel = sin(t * 9) * 0.05 * (1 - sp(u, 0.75, 0.77));
      m.hand = m.hand.map((x, i) =>
        x.lerp((a < 1 ? lap : p).clone().add(V((i ? -1 : 1) * (0.15 + feel), -0.03, 0.0)), c * (1 - es(sp(u, 0.895, 0.915)))),
      );
      m.eyes = 1.4;
      if (on === 1 && u < 0.9) m.twist = 0;
    }
  } else if (pose === 'walk' || pose === 'stumble') {
    const k = o.step * 6,
      a = sin(k);
    m.lean = 0.26;
    m.side = 0.13 * a;
    m.hy = 0.41 + 0.03 * abs(cos(k));
    m.feet = [V(0.12, 0.05 + 0.1 * max(0, cos(k)), 0.24 * a), V(-0.13, 0.05, -0.16 * a - 0.1)];
    m.hand = [V(0.17, 0.8 + 0.05 * sin(k + 1), 0.56), V(-0.17, 0.72 + 0.06 * sin(k), 0.52)];
    m.arms = [V(1, -0.6, 0), V(-1, -0.6, 0)];
    m.mouth = 0.6;
    m.look = [0, 0.1];
  } else if (pose === 'quiet') {
    m.hz = -0.02;
    m.hand[0] = V(0.34, 0.07, 0.3);
    loose = { i: 1, m: local(null, V(-0.56, 0.06, 0.4), [1.57, 0.7 + 0.05 * sin(t * 2), 0]), bend: 0.12 };
    m.look = [0.2, -0.45 + 0.06 * sin(t * 2.6 + id)];
    m.mouth = 0.9;
    blade = m.ham;
  } // done for: an arm lies there, and he lets it
  else if (pose === 'sleep') {
    R = root
      .clone()
      .multiply(new T.Matrix4().makeRotationY(PI))
      .multiply(new T.Matrix4().makeRotationX(-PI / 2).setPosition(0, 0.13, 0.1));
    const b = sin(t * 1.25 + id),
      w = (t * 0.085 + r(8)) % 1,
      reachUp = es(sp(w, 0.7, 0.74)) * (1 - es(sp(w, 0.86, 0.93)));
    m.hy = 0;
    m.hz = 0;
    m.lean = 0;
    m.side = 0;
    m.twist = 0;
    m.breath = 0.03 * b;
    m.feet = [V(0.13, -0.42, 0.03), V(-0.13, -0.42, 0.03)];
    m.hand = [
      V(0.12, 0.3, 0.24 + 0.02 * b).lerp(V(0.3 + 0.05 * sin(t * 6), 0.46, 0.68), reachUp),
      V(-0.12, 0.27, 0.24 + 0.02 * b),
    ];
    m.arms = [V(1, -0.2, 0.3), V(-1, -0.2, 0.3)];
    m.look = [0.12, 0.06];
    m.eyes = 0.05;
    m.mouth = 0.35 + 0.3 * b;
    m.lying = 1;
  } else if (pose === 'ask') {
    m.hand[0] = V(0.36, 1.04 + 0.02 * sin(t * 2), 0.24);
    const rattle = (t * 0.25 + r(8)) % 1 > 0.6 ? 1 : 0;
    m.hand[1] = V(-0.24 + 0.02 * rattle * sin(t * 22), 0.6 + 0.05 * rattle * abs(sin(t * 11)), 0.42);
    m.arms = [V(1, -0.6, 0), V(-1, -0.4, -0.2)];
    m.lean = 0.1;
    m.look = [0, 0.12];
    m.mouth = 0.35 + 0.5 * rattle;
    m.feet[1] = V(-0.13, 0.05, -0.03);
  } else if (pose === 'drag' || pose === 'stand') blade = m.ham;
  if (pose === 'wait' && r(9) <= 0.55) m.mouth = 0.3 + 0.3 * max(0, sin(t * 0.6 + id));
  if (pose === 'knock') m.hand[1] = V(-0.2, 0.74, 0.48);

  const hd = draw(P, R, m, L, loose, headAt, twist, out, t);
  if (blade) knife(K, P, R, blade[0], blade[1], blade[2] || V(0, -blade[1].z, blade[1].y), 1);
  carried(P, K, R, m, out, o);
  return out;
}
// what somebody has in the hands, by where they stand; the same for both
function carried(P, K, R, m, out, o) {
  const { pose, t, id } = o,
    view = o.ctx.view;
  if (pose === 'carry') {
    const sink = o.sink || 0,
      c = o.load || V(m.hx || 0, 1.14 + 0.01 * sin(t * 9), 0.06),
      yaw = Math.atan2(R.elements[8], R.elements[10]),
      g = PI / 4 + (rand(id, 14) - 0.5) * 0.7 - yaw,
      s = 0.6 + 0.12 * rand(id, 15),
      w = local(R, c, [m.side || 0, g, (m.side || 0) * 2], [s, s, s]),
      lit = 0.9 + 0.1 * sin(t * 11 + id * 3) * sin(t * 4.3);
    pumpkin(K, w, id * 3.7, { face: 1, lit, bare: 0 });
    shed(K, view, V().setFromMatrixPosition(w), g + yaw, 0.8, lit * (1 - sink * 0.5), 0 + V().setFromMatrixPosition(R).y);
  }
  if (pose === 'drink') lolly(K, R, m.hand[0].clone().add(V(0, 0.06, 0.03)), out.tilt ? out.tilt * -0.9 : 0, id);
  if (pose === 'ask') {
    bucket(K, P, R, m.hand[1], 0.12 * sin(t * 3 + id), id);
    const p = m.hand[0].clone().add(V(0.03, -0.26, 0.04)),
      w = local(R, p, [0, 0.12 * sin(t * 1.7), 0.08 * sin(t * 2.3)], [0.38, 0.36, 0.38]);
    pumpkin(K, w, id > 90 ? 4 : 9, { face: 1, lit: 1, col: '#ffb066' });
    block(R, P.box, m.hand[0].clone().add(V(0.03, -0.07, 0.04)), [0.015, 0.12, 0.015], [0, 0, 0], '#6d7472');
    out.lamp = V().setFromMatrixPosition(w);
  }
}
// an arm, or a head, wherever it happens to be
function arm(P, R, a, e, h, s, L, bare) {
  const up = V(0, 0, 1);
  block(R, P.ball, a, [0.18, 0.18, 0.18], [0, 0, 0], bare ? L.skin : L.shirt);
  span(R, P.limb, e, a, 0.115, 0.115, bare ? L.skin : L.shirt, up, 0.03);
  span(R, P.limb, e, h, 0.12, 0.12, L.skin, up, 0.03);
  block(R, P.box, h, [0.12, 0.12, 0.125], [0.3, 0.2 * s, 0], L.skin);
  const d = V().subVectors(h, e).normalize();
  for (const f of [-0.036, 0, 0.036])
    block(
      R,
      P.box,
      h
        .clone()
        .addScaledVector(d, 0.075)
        .add(V(f, 0, 0)),
      [0.026, 0.07, 0.035],
      [0.3, 0, 0],
      L.skin,
    );
}
function draw(P, R, m, L, loose, headAt, twistHead, out, t) {
  const { girth, skin, cloth, shirt, id } = L,
    r = (k) => rand(id, k),
    hip = V(m.hx, m.hy, m.hz),
    ax = V(sin(m.side), cos(m.side) * cos(m.lean), sin(m.lean) * cos(m.side)).normalize(),
    chest = hip.clone().addScaledVector(ax, 0.4),
    rt = V(cos(m.twist), 0, -sin(m.twist));
  rt.addScaledVector(ax, -rt.dot(ax)).normalize();
  const fw = V().crossVectors(rt, ax).normalize(),
    a = (u, s, f) => hip.clone().addScaledVector(ax, u).addScaledVector(rt, s).addScaledVector(fw, f);
  span(R, P.torso, a(-0.05, 0, 0), chest, 0.46 * girth, 0.31 * girth + m.breath * 2, cloth, fw);
  span(R, P.torso, a(0.2, 0, 0), a(0.43, 0, -0.01), 0.52 * girth, 0.33 * girth + m.breath * 2, shirt, fw);
  span(R, P.box, a(-0.035, 0, 0), a(0.02, 0, 0), 0.42 * girth, 0.29 * girth, '#2a241d', fw);
  const s1 = r(21) > 0.5 ? 1 : -1;
  span(R, P.box, a(0.15, s1 * 0.1, 0.155 * girth), a(0.41, s1 * 0.115, 0.135 * girth), 0.055, 0.05, cloth, fw); // one brace left
  span(R, P.box, a(0.21, -s1 * 0.1, 0.14 * girth), a(0.37, -s1 * 0.1, 0.125 * girth), 0.15, 0.055, DARK, fw);
  for (const u of [0.24, 0.29, 0.34])
    span(R, P.box, a(u - 0.01, -s1 * 0.1, 0.15 * girth), a(u + 0.012, -s1 * 0.1, 0.15 * girth), 0.145, 0.055, BONE, fw); // and a look inside
  m.feet.forEach((f, i) => {
    const s = i ? -1 : 1,
      bare = r(22) > 0.5 === !!i,
      h = a(-0.02, s * 0.105 * girth, 0),
      an = m.lying ? f.clone() : f.clone().add(V(0, 0.05, 0)),
      [k, e] = reach(h, an, 0.22, 0.22, m.kneeHint);
    span(R, P.limb, k, h, 0.17 * girth, 0.175 * girth, cloth, fw, 0.05);
    if (bare) {
      span(R, P.limb, e, k, 0.1, 0.1, skin, fw, 0.05);
      span(R, P.limb, k.clone().lerp(e, 0.42), k, 0.165, 0.165, cloth, fw, 0.04);
    } else span(R, P.limb, e, k, 0.15, 0.155, cloth, fw, 0.05);
    if (m.lying) block(R, P.box, e.clone().add(V(0, -0.02, 0.06)), [0.13, 0.1, 0.22], [0, 0, s * 0.2], bare ? skin : L.boot);
    else
      block(
        R,
        P.box,
        e.clone().add(V(0, -0.045 * cos(m.flip) - 0.045 * sin(m.flip), -0.045 * sin(m.flip) + 0.045 * cos(m.flip))),
        bare ? [0.115, 0.075, 0.21] : [0.135, 0.11, 0.235],
        [m.flip, s * 0.22, 0],
        bare ? skin : L.boot,
      );
  });
  m.hand.forEach((h, i) => {
    const s = i ? -1 : 1,
      bare = r(23) > 0.5 === !!i,
      at = a(0.4 - 0.055, s * 0.25 * girth, 0);
    if (loose?.i === i) {
      block(R, P.ball, at, [0.17, 0.17, 0.17], [0, 0, 0], bare ? skin : shirt);
      block(R, P.box, at.clone().addScaledVector(rt, s * 0.085), [0.07, 0.05, 0.05], [0, -m.twist, 0], BONE);
      const Q = R.clone().multiply(loose.m),
        b = loose.bend;
      arm(P, Q, V(0, 0, 0), V(0, -0.24, b * 0.3), V(0, -0.47, 0), s, L, bare);
      block(Q, P.box, V(0, 0.1, 0), [0.05, 0.08, 0.05], [0, 0, 0], BONE);
      return;
    }
    const [k, e] = reach(at, h, 0.25, 0.25, m.arms[i]);
    arm(P, R, at, k, e, s, L, bare);
  });
  // the head hangs forward, and a little to one side
  let HR;
  if (headAt) {
    HR = R.clone().multiply(headAt);
    block(R, P.box, a(0.45, 0, 0.02), [0.07, 0.09, 0.07], [m.lean, 0, 0], BONE);
  } else {
    const nod = m.lean * -0.75 + m.look[1] - m.tired * 0.12 - 0.06,
      H = new T.Matrix4().makeRotationFromEuler(
        new T.Euler(-nod + (m.lying ? 0 : m.lean * 0.15), m.twist * 0.5 + m.look[0] + twistHead, m.side * 0.5 + m.tilt, 'YXZ'),
      ),
      hd = a(0.545, 0, 0.065);
    H.setPosition(hd.x, hd.y, hd.z);
    HR = R.clone().multiply(H);
    span(R, P.limb, a(0.38, 0, 0), hd, 0.12, 0.12, skin, fw);
  }
  face(P, HR, m, L, out, t);
  return HR;
}
function face(P, HR, m, L, out, t) {
  const { skin, hair, id } = L,
    r = (k) => rand(id, k),
    b = (x, y, z, s, rot, c) => block(HR, P.box, V(x, y, z), s, rot || [0, 0, 0], c),
    s1 = r(30) > 0.5 ? 1 : -1,
    drop = 0.012 + 0.055 * m.mouth,
    low = blend(skin, '#4c5a48', 0.28);
  b(0, 0.045, -0.005, [0.225, 0.215, 0.225], 0, skin);
  b(0, 0.022, 0.118, [0.19, 0.035, 0.02], 0, low);
  b(0, -0.105 - drop, 0.035, [0.18, 0.065, 0.18], [0.1 + m.mouth * 0.28, 0, s1 * 0.1], low);
  b(0, -0.065 - drop * 0.4, 0.02, [0.165, 0.05 + drop, 0.17], 0, '#2a1a18'); // jaw, and what is behind it
  for (const x of r(31) > 0.5 ? [-0.05, 0.035] : [-0.02, 0.06]) b(x, -0.07, 0.108, [0.028, 0.032, 0.015], 0, BONE);
  b(s1 * 0.02, -0.072 - drop, 0.118, [0.026, 0.03, 0.015], 0, BONE);
  b(0, 0.012, 0.118, [0.05, 0.035, 0.02], 0, DARK); // no nose to speak of
  for (const s of [1, -1]) {
    const big = s === s1,
      z = big ? 0.072 : 0.05;
    b(s * 0.056, 0.065, 0.108, [0.082, 0.078, 0.015], 0, '#394436');
    if (m.eyes > 0.3) {
      b(s * 0.056, 0.064, 0.116, [z, z * min(1.25, m.eyes), 0.02], 0, '#ebe6b4');
      b(s * 0.056 + 0.012 * sin(t * 0.7 + id + s), 0.062, 0.128, [0.022, 0.024, 0.012], 0, DARK);
    } else b(s * 0.056, 0.058, 0.116, [0.07, 0.012, 0.016], 0, DARK);
    b(s * 0.056, 0.112 + (big ? 0.012 : 0), 0.112, [0.085, 0.026, 0.03], [0, 0, s * (0.22 - 0.3 * m.mouth)], hair);
    b(s * 0.118, 0.035, 0, [0.028, 0.06, 0.05], 0, skin);
  }
  for (const [i, y] of [
    [0, 0.12],
    [1, 0.145],
  ])
    b(-s1 * (0.03 + i * 0.035), y - 0.01, 0.11, [0.012, 0.035, 0.012], [0, 0, 0.3], '#2c3328'); // a seam somebody sewed
  if (m.lying) {
    const c = pick(['#b8483f', '#4c7c86', '#b08a3a'], r(70));
    b(0, 0.16, 0, [0.25, 0.07, 0.25], 0, '#eee4d0');
    block(HR, P.box, V(0, 0.24, -0.02), [0.19, 0.12, 0.19], [0.1, 0, 0.1], c);
    block(HR, P.box, V(s1 * 0.07, 0.32, 0.02), [0.11, 0.11, 0.11], [0.2, 0, 0.6], c);
    block(HR, P.ball, V(s1 * 0.15, 0.33, 0.06), [0.09, 0.09, 0.09], [0, 0, 0], '#eee4d0');
  } else if (L.hat === 'hard') {
    block(HR, P.helm, V(0, 0.125, -0.01), [0.285, 0.25, 0.295], [0, 0, m.tilt * 0.5], '#b98a2f');
    b(0, 0.13, 0.045, [0.27, 0.02, 0.31], [0, 0, m.tilt * 0.5], '#a57a2a');
    b(0, 0.19, 0.128, [0.07, 0.06, 0.04], 0, '#4a4038');
    out.head = V(0, 0.19, 0.155).applyMatrix4(HR);
  } else {
    const n = 3 + floor(r(33) * 3);
    for (let i = 0; i < n; i++)
      b(
        (r(34 + i) - 0.5) * 0.19,
        0.165 + 0.02 * r(40 + i),
        (r(44 + i) - 0.6) * 0.18,
        [0.05, 0.07 + 0.05 * r(48 + i), 0.05],
        [(r(52 + i) - 0.5) * 1.2, i, (r(56 + i) - 0.5) * 1.2],
        hair,
      );
    if (r(60) > 0.72) {
      b(s1 * 0.06, 0.2, 0.0, [0.022, 0.16, 0.2], [0, 0, -s1 * 0.35], '#aab4b3');
      b(s1 * 0.13, 0.3, -0.13, [0.035, 0.045, 0.17], [0.5, 0, -s1 * 0.35], '#4f3422');
    }
  } // somebody missed the pumpkin
}

// ---- the ghost -------------------------------------------------------------------------------------------------------
const LINEN = ['#e6ece6', '#dbe6e6', '#ece6d6', '#dfe2ea'],
  HEM = ['#8fb2b4', '#c98f86', '#a8b48c', '#c9b27c'],
  N = 12,
  RAD = [0.0, 0.125, 0.2, 0.215, 0.25, 0.285, 0.325, 0.375],
  DOWN = [0, 0.055, 0.17, 0.32, 0.5, 0.69, 0.87, 1.02],
  SIDE = Array.from({ length: N }, (_, k) => [cos((k / N) * 2 * PI), sin((k / N) * 2 * PI)]);
/** every sheet on the island in one mesh, written anew each frame: that is what lets them hang, lean and slip through things */
export class Linen {
  constructor(n) {
    const v = n * (N * 14 + N + 60) * 3;
    this.p = new Float32Array(v * 3);
    this.c = new Float32Array(v * 3);
    this.i = 0;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('color', new T.BufferAttribute(this.c, 3).setUsage(T.DynamicDrawUsage));
    this.m = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        flatShading: true,
        vertexColors: true,
        roughness: 0.95,
        transparent: true,
        opacity: 0.87,
        side: T.DoubleSide,
        emissive: '#6f9a9a',
        emissiveIntensity: 0.3,
      }),
    );
    this.m.frustumCulled = false;
    this.m.renderOrder = 2;
    this.m.receiveShadow = true;
    this.k = new T.Color();
  }
  tri(a, b, c, col, l) {
    if (this.i + 3 > this.p.length / 3) return;
    this.k.set(col).multiplyScalar(l);
    for (const v of [a, b, c]) {
      const j = this.i++ * 3;
      this.p[j] = v.x;
      this.p[j + 1] = v.y;
      this.p[j + 2] = v.z;
      this.c[j] = this.k.r;
      this.c[j + 1] = this.k.g;
      this.c[j + 2] = this.k.b;
    }
  }
  end() {
    const g = this.m.geometry;
    g.setDrawRange(0, this.i);
    for (const a of [g.attributes.position, g.attributes.color]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.i * 3);
      a.needsUpdate = true;
    }
    this.i = 0;
  }
}
function drape(linen, root, line, rad, id, t, limp = 0) {
  // a sheet over a line of points, from the crown down
  const col = pick(LINEN, rand(id, 40)),
    hem = rand(id, 41) > 0.45 ? pick(HEM, rand(id, 42)) : col,
    X = V(1, 0, 0),
    rings = [];
  for (let j = 0; j < line.length; j++) {
    const d = V().subVectors(line[max(0, j - 1)], line[min(line.length - 1, j + 1)]);
    if (d.lengthSq() < 1e-7) d.set(0, 1, 0);
    d.normalize();
    const x = X.clone().addScaledVector(d, -X.dot(d)).normalize(),
      z = V().crossVectors(x, d).normalize(),
      f = max(0, j - 2) / 5,
      last = j === line.length - 1;
    rings.push(
      SIDE.map(([c, s], k) => {
        const q = rad[j] * (1 + f * (0.13 * (k % 2 ? 1 : -1) + 0.06 * sin(k * 2.1 + id * 5 + t * 1.8)));
        const v = line[j]
          .clone()
          .addScaledVector(x, c * q)
          .addScaledVector(z, s * q * 0.9);
        if (last) v.addScaledVector(d, (k % 2 ? -0.06 : 0.05) + 0.03 * sin(t * 3 + k * 1.7 + id));
        return v.applyMatrix4(root);
      }),
    );
  }
  const top = line[0].clone().applyMatrix4(root);
  for (let k = 0; k < N; k++) {
    const n = (k + 1) % N;
    linen.tri(top, rings[1][n], rings[1][k], col, 1);
    for (let j = 1; j < rings.length - 1; j++) {
      const a = rings[j][k],
        b = rings[j][n],
        c = rings[j + 1][k],
        d = rings[j + 1][n],
        h = j === rings.length - 2 ? hem : col,
        l = 1.02 - 0.035 * j - 0.05 * rand(k, j);
      linen.tri(a, b, c, h, l);
      linen.tri(b, d, c, h, l - 0.03);
    }
  }
  return col;
}
const sleeve = (linen, root, a, b, col, id, t) => {
  const mid = a
      .clone()
      .lerp(b, 0.55)
      .add(V(0, 0.02, 0)),
    L = [
      a,
      mid,
      b,
      b
        .clone()
        .add(V(0, -0.09, 0.01))
        .addScaledVector(V().subVectors(b, a).normalize(), 0.03),
    ],
    rad = [0.085, 0.075, 0.07, 0.05],
    ring = L.map((p, j) => {
      const d = V()
          .subVectors(L[min(3, j + 1)], L[max(0, j - 1)])
          .normalize(),
        x = V()
          .crossVectors(d, abs(d.y) > 0.9 ? V(0, 0, 1) : UP)
          .normalize(),
        z = V().crossVectors(x, d);
      return Array.from({ length: 5 }, (_, k) =>
        p
          .clone()
          .addScaledVector(x, cos(k * 1.2566) * rad[j])
          .addScaledVector(z, sin(k * 1.2566) * rad[j])
          .applyMatrix4(root),
      );
    });
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 5; k++) {
      const n = (k + 1) % 5;
      linen.tri(ring[j][k], ring[j][n], ring[j + 1][k], col, 0.95);
      linen.tri(ring[j][n], ring[j + 1][n], ring[j + 1][k], col, 0.9);
    }
  const tip = b
    .clone()
    .add(V(0, -0.05, 0.03))
    .applyMatrix4(root);
  for (let k = 0; k < 5; k++) linen.tri(ring[3][k], ring[3][(k + 1) % 5], tip, col, 0.85);
};
// a point so far along a line of points
const walkOn = (L, d) => {
  for (let i = 1; i < L.length; i++) {
    const l = L[i].distanceTo(L[i - 1]);
    if (d <= l || i === L.length - 1) return L[i - 1].clone().lerp(L[i], d / l);
    d -= l;
  }
};
const IN = [
  V(0, 0.1, 0.02),
  V(0, 0.8, 0.02),
  V(0, 1.12, 0.04),
  V(0, 1.36, 0.16),
  V(0, 1.44, 0.4),
  V(0, 1.36, 0.66),
  V(0, 1.1, 0.82),
  V(0, 0.4, 0.86),
  V(0, 0.34, 0.86),
];
/** One pumpkin, a ghost's way: hands go through it, and again. Then head first into it, and it is lit; off it hops; and out */
export const ghostWork = (n, t) => {
  const { u, turn } = clock(n, t),
    inside = sp(u, 0.37, 0.41) * (1 - sp(u, 0.76, 0.79)),
    hop = u > 0.44 && u < 0.74 ? (u - 0.44) / 0.1 : 0,
    h = hop % 1;
  return {
    u,
    turn,
    seed: n * 2.3 + 11,
    inside,
    up: hop ? 0.34 * 4 * h * (1 - h) : 0,
    squash: hop
      ? 0.16 * (pow(1 - h, 8) + pow(h, 8))
      : u > 0.36 && u < 0.44
        ? 0.1 * sin(((u - 0.36) / 0.08) * PI * 4) * (1 - (u - 0.36) / 0.08)
        : 0,
    spin: hop ? 0.28 * sin(hop * PI) : 0,
    scale: 0.86 + 0.2 * rand(n, 12),
  };
};

function ghost(P, o, m, out) {
  const { root, pose, t, id } = o,
    K = o.ctx.kit,
    r = (k) => rand(id, k),
    linen = K.linen,
    big = 0.92 + 0.16 * r(1);
  let float = 0.1 + 0.05 * sin(t * 1.6 + id * 3),
    rad = RAD.map((x) => x * (0.94 + 0.16 * r(2))),
    line,
    hand = m.hand.map((h) => h.clone()),
    eyes = sin(t * 0.37 + id * 9) > 0.985 ? 0.1 : 1,
    mouth = 0.45,
    look = [m.look[0] * 0.8, m.look[1] * 0.5],
    arms = true,
    blade = null,
    bow = 0,
    sag = 0,
    seen = true,
    stretch = 1;
  const stand = (lean = 0.1, back = 0, h = 1.18) =>
    DOWN.map((d, j) => {
      const y = h * big * stretch - d * (h - 0.06) * big * stretch + float,
        up = 1 - d;
      return V(
        0.018 * j * sin(t * 1.9 - j * 0.55 + id) + (m.side || 0) * 0.3 * up,
        y,
        lean * 0.42 * up * up + back * d * d * -0.35 + 0.012 * j * cos(t * 1.4 - j * 0.5 + id),
      );
    });
  const seat = (lean = 0) =>
    [
      [1.16, 0.0],
      [1.105, 0.0],
      [0.99, 0.01],
      [0.84, 0.01],
      [0.62, -0.02],
      [0.47, 0.08],
      [0.42, 0.32],
      [0.2, 0.42],
    ].map(([y, z], j) =>
      V(
        0.012 * j * sin(t * 1.5 - j * 0.5 + id),
        y + 0.03 * sin(t * 1.6 + id),
        z + lean * 0.35 * max(0, y - 0.5) * 1.6 + (j > 6 ? 0.03 * sin(t * 2 + id) : 0),
      ),
    );
  if (pose === 'work') {
    const w = ghostWork(id, t),
      u = w.u;
    out.u = u;
    out.job = w;
    const bend = es(sp(u, 0.03, 0.09)) * (1 - es(sp(u, 0.2, 0.25))),
      lift =
        es(sp(u, 0.11, 0.145)) * 0.55 +
        es(sp(u, 0.155, 0.2)) * 0.45 -
        es(sp(u, 0.148, 0.156)) * 0.55 +
        es(sp(u, 0.1561, 0.2)) * 0.55,
      dive = es(sp(u, 0.265, 0.4)),
      rise = es(sp(u, 0.765, 0.845)),
      home = es(sp(u, 0.875, 0.97));
    const hug = V(0.3, mix(0.3, 1.02, c01(lift)), 0.78);
    hand = [hug, V(-hug.x, hug.y, hug.z)].map((h, i) => V(i ? -0.3 : 0.3, 0.62, 0.3).lerp(h, bend));
    const stare = sp(u, 0.205, 0.225) * (1 - sp(u, 0.255, 0.27));
    hand = hand.map((h, i) => h.lerp(V(i ? -0.12 : 0.12, 0.84, 0.4), stare));
    look = [0, -0.5 * bend - 0.5 * stare];
    mouth = 0.3 + 0.5 * bend;
    float += 0.1 * es(sp(u, 0.22, 0.27));
    line = stand(0.1 + 1.15 * bend, 0);
    out.effort = bend;
    if (dive > 0 && u < 0.41) {
      const L = 1.12,
        far = 2.42 * dive;
      line = DOWN.map((d, j) => {
        const s = L + far - d * L;
        const a = walkOn(IN, max(0, s));
        return a.lerp(line[j], 1 - sp(dive, 0, 0.12));
      });
      rad = rad.map((x, j) => x * (1 - 0.82 * sp(L + far - DOWN[j] * L, 2.35, 2.75)));
      arms = dive < 0.12;
      look = [0, 0];
      mouth = 0.8;
      seen = dive < 0.55;
    } else if (u >= 0.41 && u < 0.765) return out;
    if (u >= 0.765) {
      const top = mix(0.35, 1.95, rise) + 0.08 * sin(sp(u, 0.83, 0.9) * PI * 3) * (1 - home),
        col = DOWN.map((d, j) => V(0.03 * j * sin(t * 6 - j) * (1 - home), max(0.42, top - d * 1.12), 0.86)),
        full = rad;
      rad = full.map((x, j) => mix(x * (0.35 + 0.65 * sp(top - DOWN[j] * 1.12, 0.6, 1.0)), x, home));
      line = line.map((p, j) => col[j].lerp(p, home).add(V(0, 0.35 * sin(home * PI), 0)));
      hand = [1, -1].map((s) =>
        V(s * (0.42 + 0.05 * sin(t * 14)), line[2].y + 0.1 * sin(t * 12 + s), line[2].z + 0.05).lerp(V(s * 0.3, 0.62, 0.3), home),
      );
      arms = rise > 0.75;
      mouth = 1;
      look = [0, 0.2 * (1 - home)];
      seen = rise > 0.45;
      if (home > 0) look[1] = 0;
    }
  } else if (pose === 'wait' || pose === 'rest' || pose === 'drink') {
    line = seat(m.lean);
    mouth = max(0.35, m.mouth);
    eyes = pose === 'drink' ? max(0.12, m.eyes) : m.eyes < 0.5 ? 0.1 : eyes;
    if (pose === 'wait') hand = [V(0.17, 0.56, 0.34), V(-0.17, 0.56, 0.34)];
  } else if (pose === 'quiet') {
    const b = 0.5 + 0.5 * sin(t * 1.7 + id);
    line = [
      [0.46 + 0.05 * b, -0.1],
      [0.44 + 0.05 * b, -0.1],
      [0.385 + 0.04 * b, -0.08],
      [0.3 + 0.03 * b, -0.03],
      [0.22 + 0.02 * b, 0.05],
      [0.15, 0.13],
      [0.09, 0.19],
      [0.055, 0.22],
    ].map(([y, z]) => V(0.02, y, z));
    rad = [0, 0.13, 0.22, 0.26, 0.33, 0.42, 0.53, 0.62];
    hand = [V(0.44, 0.1, 0.38), V(-0.42, 0.09, 0.3)];
    eyes = 0.1;
    mouth = 0.2 + 0.25 * b;
    look = [0.18, -0.25];
  } // the air has gone out of it
  else if (pose === 'sleep') {
    const y = 0.52 + 0.1 * sin(t * 0.9 + id);
    line = DOWN.map((d, j) =>
      V(0.02 * j * sin(t * 1.1 - j * 0.5), y - 0.22 * d * d + 0.025 * sin(t * 1.3 - j * 0.8), -0.78 + d * 1.22).applyMatrix4(
        new T.Matrix4().makeRotationY(PI),
      ),
    );
    arms = false;
    eyes = 0.1;
    mouth = 0.3 + 0.2 * sin(t * 1.25 + id);
  } else if (pose === 'walk' || pose === 'drag' || pose === 'stumble') {
    line = stand(1.0, 1.1);
    hand = [V(0.24, 0.8, 0.5), V(-0.24, 0.76, 0.46)];
    if (pose === 'drag') {
      blade = m.ham;
      hand = [V(0.26, 0.62, 0.32), m.hand[1]];
    }
    mouth = 0.7;
  } else if (pose === 'stand') {
    const lift = 0.1 * sin(t * 1.2 + id),
      g = V(0.06, 0.6 + lift, 0.36),
      a = 1.15 + 0.5 * sin(t * 0.6 + id),
      d = V(sin(a) * 0.9, cos(a), 0.15).normalize();
    line = stand(0.25 + 0.1 * sin(t * 0.8));
    blade = [g.clone().addScaledVector(d, -0.12), d];
    hand = [
      g
        .clone()
        .addScaledVector(d, 0.1)
        .add(V(0, 0, -0.03)),
      g
        .clone()
        .addScaledVector(d, -0.02)
        .add(V(0, 0, -0.03)),
    ];
    eyes = m.eyes < 0.5 ? 0.3 : 1;
  } else if (pose === 'carry') {
    const s = (t * 0.17 + r(8)) % 1,
      sink = es(sp(s, 0.1, 0.72)) * (1 - es(sp(s, 0.76, 0.86)));
    stretch = 0.9 + 0.04 * sink;
    line = stand(0.12);
    const y = mix(1.36, 0.72, sink),
      oops = sp(s, 0.7, 0.74) * (1 - sp(s, 0.86, 0.9));
    o.sink = sink;
    o.load = V(0, y, mix(0.03, 0.12, sink));
    hand = [V(0.3, mix(y - 0.06, 0.6, 0.0), 0.14), V(-0.3, y - 0.06, 0.14)];
    look = [0, 0.35 - 0.9 * sink];
    mouth = 0.4 + 0.5 * oops;
  } // it keeps sinking through him
  else if (pose === 'knock') {
    const u = (t * 0.16 + r(3)) % 1,
      thr = es(sp(u, 0.55, 0.66)) * (1 - es(sp(u, 0.84, 0.93))),
      k = u < 0.4 ? abs(sin(u * 12 * PI)) : 0;
    line = stand(0.2 + 1.7 * thr);
    hand = [V(0.16, 0.8, 0.3 + 0.22 * k), V(-0.28, 0.5, 0.16)];
    mouth = 0.3 + 0.5 * thr;
    arms = thr < 0.3;
  } // knocks. Then remembers what he is
  else if (pose === 'ask') {
    line = stand(0.05);
    const shake = (t * 0.25 + r(8)) % 1 > 0.6 ? 1 : 0;
    hand = [
      V(0.36, 1.04 + 0.03 * sin(t * 2), 0.24),
      V(-0.26 + 0.02 * shake * sin(t * 22), 0.6 + 0.05 * shake * abs(sin(t * 11)), 0.4),
    ];
    mouth = 0.45 + 0.4 * shake;
  } else line = stand(0.15);

  const col = drape(linen, root, line, rad, id, t);
  if (arms)
    hand.forEach((h, i) => {
      const s = i ? -1 : 1,
        a = line[3].clone().add(V(s * rad[3] * 0.72, -0.03, 0)),
        d = h.clone().sub(a),
        l = d.length();
      if (l > 0.56) h = a.clone().addScaledVector(d, 0.56 / l);
      sleeve(linen, root, a, h, col, id, t);
      hand[i] = h;
    });
  m.hand = hand; // the face sits on the front of the cloth, square to where the head points
  if (seen) {
    const up = V().subVectors(line[1], line[3]).normalize(),
      x = V(1, 0, 0),
      z = V().crossVectors(x, up).normalize(),
      H = new T.Matrix4()
        .makeBasis(x, up, z)
        .multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(-look[1], look[0], 0, 'YXZ')))
        .setPosition(line[2]),
      F = root.clone().multiply(H),
      f = rad[2] * 0.93,
      dark = '#182322',
      w = 0.068 + 0.02 * r(3),
      e = 0.062 + 0.03 * r(4);
    for (const s of [1, -1])
      block(
        F,
        P.ball,
        V(s * w, 0.01, f * 0.93),
        [e * (s > 0 && r(5) > 0.7 ? 0.75 : 1), max(0.014, e * 1.5 * eyes), 0.05],
        [0, s * 0.3, s * (r(6) - 0.5) * 0.7],
        dark,
      );
    block(
      F,
      P.ball,
      V(0, -0.095 - 0.02 * mouth, f * 1.0),
      [0.045 + 0.03 * r(7) + 0.02 * mouth, 0.025 + 0.085 * mouth, 0.05],
      [0.1, 0, 0],
      dark,
    );
    if (o.hat === 'hard') {
      block(F, P.helm, V(0, 0.075, -0.01), [0.43, 0.36, 0.43], [-0.08, 0, 0.1], '#e0a326');
      block(F, P.box, V(0, 0.09, 0.06), [0.34, 0.022, 0.38], [-0.08, 0, 0.1], '#c98f20');
      block(F, P.box, V(0, 0.17, 0.195), [0.07, 0.06, 0.04], [0, 0, 0.1], '#4a4038');
      out.head = V(0, 0.17, 0.225).applyMatrix4(F);
    }
  }
  if (blade) knife(K, P, root, blade[0], blade[1], blade[2] || V(0, 0, 1), 0.9);
  carried(P, K, root, m, out, o);
  return out;
}

/** What they work on: the pumpkin, whole, half cut, burst open, lit. Both kinds leave it a lantern. */
export function patch(ctx, { c, root, pose, t, o, q }) {
  const K = ctx.kit,
    id = c.n,
    yaw = PI / 4 + (rand(id, 13) - 0.5) * 0.9,
    job = o.job,
    S = root.getMaxScaleOnAxis(),
    ground = (p) => ctx.G(p.x / ctx.K + 6, p.z / ctx.K + 6);
  if (pose !== 'work' || !job) {
    if (pose === 'quiet') {
      const p = V(isGhost(id) ? 0.1 : 0, 0, -0.52).applyMatrix4(root),
        s = 1.0 * S,
        y = ground(p) + 0.36 * s;
      pumpkin(K, local(null, V(p.x, y, p.z), [0, yaw, 0], [s, s, s]), id * 1.9, { face: 0.45 });
    }
    return;
  }
  const p = AT.clone().applyMatrix4(root),
    g = ground(p),
    u = job.u;
  if (isGhost(id)) {
    const s = job.scale * S,
      lit = job.inside * (0.88 + 0.12 * sin(t * 13)),
      w = local(
        null,
        V(p.x, g + s * (0.36 - 0.3 * job.squash * 0.39) + job.up * S, p.z),
        [0, yaw + job.spin, job.up * 0.5 * sin(id + floor(u * 10))],
        [s * (1 + 0.5 * job.squash), s * (1 - job.squash), s * (1 + 0.5 * job.squash)],
      );
    pumpkin(K, w, job.seed, { face: 1, lit });
    shed(K, ctx.view, V(p.x, g + 0.35 * s + job.up, p.z), yaw + job.spin, s * 1.15, lit, g);
    return;
  }
  const grow = es(sp(u, 0, 0.06)) * (1 + 0.12 * sin(sp(u, 0.03, 0.12) * PI)),
    sunk = es(sp(u, 0.9, 0.965)),
    s = job.scale * S * (u < 0.12 ? 0.25 + 0.75 * grow : 1),
    saw = sp(u, 0.19, 0.21) * (1 - sp(u, 0.4, 0.43)),
    hit = sp(u, 0.165, 0.175) * (1 - sp(u, 0.18, 0.25)),
    pull = sp(u, 0.45, 0.47) * (1 - sp(u, 0.55, 0.558)),
    rock = saw * 0.07 * sin(((u - 0.2) / 0.055) * PI) + pull * (0.05 * sin(t * 43) - 0.07),
    pop = sp(u, 0.556, 0.566),
    burst = pop * (1 - sp(u, 0.57, 0.62)),
    lit = pop * (0.86 + 0.14 * sin(t * 12 + id) * sin(t * 5.1)) * (1 - sunk),
    sq = 0.13 * hit + 0.1 * burst;
  const w = local(
    null,
    V(p.x, g + s * (0.36 - 0.1 * sq) - s * 0.86 * (sunk + (u < 0.12 ? (1 - es(sp(u, 0, 0.06))) * 1.0 : 0)), p.z),
    [rock, yaw, rock * 0.6],
    [s * (1 + 0.5 * sq), s * (1 - sq), s * (1 + 0.5 * sq)],
  );
  if (sunk < 1) pumpkin(K, w, job.seed, { face: sp(u, 0.19, 0.44), lit, bare: pop });
  shed(K, ctx.view, V(p.x, g + 0.35 * s, p.z), yaw, s * 1.2, lit, g);
  const e = (u - 0.556) * CYCLE,
    side = yaw + 1.2;
  if (e > 0) {
    const top = V(p.x, g + 0.72 * s, p.z); // what was in it
    {
      const a = c01(e / 0.95),
        lp = arc(top, V(p.x + sin(side) * 0.82, g + 0.05, p.z + cos(side) * 0.82), 1.15, a);
      if (sunk < 1) lid(K, local(null, lp.add(V(0, -0.2 * sunk, 0)), [a * 6.6, side, a * 0.2], [s, s, s]), job.seed);
    }
    for (let i = 0; i < 26; i++) {
      const a = rand(i, job.turn + id) * 2 * PI,
        v = 0.35 + 0.85 * rand(i + 7, id + job.turn),
        up = 3.3 + 2.3 * rand(i + 3, job.turn),
        T0 = up / 4.6,
        y = top.y + up * e - 4.6 * e * e,
        gx = top.x + cos(a) * v * min(e, T0 + 0.1),
        gz = top.z + sin(a) * v * min(e, T0 + 0.1),
        lie = y < g + 0.04,
        gone = c01((u - 0.93 - 0.03 * rand(i, 2)) / 0.03);
      if (gone >= 1) continue;
      sweet(
        K,
        null,
        V(gx, max(y, ground({ x: gx, z: gz }) + 0.035), gz),
        0.105 * S * (1 - gone),
        i + id + job.turn,
        lie ? 0 : e * 9,
      );
    }
  }
  if (hit > 0 || saw > 0)
    for (let i = 0; i < 6; i++) {
      const f = (t * 1.9 + i / 6) % 1,
        a = i * 1.05 + id,
        z = 0.05 * (1 - f) * max(hit, saw);
      block(
        ctx.I0,
        ctx.fx.chip,
        V(p.x + cos(a) * 0.35 * f, g + 0.7 * s + 0.32 * f - 0.6 * f * f, p.z + sin(a) * 0.35 * f),
        [z, z, z],
        [f * 9, a, f * 4],
        '#f0b25a',
      );
    }
  const l = (u - 0.665) * CYCLE;
  if (l > 0 && l < 0.6)
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + id,
        z = 0.24 * sin((l / 0.6) * PI);
      block(
        ctx.I0,
        ctx.fx.puff,
        V(cos(a) * (0.2 + 0.7 * l), 0.06 + 0.15 * l, -0.6 + sin(a) * (0.2 + 0.7 * l)).applyMatrix4(root),
        [z, z, z],
        [a, l, 0],
        '#6d6456',
      );
    }
  if (sunk > 0 && u < 0.995)
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + id,
        z = 0.22 * sin(sp(u, 0.9, 0.995) * PI);
      block(
        ctx.I0,
        ctx.fx.puff,
        V(p.x + cos(a) * 0.42 * s, g + 0.05, p.z + sin(a) * 0.42 * s),
        [z, z * 0.7, z],
        [a, u * 5, 0],
        '#6d6456',
      );
    }
}
