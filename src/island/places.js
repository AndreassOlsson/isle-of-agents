// Where things are on the island, and what somebody does who stands there. Coordinates are a grid of 12 by 12: x runs to the
// right and towards you, y to the left and towards you, (0, 0) is the far corner. Along the depth is s = x + y, sideways d = x - y.
const sd = (s, d) => [(s + d) / 2, (s - d) / 2];

export const LAND = {
  ladder: [12, 3.1], // where a new issue climbs up
  house: [0.9, 5.2],
  door: [3.5, 5.9],
  gate: sd(14.2, -6.6),
  table: sd(16.6, 6.4),
  clock: sd(5.2, -2.4),
  fire: sd(4.4, 0),
};

const HUB = sd(12, 0);
export const PATHS = [
  [LAND.ladder, [11, 3.1], sd(8.6, 5.2), sd(10, 3.4), HUB, sd(13.6, -3), LAND.gate, [2.2, 9.6]],
  [sd(4.4, 0), sd(8, 0), HUB, sd(19, 0)],
  [LAND.door, sd(10.2, -2.2)],
  [HUB, sd(15.6, 4.4), LAND.table],
];

// The pose that goes with a place. The poses themselves are in worker.js.
const POSE = {
  camp: 'sleep',
  bench: 'wait',
  queue: 'stand',
  field: 'work',
  door: 'knock',
  front: 'ask',
  gate: 'carry',
  done: 'rest',
};

/** Nothing new for a while: whoever is at work sits down by it. */
const quiet = (f, now) => now - f.updated > f.quietAfter * 60000;

/** Everybody on the island. The exact spot is given out by room() in island.js, which knows how large the land is. */
export function place(board, now) {
  const figures = board.figures.map((f) => ({
    id: f.id,
    f,
    area: f.place,
    pose: f.place === 'field' && quiet(f, now) ? 'quiet' : POSE[f.place],
    tell: { hat: f.agent ? 'hard' : 'cap' },
    p: HUB,
  }));
  return { figures, tents: figures.filter((f) => f.area === 'camp').map((f) => ({ id: f.id })) };
}

/** The way from one place to another. A new one comes up the ladder. */
export const routeOf = (from, to) =>
  from ? [from, HUB, to] : [[LAND.ladder[0] + 0.35, LAND.ladder[1]], LAND.ladder, [11, 3.1], to];

/** A point part of the way along a line. */
export function along(line, t) {
  const seg = line.slice(1).map((q, i) => Math.hypot(q[0] - line[i][0], q[1] - line[i][1]));
  let left = Math.max(0, Math.min(1, t)) * (seg.reduce((a, b) => a + b, 0) || 1);
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i] || i === seg.length - 1) {
      const u = seg[i] ? Math.min(1, left / seg[i]) : 1;
      return [line[i][0] + (line[i + 1][0] - line[i][0]) * u, line[i][1] + (line[i + 1][1] - line[i][1]) * u];
    }
    left -= seg[i];
  }
  return line[line.length - 1];
}
