# Security

Found a hole? Please tell me quietly first: open the **Security** tab here on GitHub and press **Report a vulnerability**. Only I can see what you write there. Please don't open a public issue for it.

What I care about the most:

- anything that could get at somebody's Linear key or token
- text from a board that runs as code in the page
- a line in [SETUP.md](SETUP.md) or [AGENTS.md](AGENTS.md) that could make somebody's agent do harm

What it is built on: there is no server. The key stays in the visitor's browser and is only sent to `api.linear.app`, and the headers in [`vercel.json`](vercel.json) refuse scripts and requests to anywhere else. The newest version on `main` is the one that gets fixes.
