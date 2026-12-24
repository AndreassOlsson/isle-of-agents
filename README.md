# Isle of Agents

https://github.com/user-attachments/assets/56b83982-6649-425d-99a9-6659d31a3766

![The island on a summer night with more than a hundred workers. Half of them swing their hammers in the pit under a floodlight, and two at the front edge hold up a lantern.](docs/summer.jpg)

I have a lot of agents working on my Linear board, and I got tired of looking at a list. So now it's an island.

Made by [Andreas Olsson](https://github.com/AndreassOlsson).

Every issue is a worker. In progress means they're hammering away in the middle. In review means they're standing in line to show you what they made. When one needs you, it walks out to the edge and holds up a lantern.

The island follows the calendar: snow, lights and Santa hats now, then spring, a mine in summer, and Halloween. All the sound is made in code.

![The same island in winter, spring, summer and at Halloween](docs/seasons.jpg)

## Run it

```bash
git clone https://github.com/AndreassOlsson/isle-of-agents
cd isle-of-agents
npm install
npm run dev
```

You get a made-up board first. Press **Connect your Linear** for your own.

## Make it yours

The names and places are set up for my own board. You have agents, so let one of them fix that. Open the folder with it and say:

> Read SETUP.md and set this island up for my Linear board.

[SETUP.md](SETUP.md) tells it what this is, which file holds the names, and how to change the animations or make a season of its own.

## Your key

There is no server. The page reads your board straight from Linear to your browser, it never writes anything, and the security headers let it talk to its own address and `api.linear.app`, nobody else. The code that touches your key is in [`src/board/auth.js`](src/board/auth.js). Give it a key with **Read** only.

On [isleofagents.com](https://isleofagents.com) I count visitors with Vercel Web Analytics: a page view, where you came from, country and browser, without cookies. The counter is never loaded while a board is connected, and it never sees what's on it. Your own copy counts nobody. It's all in [`src/visitors.js`](src/visitors.js).

## Put it online

It's a plain Vite site, so import it in Vercel and you're done. Everybody who opens it connects their own board. For a **Continue with Linear** button, see [SETUP.md](SETUP.md#a-continue-with-linear-button).

## Not from Linear

Isle of Agents is a fan project. It is not made by, affiliated with or endorsed by Linear, it just reads their API. The tune at Christmas is Mykola Leontovych's *Shchedryk* (1916), better known as Carol of the Bells, played by code.

## License

MIT. Built with [three.js](https://threejs.org) and [Familjen Grotesk](https://github.com/Familjen-Sthlm/Familjen-Grotesk).
