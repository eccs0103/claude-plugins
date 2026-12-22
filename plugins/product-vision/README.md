# product-vision

Agents follow your product decisions instead of guessing them.

## Install

1. **Get the tools.** You need [Claude Code](https://code.claude.com/docs/en/overview) or the Claude Desktop app with its **Code** tab, and [Node.js](https://nodejs.org) on `PATH`. Without Node.js the skill still works, but every session starts with a hook error and the guard stays off.
2. **Install.** In a Claude Code session, or the prompt box of the Desktop **Code** tab, send:

	```
	/plugin install product-vision --marketplace eccs0103/claude-plugins
	```

	Choose the **user** scope, so it works in every project. On an older Claude Code, send these as two separate prompts instead:

	```
	/plugin marketplace add eccs0103/claude-plugins
	```
	```
	/plugin install product-vision@eccs0103
	```

	In Desktop you can also add the marketplace from **Customize** in the sidebar, then click **+** next to the prompt box and choose **Plugins** to install it.
3. **Restart.** Start a new session. "Loading product decisions..." appears while the plugin's hook runs.
4. **First run.** Open your project folder and ask Claude to "create the product vision". A `docs/product/` folder appears; from the next session on, every agent follows it.

The Desktop **Chat** tab is not supported: it runs no hooks and can't see your project folder.

## Update

Claude Code does not update plugins from this marketplace by itself. Send `/plugin marketplace update eccs0103` to update now, or turn on auto-update once: `/plugin` → **Marketplaces** → **eccs0103** → enable auto-update. A `docs/product/` folder in an older format keeps working; the next time you use the skill in that project, it remasters the folder first: it keeps what you and the project's sources said, removes what an agent made up, and lists every removed sentence for you. Commit the folder before that, so git keeps the old text.

## How it works

1. **Collect.** Ask Claude for the project's product vision (or run `/product-vision:product-vision`). It reads the project's docs, changelog, git history, agent instruction files and Claude Code memory. It keeps only the decisions a user would notice: who the product is for, what it promises, what it refuses to be, what was dropped and why. How the product is built is left out.
2. **Store.** The decisions land in one folder of standard files:

	```
	docs/product/
		README.md          vision board and the rules in force
		decisions/         one short record per decision (Context, Decision), with an index
		ROADMAP.md         Now / Next / Later
		GLOSSARY.md        product terms
	```

	The folder is whole by itself: it never points at a chat, an agent's memory or a file on your PC, so it reads the same for anyone who clones the project.

3. **Link.** A new or changed decision is compared with every rule in force. Before writing, Claude shows you the ones it contradicts or whose wording it makes outdated. Then a script checks links, statuses and the index.
4. **Guard.** On every session start and every subagent start, the plugin injects `docs/product/README.md` and the declined and open decisions. Superseded and deprecated records stay on disk but are not loaded, so the guard stays small however long the history grows. An agent whose task breaks an accepted decision stops and asks you instead of working around it. Declined ideas stay declined.

Running it again refreshes the folder. Changed decisions get a new record that supersedes the old one; nothing is deleted.
