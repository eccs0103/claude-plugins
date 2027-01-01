"use strict";

import FileSystem from "node:fs/promises";
import Path from "node:path";

//#region Rule
export class Rule {
	static #parts = Object.freeze(["Gives", "Works", "Neighbours"]);
	#name;
	#text;

	constructor(name, text) {
		this.#name = name;
		this.#text = text.replaceAll("\r\n", "\n");
	}

	static get parts() {
		return Rule.#parts;
	}

	static async list(folder) {
		const rules = Path.join(folder, "rules");
		const names = await FileSystem.readdir(rules).catch(Rule.#absent);
		const files = names.filter(name => name.endsWith(".md")).sort();
		return await Promise.all(files.map(name => Rule.#read(rules, name)));
	}

	static #absent(reason) {
		if (reason.code !== "ENOENT") throw reason;
		return [];
	}

	static async #read(rules, name) {
		return new Rule(name, await FileSystem.readFile(Path.join(rules, name), "utf8"));
	}

	get name() {
		return this.#name;
	}

	get text() {
		return this.#text;
	}

	get topic() {
		const match = this.#text.match(/^# (.+)$/m);
		if (match === null) return null;
		const [, topic] = match;
		return topic.trim();
	}

	get headings() {
		return Array.from(this.#text.matchAll(/^##+ (.+)$/gm), ([, heading]) => heading.trim());
	}

	section(heading) {
		const [, body = null] = this.#text.split(`\n## ${heading}\n`);
		if (body === null) return null;
		const [section] = body.split(/^## /m);
		return section.trim();
	}

	brief() {
		return `- **${this.topic}** (rules/${this.#name}): ${this.section("Gives")}`;
	}

	full() {
		const text = `### ${this.topic}\n\n${this.section("Gives")}\n\n${this.section("Works")}`;
		return text.replace(/\[([^\]]+)\]\((?!https?:)[^)\s]+\)/g, "$1").split("\n").map(Rule.#compact).join("\n");
	}

	static #compact(line) {
		if (!line.startsWith("|")) return line;
		return line.replace(/ {2,}/g, " ").replace(/-{4,}/g, "---");
	}
}
//#endregion
