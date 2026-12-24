# Making a season

A season is one object, the default export of `src/seasons/<name>/index.js`. Every part is optional. What is left out stays as in the mine, which is what `summer/` is: it leaves out everything. `island.setSeason(name)` swaps it on a running page and keeps the crew, their places and the view. `'automatic'` asks `src/seasons/when.js`. Season files import from `three`, `../../island/worker.js` and `../../island/sound.js`.

| Part | What it does |
|---|---|
| `name` | what the menu says |
| `light: { night, day }` | over `MODES` in `src/island/island.js`: `hemi` [sky, ground, strength], `key` [colour, strength, from], `warm` 0 to 1 |
| `sky: { night, day }` | the page behind it, as a CSS background |
| `size` | how tall they are, 1 is a miner |
| `paint(colour, what)` | every colour on the land passes here, return another or nothing. `what` is a part below, or `grass dirt stone under halo` |
| `ground(x, y, colour, {path, pit, step, h})` | one triangle of the ground, return a `THREE.Color` |
| `height(x, y, h)` | the ground's height |
| `without: []` | parts to leave out: `mountain mine rails cart house benches tables barrel scales ropes ladder clock trees rocks tufts tents flood post fire` |
| `land(ctx)` | build what stands still, once, with `ctx.put` |
| `frame(ctx, t, night)` | whatever moves on its own, every frame; `night` 1 to 0 |
| `dress(c, pose, t, ctx)` | per worker and frame, returns `{ colours, act, coat, hood, hold }`, and `t` if they should keep another time than their own (at Christmas the hammers follow the music), see the note over `worker()` in `src/island/worker.js` |
| `worker(P, o, miner)` | a whole other body in place of the miner. Returns what `worker()` returns: `u` (how far into the beat, 0 to 1, in pose `work`), `head`, `lamp`, `toast` |
| `work(ctx, {c, root, pose, t, u, o, q})` | what they work on in the field, in place of the rock and its chips |
| `beats: [[kind, u]]` | when in the beat something is heard; the kind goes to the sound |
| `sound(ctx)` | takes an AudioContext, returns `{ out, event, play, run }` |

**`ctx`**: `put(p, size, colour, turn, shape, matrix, glow)` for the still things (shapes `box cone cyl rock ball`, one draw call each however many), `moving(shape or geometry, n, material, shadow)` for a pool that is emptied before every frame and filled with `block()` or `span()`, `lit` (a material that shines), `lamp(x, y, z, strength, reach, colour)` for a real light, `glow(p, size, strength, colour)` for a soft halo (in `frame` and later), `say(kind, p, id)` for a sound at a place, `placed` (every still thing the land already has: `part`, shape `k`, matrix `m`, colour `c`; snow on a roof goes here), `spots` (house, chimney, fire, scales, clock, flood, mine, pit, tables, tents, rail, railTurn), `tree`, `at([x, y], h)` from the island's 12 by 12 squares to the world, `G`, `pit`, `path`, `edge`, `crew`, `P`, `fx`, `block`, `span`, `K` (how big the land is), `hash`, `noise`.

**`act(m, out)`** gets the pose the miner would have had and may change it before it is drawn: `feet` and `hand` (two `THREE.Vector3` each, in the worker's own space: metres, y up, z forward), `hx hy hz` (the hips), `lean`, `twist` and `side` (the back, in radians), `look` (the head, up and sideways), `eyes` and `mouth` (0 to 1), `breath`. `out` is what `worker()` returns. The shortest example is `src/seasons/spring/work.js`.

**Sound**: `event(kind, pan, gain, id, n, when)` is something one worker did; `play('ladder', …)` is a new one climbing up; `run(from, to)` is called all the time with a stretch of the clock (about half a second ahead) for music: schedule what falls in it and remember how far you came. Nothing may be heard that is not scheduled from these, or started when `sound()` is called. Everything is made in code, no recordings.

**What it may cost**, so that it runs on a phone: 35 more draw calls than the mine, half again as many triangles, four real lamps on top. A string of lights is `put(…, true)` or a `moving` pool with `lit`, never a lamp each.

**Look at it**: `npm run look -- winter` takes pictures of one season into `shots/`. The page itself takes `?season=winter`, `?on=2027-04-04`, `?n=110` and `#held`.
