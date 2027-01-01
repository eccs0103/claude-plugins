"use strict";

import FileSystem from "node:fs/promises";
import Path from "node:path";
import Process from "node:process";
import { Charter } from "../shared/charter.mjs";
import { Index } from "../shared/index.mjs";

//#region Injection
class Injection {
	static #events = Object.freeze(["SessionStart", "SubagentStart"]);
	static #limit = 9500;
	static #count = 3;
	static #notice = "docs/product/ is in an older format. It still binds. The next product:vision skill run remasters it first; other work leaves it as it is.";

	static #preamble(folder) {
		return [
			`This project's product decisions are binding. They live in ${folder}: the vision, the rules in force and the declined ideas are below. Record NNNN is decisions/NNNN-*.md; decisions/README.md lists every record, superseded and deprecated ones included.`,
			"Before you plan, propose or change anything, check the task against these decisions.",
			"- An accepted decision stays as it is. When a task would break one, stop, tell the user which record it breaks (number and title), and ask how to go on.",
			"- A rejected decision is an idea already declined. Leave it out of proposals unless the user raises it.",
			"- A decision changes only when the user says so, recorded as a new record that supersedes the old one (product:vision skill).",
		].join("\n");
	}

	static async #exists(path) {
		try {
			await FileSystem.access(path);
			return true;
		} catch {
			return false;
		}
	}

	static async #find(directory) {
		const candidate = Path.join(directory, "docs", "product");
		if (await Injection.#exists(Path.join(candidate, "README.md"))) return candidate;
		const parent = Path.dirname(directory);
		if (parent === directory) return null;
		return await Injection.#find(parent);
	}

	static async #index(folder) {
		const path = Path.join(folder, "decisions", "README.md");
		if (!await Injection.#exists(path)) return null;
		const text = await FileSystem.readFile(path, "utf8");
		return new Index(text.replaceAll("\r\n", "\n"));
	}

	static #compact(line) {
		if (!line.startsWith("|")) return line;
		return line.replace(/ {2,}/g, " ").replace(/-{4,}/g, "---");
	}

	static #shorten(text) {
		return text.replace(/\[(\d{4})\]\((?:decisions\/)?\d{4}-[^)]*\.md\)/g, "$1").split("\n").map(Injection.#compact).join("\n").trim();
	}

	static #section(vision, heading) {
		const match = vision.match(new RegExp(`^## ${heading}\\n[\\s\\S]*?(?=\\n## |$(?![\\s\\S]))`, "m"));
		if (match === null) return null;
		const [section] = match;
		return section.trim();
	}

	static #compose(folder, readme, index) {
		const decisions = index?.decisions ?? [];
		const preamble = Injection.#preamble(folder);
		const vision = Injection.#shorten(readme);
		const open = decisions.filter(decision => decision.open).map(decision => decision.line(true));
		const declined = open.length === 0 ? [] : [["## Declined and open", ...open].join("\n")];
		const limit = Injection.#limit;
		const full = [preamble, vision, ...declined].join("\n\n");
		if (full.length <= limit) return full;
		const statement = vision.split("\n").filter(line => line.startsWith(">")).join("\n");
		const sections = ["Non-goals", "Rules in force"].map(heading => Injection.#section(vision, heading)).filter(section => section !== null);
		const lean = [preamble, statement, `Vision: ${Path.join(folder, "README.md")}`, ...sections, ...declined].join("\n\n");
		if (lean.length <= limit) return lean;
		const rules = decisions.filter(decision => decision.accepted).map(decision => decision.line(false));
		return [preamble, statement, ["## Rules in force", ...rules].join("\n"), ...declined].join("\n\n");
	}

	static async #legacy(event, folder) {
		const readme = await FileSystem.readFile(Path.join(folder, "README.md"), "utf8");
		const index = await Injection.#index(folder);
		const parts = [Injection.#compose(folder, readme, index)];
		if (event === "SessionStart") parts.push(Injection.#notice);
		return parts.join("\n\n");
	}

	static async #text(event, folder, part) {
		if (await Injection.#exists(Path.join(folder, "rules"))) return (await Charter.read(folder)).part(part, Injection.#count);
		if (part > 1) return null;
		return await Injection.#legacy(event, folder);
	}

	static async run(event, part) {
		if (!Injection.#events.includes(event)) throw new TypeError(`Invalid '${event}' hook event`);
		const folder = await Injection.#find(Process.cwd());
		if (folder === null) return;
		const text = await Injection.#text(event, folder, part);
		if (text === null) return;
		Process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: text } }));
	}
}
//#endregion

const [, , event, part] = Process.argv;
await Injection.run(event, Number(part));
