# Setting up the island

This is for the agent doing the setup. If you're a person, hand it over.

## What this is

A web page that shows a Linear board as a small 3D island. Every issue is a worker, and where the worker stands tells you the issue's status. It was made for a board where AI agents do most of the work and a person steps in now and then, so the thing it's best at is showing who is waiting for a person.

The names and places are, by default, the ones on the author's own board: statuses such as `seeking-response-from-ai` and `waiting-for-action-from-human`, and a label called `agent`. A board with other names still works, because every status falls back to its Linear type, but it gets much better once the names fit. That is your job, and nearly all of it is in one file: [`island.config.js`](island.config.js).

## Do this

1. **Find out what is on the board.** If you have access to Linear, read the team's workflow states and labels yourself. Otherwise ask for a list of the statuses, in order. Also find out what tells an agent's issue from a person's: agents that are delegated issues in Linear are recognised already, and a label can be added in `agentLabels`.
2. **Decide who stands where** with the table below, and write it in `statuses`. Remove the author's names. If something is unclear, ask one question: *which statuses mean that it's waiting for you?* Those are `front`, and they matter the most.
3. **Set the rest of the config** if the person wants it: `only` for one team or label, `quietAfter` for how long somebody can be silent, `words` for nicer names, `name` for the title until a board is connected (after that the corner shows the team's name), `repo` for where the GitHub button goes: the person's own copy if they put one online, otherwise leave it. `by` is the small line with who made the island; it belongs to the author, so leave that too unless the person says otherwise.
4. **Look at it.** `npm install`, `npm run dev`, open the address it prints. The board you get is made up, but it uses the statuses in the config, so you can see each name at its place without anybody's key. A place that is spelled wrong is reported in the browser's console, and so is, once a real board is connected, every status that is missing from the config.
5. **Never handle the person's key.** They paste it into the page themselves, in a key with Read only from [Linear's settings](https://linear.app/settings/account/security). Don't ask for it in the chat, and don't write it in a file.

| Place | What you see | Good for | Pose |
|---|---|---|---|
| `bench` | sitting on benches, waiting | backlog, triage, someday | `wait` |
| `queue` | standing in line at the edge of the work | todo, next up, ready | `stand` |
| `field` | hard at work in the middle, sits down when nothing has happened for a while | in progress | `work`, `quiet` |
| `door` | knocking on the door of the house | waiting for another agent | `knock` |
| `front` | at the near edge, holding up a lantern, always with a tag | **waiting for a person**: questions, blocked, needs approval | `ask` |
| `gate` | in line, holding up what they made | in review, QA | `carry` |
| `done` | at the table with the others | done today | `rest` |
| `camp` | asleep in a tent | scheduled, snoozed, recurring | `sleep` |

Leave out the places the board has no use for. To keep issues off the island, give their status `null` instead of a place. Canceled issues are never fetched, so they need nothing.

## Where things are

| File | What it holds |
|---|---|
| `island.config.js` | names, places, limits. Start here |
| `src/board/figure.js` | what the island knows about an issue, and the rule that picks its place |
| `src/board/linear.js` | the queries. It only reads |
| `src/board/auth.js` | the key and the sign-in |
| `src/board/demo.js` | the made-up board people see first |
| `src/island/places.js` | the map: where the places are, and which pose goes with each |
| `src/island/island.js` | builds the land and moves the workers |
| `src/island/worker.js` | the worker's body and all its poses |
| `src/island/stage.js` | camera, touch, tags and cards |
| `src/seasons/` | everything that changes with the time of year |
| `src/main.js`, `index.html`, `src/style.css` | the page round it |

## Changing how it looks and moves

- **What they do at work, what they wear, what the land looks like**: that is a season. [docs/SEASONS.md](docs/SEASONS.md) lists everything a season can change. To make a new one, copy the folder in `src/seasons/` that is closest, add it to `src/seasons/index.js`, and give it dates in `src/seasons/when.js` and an icon in `src/seasons/menu.js`. `season` in the config locks the island to one.
- **A pose**, such as how they wait or sleep: `worker()` in `src/island/worker.js`, one branch per pose, named in the table above. The seasons change some of them on top (`act` in a season's `dress`), and Halloween's ghosts and zombies have whole bodies of their own in `src/seasons/halloween/bodies.js`. So look at a changed pose in all four.
- **A place, moved or new**: the coordinates and the pose in `src/island/places.js`, how a crowd spreads out there in `room()` in `src/island/island.js`, and for a new one its name in `PLACES` in `src/board/figure.js`.
- **Something other than Linear**: write a file like `src/board/linear.js` that returns the same shape. `src/board/figure.js` says what a figure is. Nothing else needs to know. The security headers in `vercel.json` have to allow the new address.

To check a change, look at it. These work in the address:

- `?season=winter` picks a season, and `?on=2027-04-04` pretends it is that day
- `?n=60` or `?n=110` gives the demo a larger crew
- `#held` stands still, so two pictures can be compared

`npm run look` takes pictures of every season into `shots/`: day, night, phone and close up. It needs Playwright and says how to get it.

For movement, take a row of pictures: open the page with `#held`, call `island.set({ zoom: 3, yaw: 0.8, goal: [3, 0] })` to go close (`goal` is metres from the middle), then `island.at(seconds)` for each moment you want.

In the console, `island` is the running island: `island.choose('ISL-101')`, `island.watch()`, `island.setSeason('spring')`.

## A "Continue with Linear" button

Without one, people paste a key. With one, they press a button and approve. Somebody who is an admin in a Linear workspace has to do this part:

1. Create an OAuth application under Settings, Administration, API in Linear. The callback address is exactly where the island lives, with the slash at the end, such as `https://your-island.vercel.app/`. Turn on **Public** if people from other workspaces should be able to use it.
2. Set `VITE_LINEAR_CLIENT_ID` to its client id, in Vercel or in a `.env` file, and build again.

The client id is not a secret. The client *secret* is, and the island never needs it: don't put it anywhere here.

## What it promises

Keep these true, or change the text in the page and the README too:

- It reads and never writes. There are no mutations.
- What is on the board is never sent anywhere, and the key only goes to `api.linear.app`. `vercel.json` stops the page from talking to anybody but Linear and its own address. On another host than Vercel, send the same headers.
- Visitors are counted on the address in `countVisitorsOn`, and nowhere else. The counter is never loaded while a board is connected, and never gets what stands after the `?` in the address. Set it to `null` for a copy that should count nobody whatever its address is.
- It asks every 30 seconds, only while the page is in view, and backs off when Linear says so. Linear would rather not be polled at all, so don't make it faster.
