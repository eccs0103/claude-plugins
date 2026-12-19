---
name: standard-first
description: Use before writing any helper, script, wrapper, parser, config, component, file format or workaround, before opening a separate tool instance, and before adding any dependency.
---

# Standard first

**Custom is the last resort**: not only in code, but in tools, windows, browsers, scripts, commands, configuration, files, names, documents, design, tests, process, and in how you check and answer. A little custom thing is allowed only after everything ready was searched and nothing fits without a hack.

## What custom is

Anything you make when something ready already does it. Anything you run beside the user's own thing when the user's own thing exists. Anything bent to do what it was not made for.

| You are about to                                         | Do instead                                                     |
| -------------------------------------------------------- | -------------------------------------------------------------- |
| open a separate editor, browser, profile or instance     | the user's own, as it is                                       |
| write a helper, parser, wrapper, formatter or class      | the platform, the language, or a library already installed     |
| write a script to check, convert, count, compare or move | the project's own command, or the tool made for it             |
| write a driver or bridge to reach a program              | its official MCP, command line or extension                    |
| invent a file name, folder, format, document or section  | the one the project, the tool or its official docs already use |
| add a configuration, flag, option or override            | the default                                                    |
| draw an icon, style a control, build a component         | the ready one                                                  |
| work around a problem                                    | find why it happens and the fix its maker gives                |

The user's own rules, skills and patterns are not custom: they are ready things. Follow them first.

## Search before making

Search in this order and stop at the first that does the job. Look, never recall.

1. What is already here: the user's files, skills, memories, the project, its scripts, its dependencies.
2. What the tool in use already does: its settings, its commands, its `--help`, its official docs.
3. The platform and the language: the standard library, the runtime, the platform docs.
4. The maker's own extension, plugin, MCP or package.
5. A well-known, maintained library or tool. Propose it: installing needs a yes. It must cost nothing for the user's use, now and later; judge the cost, not the licence name.
6. The web: how others solve exactly this.

**What is found is ranked, not equal.** Take the highest tier that does the job: 1 official (the maker's own tool, setting, CLI, MCP, the platform, the standard library), 2 near-official (maintained by or with support from the maker's developers), 3 popular library, 4 not popular library, 5 ours. A library from the internet is less custom than ours, but still somewhat custom: never show a tier 3 or 4 as equal to tier 1, and name the tier of every candidate. The user's rules and skills still guide first; the user's own code ranks last.

## The only door

A little custom thing is allowed when **both** hold:

1. All six places were searched now, in this conversation, and each one is named with what it gave.
2. There is nothing, or everything found is a hack or breaks another of the user's rules.

Then say it before making it: what was searched, why nothing fits, the smallest custom thing that does the job, what it costs. It goes away as soon as a ready thing exists.

Not reasons: it is faster, it is small, it is temporary, it is only a check, it is in a temporary folder, it already worked once, an old memory or plan does it this way.

**Severity:** a custom thing made without this search is a failed task, however well it works.
