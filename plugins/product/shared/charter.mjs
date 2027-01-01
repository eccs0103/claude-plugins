"use strict";

import FileSystem from "node:fs/promises";
import Path from "node:path";
import { Rule } from "./rule.mjs";

//#region Charter
export class Charter {
	static #limit = 9500;
	static #continued = "## Product rules, continued";
	#folder;
	#vision;
	#rules;

	constructor(folder, vision, rules) {
		this.#folder = folder;
		this.#vision = vision;
		this.#rules = rules;
	}

	static async read(folder) {
		const readme = await FileSystem.readFile(Path.join(folder, "README.md"), "utf8");
		const vision = readme.replaceAll("\r\n", "\n").replace(/^---\n[\s\S]*?\n---\n/, "").trim();
		return new Charter(folder, vision, await Rule.list(folder));
	}

	#preamble() {
		return [
			`This project's product rules are binding. They live in ${this.#folder}: README.md is the vision, and each file in rules/ is one rule, the only home of its topic.`,
			"Before you plan, propose or change anything, check the task against them.",
			"- When a task would break a rule, stop, tell the user which rule and sentence it breaks, and ask how to go on.",
			"- What a rule declines stays out of proposals unless the user raises it. A sentence that starts with `Later:` is decided and not built yet.",
			"- A rule changes only when the user says so, through the product:vision skill: a decision becomes a sentence in the rule it belongs to, not a file of its own.",
		].join("\n");
	}

	#briefs(rules) {
		const head = "## Product rules, in brief\n\nOpen the file before you touch its topic.";
		return [head, rules.map(rule => rule.brief()).join("\n")].join("\n\n");
	}

	static #fit(rule) {
		const full = rule.full();
		if (`${Charter.#continued}\n\n${full}`.length <= Charter.#limit) return full;
		return rule.brief();
	}

	// Claude Code cuts one hook's text at 10,000 characters, so each hook of an event prints its own part.
	part(number, count) {
		const limit = Charter.#limit;
		const rules = this.#rules;
		const texts = rules.map(Charter.#fit);
		let text = [this.#preamble(), this.#vision, "## Product rules"].join("\n\n");
		let current = 1;
		for (const [index, full] of texts.entries()) {
			const longer = `${text}\n\n${full}`;
			if (longer.length <= limit) {
				text = longer;
				continue;
			}
			if (current === number) return text;
			current++;
			const rest = texts.slice(index).join("\n\n");
			if (current === count && rest.length > limit) return this.#briefs(rules.slice(index));
			text = `${Charter.#continued}\n\n${full}`;
		}
		return current === number ? text : null;
	}
}
//#endregion
