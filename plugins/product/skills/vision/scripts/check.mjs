"use strict";

import FileSystem from "node:fs/promises";
import Path from "node:path";
import Process from "node:process";
import { Rule } from "../../../shared/rule.mjs";

//#region Page
class Page {
	static #outside = /agent memory|local notes?\b|\(local\)|conversation,? \(?local|owner decision|\b(?:author|owner|user)s?,? in (?:chat|conversation)|(?<![\w/])~\/|\b[A-Z]:[\\/]\w|file:\/\//i;
	#path;
	#text;

	constructor(path, text) {
		this.#path = path;
		this.#text = text.replaceAll("\r\n", "\n");
	}

	static async read(path) {
		return new Page(path, await FileSystem.readFile(path, "utf8"));
	}

	get #prose() {
		return this.#text.replace(/^```[\s\S]*?^```/gm, "");
	}

	get targets() {
		const prose = this.#prose.replace(/`[^`\n]*`/g, "");
		return Array.from(prose.matchAll(/\]\(([^)\s]+)\)/g), ([, target]) => target).filter(target => !/^(?:https?:|mailto:|#)/.test(target)).map(target => Path.resolve(Path.dirname(this.#path), decodeURIComponent(target.replace(/#.*$/, ""))));
	}

	static async #exists(path) {
		try {
			await FileSystem.access(path);
			return true;
		} catch {
			return false;
		}
	}

	async *problems(root) {
		for (const target of this.targets) {
			const place = Path.relative(root, target).replaceAll("\\", "/");
			if (place.startsWith("..")) yield `link leaves the repository: ${place}`;
			else if (!await Page.#exists(target)) yield `dead link: ${place}`;
		}
		const match = this.#prose.match(Page.#outside);
		if (match === null) return;
		const [place] = match;
		yield `points outside the repository: "${place}"`;
	}
}
//#endregion

//#region Shape
class Shape {
	#rule;

	constructor(rule) {
		this.#rule = rule;
	}

	static normal(line) {
		return line.replace(/^- (?:Later: )?/, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[^\p{L}\p{N}]+/gu, " ").trim().toLowerCase();
	}

	get facts() {
		const works = this.#rule.section("Works");
		if (works === null) return [];
		return works.split("\n").filter(line => line.startsWith("- ")).map(Shape.normal);
	}

	*problems(neighbours, alone) {
		const rule = this.#rule;
		const { topic, name, headings } = rule;
		if (topic === null) return yield "no title";
		const slug = topic.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-");
		if (`${slug}.md` !== name) yield `the title "${topic}" belongs in ${slug}.md`;
		if (topic.split(" ").length > 2) yield "the title is a topic of one or two words";
		const parts = Rule.parts;
		if (headings.join() !== parts.join()) return yield `the parts are ${headings.join(", ")}: they must be ${parts.join(", ")}`;
		const gives = rule.section("Gives");
		if (gives === "" || /\n|^[-|]/.test(gives)) yield "Gives is one sentence on one line";
		if (this.facts.length === 0) yield "Works has no facts";
		if (!alone && neighbours === 0) yield "Neighbours links no other rule";
	}
}
//#endregion

//#region Vision
class Finding {
	#place;
	#problem;

	constructor(place, problem) {
		this.#place = place;
		this.#problem = problem;
	}

	toString() {
		return `${this.#place}: ${this.#problem}`;
	}
}

class Vision {
	static #files = Object.freeze(["README.md", "ROADMAP.md", "GLOSSARY.md", "rules"]);
	static #sections = Object.freeze(["Target users", "Needs"]);
	#folder;

	constructor(folder) {
		this.#folder = folder;
	}

	static async #top(folder) {
		const names = await FileSystem.readdir(folder);
		if (names.includes(".git")) return folder;
		const parent = Path.dirname(folder);
		if (parent === folder) throw new Error("The folder is not inside a git repository");
		return await Vision.#top(parent);
	}

	static *#readme(text) {
		if (!/^---\nformat: 3\n---\n/.test(text)) yield "no `format: 3` at the top: remaster the folder (migrations.md)";
		for (const [, heading] of text.matchAll(/^##+ (.+)$/gm)) {
			if (!Vision.#sections.includes(heading)) yield `extra section: ${heading}. What the product does, refuses or costs is a rule`;
		}
	}

	static *#roadmap(text) {
		for (const line of text.split("\n")) {
			if (line !== "" && line !== "# Roadmap" && !line.startsWith("- ")) yield `not an idea on one line: "${line}"`;
		}
	}

	async *#pages(names) {
		const folder = this.#folder;
		const root = await Vision.#top(folder);
		for (const name of names.filter(name => name.endsWith(".md"))) {
			const path = Path.join(folder, name);
			const page = await Page.read(path);
			for await (const problem of page.problems(root)) yield new Finding(name, problem);
			const text = (await FileSystem.readFile(path, "utf8")).replaceAll("\r\n", "\n");
			if (name === "README.md") for (const problem of Vision.#readme(text)) yield new Finding(name, problem);
			if (name === "ROADMAP.md") for (const problem of Vision.#roadmap(text)) yield new Finding(name, problem);
		}
	}

	async *#rules() {
		const folder = this.#folder;
		const root = await Vision.#top(folder);
		const rules = await Rule.list(folder);
		if (rules.length === 0) yield new Finding("rules", "no rules");
		const homes = new Map();
		for (const rule of rules) {
			const { name } = rule;
			const place = `rules/${name}`;
			const path = Path.join(folder, place);
			const page = new Page(path, rule.text);
			const links = new Page(path, rule.section("Neighbours") ?? "").targets.filter(target => Path.dirname(target) === Path.dirname(path) && target !== path);
			const shape = new Shape(rule);
			for (const problem of shape.problems(links.length, rules.length === 1)) yield new Finding(place, problem);
			for await (const problem of page.problems(root)) yield new Finding(place, problem);
			for (const fact of shape.facts) {
				const home = homes.get(fact);
				if (home !== undefined) yield new Finding(place, `says the same as ${home}: "${fact}"`);
				homes.set(fact, place);
			}
		}
	}

	async *problems() {
		const names = await FileSystem.readdir(this.#folder);
		for (const name of names) {
			if (!Vision.#files.includes(name)) yield new Finding(name, "has no place in this format");
		}
		yield* this.#pages(names);
		yield* this.#rules();
	}

	static async run(project) {
		const folder = Path.resolve(project, "docs", "product");
		const problems = [];
		for await (const problem of new Vision(folder).problems()) problems.push(problem);
		for (const problem of problems) console.log(problem.toString());
		console.log(problems.length === 0 ? "docs/product: no problems" : `docs/product: ${problems.length} problems`);
		if (problems.length > 0) Process.exitCode = 1;
	}
}
//#endregion

await Vision.run(Process.argv[2] ?? ".");
