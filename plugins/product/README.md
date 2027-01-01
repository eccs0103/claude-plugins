# product

Agents follow your product decisions instead of guessing them.

## Install

1. **Get the tools.** You need [Claude Code](https://code.claude.com/docs/en/overview) or the Claude Desktop app with its **Code** tab, and [Node.js](https://nodejs.org) on `PATH`. Without Node.js the skill still works, but every session starts with a hook error and the guard stays off.
2. **Install.** In a Claude Code session, or the prompt box of the Desktop **Code** tab, send:

	```
	/plugin install product --marketplace eccs0103/claude-plugins
	```

	Choose the **user** scope, so it works in every project. On an older Claude Code, send these as two separate prompts instead:

	```
	/plugin marketplace add eccs0103/claude-plugins
	```
	```
	/plugin install product@eccs0103
	```

	In Desktop you can also add the marketplace from **Customize** in the sidebar, then click **+** next to the prompt box and choose **Plugins** to install it.
3. **Restart.** Start a new session. "Loading product decisions..." appears while the plugin's hook runs.
4. **First run.** Open your project folder and ask Claude to "create the product vision". A `docs/product/` folder appears; from the next session on, every agent follows it.

The Desktop **Chat** tab is not supported: it runs no hooks and can't see your project folder.

## Update

Claude Code does not update plugins from this marketplace by itself. Send `/plugin marketplace update eccs0103` to update now, or turn on auto-update once: `/plugin` → **Marketplaces** → **eccs0103** → enable auto-update. A `docs/product/` folder in an older format keeps working. The next time you use the skill in that project, it turns the records into rules first: it shows you the topics and every clash, and deletes the old records only after your yes. Commit the folder before that, so git keeps the old text.

## How it works

1. **Collect.** Ask Claude for the project's product vision (or run `/product:vision`). It reads the project's docs, changelog, git history, agent instruction files and Claude Code memory. It keeps only the decisions a user would notice: who the product is for, what it promises, what it refuses to be. How the product is built is left out.
2. **Store.** Each topic of the product is one rule, and a decision is a sentence in the rule it belongs to:

	```
	docs/product/
		README.md          who the product is for and why it exists
		rules/             one short file per topic: what it gives, how it works, its neighbours
		ROADMAP.md         ideas nobody decided yet
		GLOSSARY.md        product terms
	```

	The folder is whole by itself: it never points at a chat, an agent's memory or a file on your PC, so it reads the same for anyone who clones the project.

3. **Extend.** A new decision is compared with every rule. What is already said is not written again, and Claude shows you a sentence it contradicts before it changes anything. A new rule appears only for a case that no other rule reaches. Git keeps what a rule said before.
4. **Guard.** On every session start and every subagent start, the plugin loads the rules. A large set is split over three parts of up to 9,500 characters; what does not fit is loaded as one sentence per rule. They load again after a compaction, so a long chat keeps them. An agent whose task breaks a rule stops and asks you instead of working around it. Declined ideas stay declined.
