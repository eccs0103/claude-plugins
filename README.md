# eccs0103

A [Claude Code plugin marketplace](https://code.claude.com/docs/en/plugin-marketplaces).

[Change log](./CHANGELOG.md)

## Setup

Send the plugin's install command in a Claude Code session. In Claude Desktop, type it in the prompt box of the **Code** tab. Each plugin's page lists what it needs first.

## Plugins

Your own skills can extend any skill here, the way a subclass extends its base class: write ``> **Extends:** `<plugin>:<skill>` `` in your skill and install [inheritance](./plugins/inheritance/), which loads your skill together with its parent.

| Plugin                                            | What it does                                                                                                                                                                                                                           | Install                                                                   |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [product](./plugins/product/)                     | Collects a project's product decisions into `docs/product/`, one rule per topic, and makes every agent follow them.                                                                                                                     | `/plugin install product --marketplace eccs0103/claude-plugins`           |
| [policy](./plugins/policy/)                       | Always-on working rules loaded into every session and subagent: uniform-basis (one shape per family, fewest independent primitives), safe-agent (read-only git, MCP and PC), standard-first (search before custom), working-agreement. | `/plugin install policy --marketplace eccs0103/claude-plugins`            |
| [inheritance](./plugins/inheritance/)             | Lets your own skills extend plugin skills: every session learns which of your skills to load together with each parent. The skill pull-up moves what everyone needs from your own skills into plugins you maintain.                                                                                                                | `/plugin install inheritance --marketplace eccs0103/claude-plugins`       |
| [workflow](./plugins/workflow/)                   | Procedures for code and repositories: refactor, entire refactor, deep simplification, golden split, optimize, ordering, user traverse, version release, LF convert, layered stash, atomic commits, long job watch.                     | `/plugin install workflow --marketplace eccs0103/claude-plugins`          |
| [code](./plugins/code/)                           | Language rules that extend one shared core: core, TypeScript, C#, Go, ASP.NET Core, web pages, Bruno collections.                                                                                                                      | `/plugin install code --marketplace eccs0103/claude-plugins`              |
| [tools](./plugins/tools/)                         | How to drive your own tools safely: browser, browser sites, VS Code, Windows desktop programs, portable toolchains, Windows cleanup, Cloudflare (live answers and WAF blocklist), ~/.claude sync and refactor, where to save memories, and question pages of cards.                      | `/plugin install tools --marketplace eccs0103/claude-plugins`             |
| [adaptive-extender](./plugins/adaptive-extender/) | Rules for projects built on the adaptive-extender library: runtime imports, TS environments per entry, Models with @Field, portable data, URI, schema evolution.                                                                       | `/plugin install adaptive-extender --marketplace eccs0103/claude-plugins` |
