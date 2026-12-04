"use strict";

import FileSystem from "node:fs/promises";
import Path from "node:path";
import Process from "node:process";

//#region Decision
class Decision {
	static #open = Object.freeze(["rejected", "proposed"]);
	#number;
	#title;
	#status;

	constructor(number, title, status) {
		this.#number = number;
		this.#title = title;
		this.#status = status;
	}

	static parse(index) {
		if (index === null) return [];
		return index.split("\n").filter(line => /^\|\s*\[\d{4}\]/.test(line)).map(Decision.#row);
	}

	static #row(line) {
		const [, number, , title, status] = line.split("|").map(cell => cell.trim());
		return new Decision(number.slice(1, 5), title, status.replace(/\[(\d{4})\]\([^)]*\)/g, "$1"));
	}

	get accepted() {
		return this.#status === "accepted";
	}

	get open() {
		return Decision.#open.includes(this.#status);
	}

	line(status) {
		const head = `- ${this.#number} ${this.#title}`;
		if (!status) return head;
		return `${head} (${this.#status})`;
	}
}
//#endregion

//#region Injection
class Injection {
	static #events = Object.freeze(["SessionStart", "SubagentStart"]);
	static #limit = 9500;

	static #preamble(folder) {
		return [
			`This project's product decisions are binding. They live in ${folder}: the vision, the rules in force and the declined ideas are below. Record NNNN is decisions/NNNN-*.md; decisions/README.md lists every record, superseded and deprecated ones included.`,
			"Before you plan, propose or change anything, check the task against these decisions.",
			"- An accepted decision stays as it is. When a task would break one, stop, tell the user which record it breaks (number and title), and ask how to go on.",
			"- A rejected decision is an idea already declined. Leave it out of proposals unless the user raises it.",
			"- A decision changes only when the user says so, recorded as a new record that supersedes the old one (product-vision skill).",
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

	static async #read(path) {
		if (!await Injection.#exists(path)) return null;
		return await FileSystem.readFile(path, "utf8");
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
		return match[0].trim();
	}

	static #compose(folder, readme, index) {
		const decisions = Decision.parse(index);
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

	static async run(event) {
		if (!Injection.#events.includes(event)) throw new TypeError(`Invalid '${event}' hook event`);
		const folder = await Injection.#find(Process.cwd());
		if (folder === null) return;
		const readme = await FileSystem.readFile(Path.join(folder, "README.md"), "utf8");
		const index = await Injection.#read(Path.join(folder, "decisions", "README.md"));
		const output = { hookSpecificOutput: { hookEventName: event, additionalContext: Injection.#compose(folder, readme, index) } };
		Process.stdout.write(JSON.stringify(output));
	}
}
//#endregion

await Injection.run(Process.argv[2]);
