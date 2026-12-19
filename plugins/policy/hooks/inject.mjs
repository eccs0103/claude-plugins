"use strict";

import FileSystem from "node:fs/promises";
import Path from "node:path";
import Process from "node:process";
import URLUtilities from "node:url";

//#region Policy
class Policy {
	static #events = Object.freeze(["SessionStart", "SubagentStart"]);
	static #root = Path.dirname(Path.dirname(URLUtilities.fileURLToPath(import.meta.url)));

	static async #text(skill) {
		const folder = Path.join(Policy.#root, "skills");
		const skills = await FileSystem.readdir(folder);
		if (!skills.includes(skill)) throw new TypeError(`Invalid '${skill}' policy skill`);
		const text = await FileSystem.readFile(Path.join(folder, skill, "SKILL.md"), "utf8");
		return text.replace(/^---\n[\s\S]*?\n---\n/, "").trim();
	}

	static async run(event, skill) {
		if (!Policy.#events.includes(event)) throw new TypeError(`Invalid '${event}' hook event`);
		const context = await Policy.#text(skill);
		const output = { hookSpecificOutput: { hookEventName: event, additionalContext: context } };
		Process.stdout.write(JSON.stringify(output));
	}
}
//#endregion

await Policy.run(Process.argv[2], Process.argv[3]);
