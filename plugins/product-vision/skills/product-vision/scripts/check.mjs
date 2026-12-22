"use strict";

import FileSystem from "node:fs";
import Path from "node:path";
import Process from "node:process";
import { Index } from "../../../shared/index.mjs";

//#region Page
class Page {
	static #outside = /agent memory|local notes?\b|\(local\)|conversation,? \(?local|owner decision|\b(?:author|owner|user)s?,? in (?:chat|conversation)|(?<![\w/])~\/|\b[A-Z]:[\\/]\w|file:\/\//i;
	#path;
	#text;

	constructor(path) {
		this.#path = path;
		this.#text = FileSystem.readFileSync(path, "utf8").replaceAll("\r\n", "\n");
	}

	get path() {
		return this.#path;
	}

	get text() {
		return this.#text;
	}

	get prose() {
		return this.#text.replace(/^```[\s\S]*?^```/gm, "").replace(/`[^`\n]*`/g, "");
	}

	get targets() {
		return [...this.prose.matchAll(/\]\(([^)\s]+)\)/g)].map(([, target]) => target).filter(target => !/^(?:https?:|mailto:|#)/.test(target)).map(target => target.replace(/#.*$/, ""));
	}

	get references() {
		return new Set(this.targets.map(target => Path.basename(target).match(/^(\d{4})-.*\.md$/)).filter(match => match !== null).map(([, number]) => number));
	}

	section(heading) {
		const [, body = null] = this.#text.split(`\n## ${heading}\n`);
		if (body === null) return null;
		return body.split(/^## /m)[0];
	}

	*problems(root) {
		for (const target of this.targets) {
			const path = Path.resolve(Path.dirname(this.#path), decodeURIComponent(target));
			if (Path.relative(root, path).startsWith("..")) yield `link leaves the repository: ${target}`;
			else if (!FileSystem.existsSync(path)) yield `dead link: ${target}`;
		}
		const match = this.#text.replace(/^```[\s\S]*?^```/gm, "").match(Page.#outside);
		if (match !== null) yield `points outside the repository: "${match[0]}"`;
	}
}
//#endregion

//#region Record
class Record extends Page {
	static #statuses = /^(?:proposed|accepted|rejected|deprecated|superseded by \d{4})$/;
	static #headings = Object.freeze(["Context", "Decision"]);

	get number() {
		return Path.basename(this.path).slice(0, 4);
	}

	get title() {
		const match = this.text.match(/^# (.+)$/m);
		if (match === null) return null;
		return match[1].trim();
	}

	#field(name) {
		const [, matter = ""] = this.text.match(/^---\n([\s\S]*?)\n---\n/) ?? [];
		const match = matter.match(new RegExp(`^${name}:\\s*(.*)$`, "m"));
		if (match === null) return null;
		return match[1].trim();
	}

	#list(name) {
		const value = this.#field(name);
		if (value === null) return new Set();
		return new Set(value.match(/\d{4}/g));
	}

	get status() {
		return this.#field("status");
	}

	get date() {
		return this.#field("date");
	}

	get accepted() {
		return this.status === "accepted";
	}

	get ended() {
		return /^(?:deprecated|superseded)/.test(this.status);
	}

	get successor() {
		const match = this.status?.match(/^superseded by (\d{4})$/) ?? null;
		if (match === null) return null;
		return match[1];
	}

	get supersedes() {
		return this.#list("supersedes");
	}

	get related() {
		return this.#list("related");
	}

	*shape() {
		if (this.title === null) yield "no title";
		if (!Record.#statuses.test(this.status)) yield `unknown status: ${this.status}`;
		if (!/^(?:\d{4}-\d{2}-\d{2}|unknown)$/.test(this.date)) yield `date is not YYYY-MM-DD: ${this.date}`;
		if (this.section("Decision") === null) yield "no Decision section";
		for (const [, heading] of this.text.matchAll(/^##+ (.+)$/gm)) if (!Record.#headings.includes(heading)) yield `extra section: ${heading}`;
	}

	*links(records) {
		const { number, supersedes, related } = this;
		if (this.successor !== null && !records.get(this.successor)?.supersedes.has(number)) yield `superseded by ${this.successor}, which does not list it under supersedes`;
		for (const old of supersedes) if (records.get(old)?.successor !== number) yield `supersedes ${old}, whose status does not say so`;
		if (this.ended) return;
		for (const other of related) {
			const record = records.get(other);
			if (record === undefined) yield `related ${other} does not exist`;
			else if (!record.ended && !record.related.has(number)) yield `related ${other} does not list ${number} back`;
		}
		for (const other of this.references) if (!related.has(other) && !supersedes.has(other)) yield `mentions ${other}, missing from related`;
	}

	*leans(records) {
		if (!this.accepted) return;
		for (const other of new Set([...this.references, ...this.related])) {
			const record = records.get(other);
			if (record === undefined || !record.ended) continue;
			if (this.supersedes.has(other) || record.successor === this.number) continue;
			yield `in force but leans on ${other} (${record.status})`;
		}
	}
}
//#endregion

//#region Vision
class Vision {
	static #limit = 9000;
	#folder;
	#root;
	#records;
	#index;

	constructor(folder) {
		this.#folder = folder;
		this.#root = Vision.#top(folder);
		const decisions = Path.join(folder, "decisions");
		const records = FileSystem.readdirSync(decisions).filter(name => /^\d{4}-.*\.md$/.test(name)).sort().map(name => new Record(Path.join(decisions, name)));
		this.#records = new Map(records.map(record => [record.number, record]));
		if (this.#records.size !== records.length) throw new Error("Two records share one number");
		this.#index = new Page(Path.join(decisions, "README.md"));
	}

	static #top(folder) {
		const parent = Path.dirname(folder);
		if (FileSystem.existsSync(Path.join(folder, ".git"))) return folder;
		if (parent === folder) throw new Error("The folder is not inside a git repository");
		return Vision.#top(parent);
	}

	*#listing(index) {
		const rows = new Map(index.decisions.map(decision => [decision.number, decision]));
		for (const [number, record] of this.#records) {
			const row = rows.get(number);
			if (row === undefined) {
				yield `no row for ${number}`;
				continue;
			}
			if (row.title !== record.title) yield `${number}: title differs from the record`;
			if (row.status !== record.status) yield `${number}: status is "${row.status}", the record says "${record.status}"`;
			if (row.date !== record.date) yield `${number}: date is ${row.date}, the record says ${record.date}`;
		}
		for (const number of rows.keys()) if (!this.#records.has(number)) yield `row ${number} has no record`;
	}

	*#rules(page) {
		const body = page.section("Rules in force") ?? "";
		const listed = new Set([...body.matchAll(/\]\(decisions\/(\d{4})-/g)].map(([, number]) => number));
		for (const [number, record] of this.#records) if (record.accepted && !listed.has(number)) yield `Rules in force misses ${number}`;
		for (const number of listed) if (!this.#records.get(number)?.accepted) yield `Rules in force lists ${number}, which is not accepted`;
	}

	#size(page, index) {
		const open = index.decisions.filter(decision => decision.open).map(decision => decision.line(true)).join("\n");
		return page.text.replace(/\[(\d{4})\]\([^)]*\)/g, "$1").length + open.length;
	}

	*problems() {
		const index = new Index(this.#index.text);
		const current = !index.outdated;
		if (!current) yield [this.#index, `format ${index.format}: remaster the folder (migrations.md)`];
		for (const record of this.#records.values()) {
			for (const problem of record.leans(this.#records)) yield [record, problem];
			for (const problem of record.problems(this.#root)) yield [record, problem];
			if (!current) continue;
			for (const problem of record.shape()) yield [record, problem];
			for (const problem of record.links(this.#records)) yield [record, problem];
		}
		for (const problem of this.#listing(index)) yield [this.#index, problem];
		for (const problem of this.#index.problems(this.#root)) yield [this.#index, problem];
		const names = FileSystem.readdirSync(this.#folder).filter(name => name.endsWith(".md"));
		for (const page of names.map(name => new Page(Path.join(this.#folder, name)))) {
			const name = Path.basename(page.path);
			if (name === "CHANGELOG.md") {
				if (current) yield [page, "not part of this format"];
				continue;
			}
			for (const problem of page.problems(this.#root)) yield [page, problem];
			for (const number of page.references) if (this.#records.get(number)?.ended) yield [page, `links ${number}, which has ended`];
			if (name !== "README.md") continue;
			for (const problem of this.#rules(page)) yield [page, problem];
			const size = this.#size(page, index);
			if (size > Vision.#limit) yield [page, `agents load ${size} characters, over ${Vision.#limit}`];
		}
	}

	static run(project) {
		const folder = Path.resolve(project, "docs", "product");
		const problems = [...new Vision(folder).problems()];
		for (const [page, problem] of problems) console.log(`${Path.relative(folder, page.path).replaceAll("\\", "/")}: ${problem}`);
		console.log(problems.length === 0 ? "docs/product: no problems" : `docs/product: ${problems.length} problems`);
		if (problems.length > 0) Process.exitCode = 1;
	}
}
//#endregion

Vision.run(Process.argv[2] ?? ".");
