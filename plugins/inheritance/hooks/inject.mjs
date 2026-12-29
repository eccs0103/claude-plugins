"use strict";

import FileSystem from "node:fs/promises";
import OS from "node:os";
import Path from "node:path";
import Process from "node:process";

//#region Skill
class Skill {
	static #pattern = /^> \*\*Extends:\*\*(.*)$/m;
	#name;
	#parents;

	constructor(name, parents) {
		this.#name = name;
		this.#parents = parents;
	}

	static async read(folder) {
		const path = Path.join(folder, "SKILL.md");
		let text;
		try {
			text = await FileSystem.readFile(path, "utf8");
		} catch {
			return null;
		}
		const match = text.match(Skill.#pattern);
		if (match === null) return null;
		const [, line] = match;
		const parents = Array.from(line.matchAll(/`([a-z0-9-]+:[a-z0-9-]+)`/g), ([, parent]) => parent);
		if (parents.length === 0) return null;
		return new Skill(Path.basename(folder), parents);
	}

	get name() {
		return this.#name;
	}

	get parents() {
		return this.#parents;
	}
}
//#endregion

//#region Injection
class Injection {
	static #events = Object.freeze(["SessionStart", "SubagentStart"]);

	static #preamble() {
		return [
			"Some of the user's skills extend plugin skills, like a subclass extends its base class.",
			"Whenever you load a parent below, load every child of it too, in the same turn. Read the parent first and the child last.",
			"Where a child and its parent disagree, the child wins: it is the user's own version of that part.",
		].join("\n");
	}

	static #folders(directory) {
		const result = [Path.join(OS.homedir(), ".claude", "skills")];
		let current = directory;
		while (true) {
			result.push(Path.join(current, ".claude", "skills"));
			const parent = Path.dirname(current);
			if (parent === current) return result;
			current = parent;
		}
	}

	static async #skills(folder) {
		let entries;
		try {
			entries = await FileSystem.readdir(folder, { withFileTypes: true });
		} catch {
			return [];
		}
		const skills = await Promise.all(entries.filter(entry => entry.isDirectory()).map(entry => Skill.read(Path.join(folder, entry.name))));
		return skills.filter(skill => skill !== null);
	}

	static #table(skills) {
		const children = new Map();
		for (const skill of skills) {
			for (const parent of skill.parents) {
				if (!children.has(parent)) children.set(parent, []);
				children.get(parent).push(skill.name);
			}
		}
		const rows = [...children].sort(([one], [two]) => one.localeCompare(two)).map(([parent, names]) => `| ${parent} | ${[...new Set(names)].join(", ")} |`);
		return ["| Parent | Children |", "| --- | --- |", ...rows].join("\n");
	}

	static async run(event) {
		if (!Injection.#events.includes(event)) throw new TypeError(`Invalid '${event}' hook event`);
		const folders = [...new Set(Injection.#folders(Process.cwd()))];
		const skills = (await Promise.all(folders.map(Injection.#skills))).flat();
		if (skills.length === 0) return;
		const context = [Injection.#preamble(), Injection.#table(skills)].join("\n\n");
		Process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: context } }));
	}
}
//#endregion

await Injection.run(Process.argv[2]);
