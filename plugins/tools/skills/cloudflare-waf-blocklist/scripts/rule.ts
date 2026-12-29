"use strict";

import FileSystem from "node:fs";
import Path from "node:path";
import Process from "node:process";

//#region Blocklist
interface Groups {
	[group: string]: string[];
}

class Blocklist {
	zone: string;
	ruleset: string;
	rules: string[];
	keep: string[];
	guards: string[];
	extensions: Groups;
	exact: Groups;
	patterns: Groups;
	raw: Groups;
	except: Groups;

	constructor(source: any) {
		this.zone = Blocklist.#text(source.zone, "zone");
		this.ruleset = Blocklist.#text(source.ruleset, "ruleset");
		this.rules = Blocklist.#list(source.rules, "rules");
		this.keep = Blocklist.#list(source.keep, "keep");
		this.guards = Blocklist.#list(source.guards, "guards");
		this.extensions = Blocklist.#groups(source.extensions, "extensions");
		this.exact = Blocklist.#groups(source.exact, "exact");
		this.patterns = Blocklist.#groups(source.patterns, "patterns");
		this.raw = Blocklist.#groups(source.raw, "raw");
		this.except = Blocklist.#groups(source.except, "except");
	}

	static #text(source: any, name: string): string {
		if (typeof source !== "string") throw new TypeError(`The blocklist's ${name} is not a text`);
		return source;
	}

	static #list(source: any, name: string): string[] {
		if (!Array.isArray(source)) throw new TypeError(`The blocklist's ${name} is not a list`);
		return source.map((item, index) => Blocklist.#text(item, `${name}[${index}]`));
	}

	static #groups(source: any, name: string): Groups {
		if (!(source instanceof Object)) throw new TypeError(`The blocklist's ${name} is not a set of groups`);
		for (const [group, terms] of Object.entries(source)) Blocklist.#list(terms, `${name}.${group}`);
		return source;
	}

	static parse(text: string): Blocklist {
		return new Blocklist(JSON.parse(text));
	}
}
//#endregion

//#region Matcher
class Matcher {
	#guards: string[];
	#extensions: string[];
	#exact: string[];
	#patterns: string[];
	#raw: string[];
	#except: Groups;

	constructor(blocklist: Blocklist) {
		this.#guards = blocklist.guards;
		this.#extensions = Matcher.#flat(blocklist.extensions);
		this.#exact = Matcher.#flat(blocklist.exact);
		this.#patterns = Matcher.#flat(blocklist.patterns);
		this.#raw = Matcher.#flat(blocklist.raw);
		this.#except = blocklist.except;
	}

	static #flat(groups: Groups): string[] {
		return Object.values(groups).flat();
	}

	static #regex(pattern: string): RegExp {
		let source = "";
		for (let index = 0; index < pattern.length; index++) {
			const character = pattern[index];
			if (character === "\\") {
				index++;
				source += pattern[index].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
				continue;
			}
			if (character === "*") {
				source += "[\\s\\S]*";
				continue;
			}
			source += character.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
		}
		return new RegExp(`^${source}$`, "i");
	}

	static #extension(path: string): string {
		const name = path.slice(path.lastIndexOf("/") + 1);
		const dot = name.lastIndexOf(".");
		if (dot < 0) return "";
		return name.slice(dot + 1).toLowerCase();
	}

	#excepted(term: string, path: string): boolean {
		const prefixes = this.#except[term] ?? [];
		return prefixes.some(prefix => path.startsWith(prefix));
	}

	match(path: string, raw: string): string | null {
		if (this.#guards.some(guard => path.startsWith(guard))) return null;
		const name = Matcher.#extension(path);
		const extension = this.#extensions.find(term => Matcher.#regex(term).test(name));
		if (extension !== undefined) return `extension ${extension}`;
		const lower = path.toLowerCase();
		if (this.#exact.includes(lower)) return `exact ${lower}`;
		const pattern = this.#patterns.find(term => Matcher.#regex(term).test(path) && !this.#excepted(term, path));
		if (pattern !== undefined) return `pattern ${pattern}`;
		const term = this.#raw.find(term => Matcher.#regex(term).test(raw));
		return term === undefined ? null : `raw ${term}`;
	}
}
//#endregion

//#region Expression
class Expression {
	static #limit: number = 4000;

	static get limit(): number {
		return Expression.#limit;
	}

	static #flat(groups: Groups): string[] {
		return Object.values(groups).flat();
	}

	static #literal(value: string): string {
		if (value.includes("\\") || value.includes("\"")) return `r"${value}"`;
		return `"${value}"`;
	}

	static #set(values: string[]): string {
		return `{${values.map(Expression.#literal).join(" ")}}`;
	}

	static #pattern(term: string, prefixes: string[]): string {
		const clause = `http.request.uri.path wildcard ${Expression.#literal(term)}`;
		if (prefixes.length === 0) return clause;
		const exceptions = prefixes.map(prefix => ` and not starts_with(http.request.uri.path, ${Expression.#literal(prefix)})`).join("");
		return `(${clause}${exceptions})`;
	}

	static #clauses(blocklist: Blocklist): string[] {
		const clauses: string[] = [];
		const extensions = Expression.#flat(blocklist.extensions);
		const plain = extensions.filter(term => !term.includes("*"));
		clauses.push(`lower(http.request.uri.path.extension) in ${Expression.#set(plain)}`);
		for (const term of extensions.filter(term => term.includes("*"))) clauses.push(`http.request.uri.path.extension wildcard ${Expression.#literal(term)}`);
		clauses.push(`lower(http.request.uri.path) in ${Expression.#set(Expression.#flat(blocklist.exact))}`);
		for (const term of Expression.#flat(blocklist.patterns)) clauses.push(Expression.#pattern(term, blocklist.except[term] ?? []));
		for (const term of Expression.#flat(blocklist.raw)) clauses.push(`raw.http.request.uri.path wildcard ${Expression.#literal(term)}`);
		return clauses;
	}

	static #wrap(guard: string, clauses: string[]): string {
		return `${guard}(\n${clauses.join("\nor ")}\n)`;
	}

	static pack(blocklist: Blocklist): string[] {
		const limit = Expression.#limit;
		const guard = blocklist.guards.map(prefix => `not starts_with(http.request.uri.path, ${Expression.#literal(prefix)}) and `).join("");
		const expressions: string[] = [];
		let current: string[] = [];
		for (const clause of Expression.#clauses(blocklist)) {
			if (Expression.#wrap(guard, [...current, clause]).length <= limit) {
				current.push(clause);
				continue;
			}
			expressions.push(Expression.#wrap(guard, current));
			current = [clause];
		}
		expressions.push(Expression.#wrap(guard, current));
		return expressions;
	}
}
//#endregion

//#region Inventory
class Inventory {
	static #skipped: ReadonlySet<string> = new Set(["node_modules", "dist", ".git", ".wrangler", "coverage"]);
	static #sources: ReadonlySet<string> = new Set([".ts", ".tsx", ".js", ".mjs", ".html", ".jsonc"]);
	static #literal: RegExp = /["'`](\/[A-Za-z0-9_@.\-][\w@.\-\/]*)["'`]/g;
	static #heaviest: number = 1_000_000;

	static projects(roots: string[]): string[] {
		const projects: string[] = [];
		for (const root of roots) {
			if (!FileSystem.existsSync(root)) continue;
			for (const entry of FileSystem.readdirSync(root, { withFileTypes: true })) {
				if (!entry.isDirectory()) continue;
				const project = Path.join(root, entry.name);
				if (FileSystem.existsSync(Path.join(project, "wrangler.jsonc"))) projects.push(project);
			}
		}
		return projects;
	}

	static *#walk(folder: string): Iterable<string> {
		for (const entry of FileSystem.readdirSync(folder, { withFileTypes: true })) {
			const path = Path.join(folder, entry.name);
			if (entry.isDirectory()) {
				if (Inventory.#skipped.has(entry.name)) continue;
				yield* Inventory.#walk(path);
				continue;
			}
			yield path;
		}
	}

	static *#files(folder: string): Iterable<string> {
		for (const entry of FileSystem.readdirSync(folder, { withFileTypes: true, recursive: true })) {
			if (entry.isFile()) yield Path.join(entry.parentPath, entry.name);
		}
	}

	static served(project: string): string[] {
		const client = Path.join(project, "dist", "client");
		if (!FileSystem.existsSync(client)) return [];
		const paths: string[] = [];
		for (const file of Inventory.#files(client)) {
			const path = `/${Path.relative(client, file).replaceAll("\\", "/")}`;
			if (path.startsWith("/_") || path.startsWith("/.assetsignore")) continue;
			paths.push(path);
			if (!path.endsWith("/index.html")) continue;
			const folder = path.slice(0, -"index.html".length);
			paths.push(folder, folder.slice(0, -1) || "/");
		}
		return paths;
	}

	static referenced(project: string): string[] {
		const paths = new Set<string>();
		for (const file of Inventory.#walk(project)) {
			if (!Inventory.#sources.has(Path.extname(file))) continue;
			if (FileSystem.statSync(file).size > Inventory.#heaviest) continue;
			for (const [, path] of FileSystem.readFileSync(file, "utf8").matchAll(Inventory.#literal)) paths.add(path);
		}
		return [...paths];
	}
}
//#endregion

//#region Program
class Program {
	static #options: readonly string[] = Object.freeze(["--blocklist", "--roots", "--out"]);

	static #blocklist(): Blocklist {
		const file = Program.#option("--blocklist");
		if (file === null) throw new TypeError("Pass --blocklist <file> (your blocklist.json)");
		return Blocklist.parse(FileSystem.readFileSync(file, "utf8"));
	}

	static #option(name: string): string | null {
		const { argv } = Process;
		const index = argv.indexOf(name);
		if (index < 0 || index + 1 >= argv.length) return null;
		return argv[index + 1];
	}

	static #roots(): string[] {
		const roots = Program.#option("--roots");
		if (roots === null) return [];
		return roots.split(Path.delimiter);
	}

	static #paths(): string[] {
		const paths: string[] = [];
		const options = Program.#options;
		const words = Process.argv.slice(3);
		for (let index = 0; index < words.length; index++) {
			if (options.includes(words[index])) index++;
			else paths.push(words[index]);
		}
		return paths;
	}

	static #write(name: string, text: string): string {
		const folder = Program.#option("--out");
		if (folder === null) throw new TypeError("Pass --out <folder> (a temporary folder)");
		FileSystem.mkdirSync(folder, { recursive: true });
		const file = Path.join(folder, name);
		FileSystem.writeFileSync(file, text);
		return file;
	}

	static #check(matcher: Matcher, project: string): boolean {
		const name = Path.basename(project);
		const served = Inventory.served(project);
		let clean = true;
		if (served.length === 0) console.log(`WARNING ${name}: no dist/client, build it to check its files`);
		for (const path of served) {
			const term = matcher.match(path, path);
			if (term === null) continue;
			console.log(`BLOCKED REAL FILE ${name} ${path} ← ${term}`);
			clean = false;
		}
		for (const path of Inventory.referenced(project)) {
			const term = matcher.match(path, path);
			if (term !== null) console.log(`review ${name} source literal ${path} ← ${term}`);
		}
		console.log(`checked ${name}: ${served.length} served paths`);
		return clean;
	}

	static build(): number {
		const blocklist = Program.#blocklist();
		const { zone, ruleset, rules, keep } = blocklist;
		const matcher = new Matcher(blocklist);
		const expressions = Expression.pack(blocklist);
		let clean = true;
		console.log("Expressions:");
		for (const [index, { length }] of expressions.entries()) console.log(`  ${rules[index] ?? `(no rule slot ${index + 1})`}: ${length} / ${Expression.limit}`);
		if (expressions.length > rules.length) {
			console.log(`OVERFLOW: ${expressions.length} expressions for ${rules.length} rules`);
			clean = false;
		}
		const roots = Program.#roots();
		if (roots.length === 0) console.log("WARNING no --roots: no served file was checked");
		for (const project of Inventory.projects(roots)) {
			if (!Program.#check(matcher, project)) clean = false;
		}
		console.log(`wrote ${Program.#write("expressions.json", JSON.stringify({ zone, ruleset, rules, keep, expressions }, null, "\t"))}`);
		return clean ? 0 : 1;
	}

	static test(): number {
		const matcher = new Matcher(Program.#blocklist());
		for (const path of Program.#paths()) console.log(`${path} ← ${matcher.match(path, path) ?? "not blocked"}`);
		return 0;
	}

	static snippet(): number {
		const code = `async () => {
const blocklist = ${JSON.stringify(Program.#blocklist())};
const Matcher = ${Matcher.toString()};
class Tally {
	constructor(count, text) {
		this.count = count;
		this.text = text;
	}

	get line() {
		return this.count + " " + this.text;
	}
}
const matcher = new Matcher(blocklist);
const query = "query($zone:String!,$from:Time!,$to:Time!){viewer{zones(filter:{zoneTag:$zone}){httpRequestsAdaptiveGroups(limit:9000,filter:{datetime_geq:$from,datetime_lt:$to,requestSource:\\"eyeball\\"}){count dimensions{clientRequestPath edgeResponseStatus}}}}}";
const day = 86400000;
const end = Date.now();
const rows = new Map();
for (let begin = end - 30 * day; begin < end; begin += 3 * day) {
	const response = await cloudflare.request({ method: "POST", path: "/graphql", body: { query, variables: { zone: blocklist.zone, from: new Date(begin).toISOString(), to: new Date(Math.min(begin + 3 * day, end)).toISOString() } } });
	if (response.errors) return response.errors;
	const [zone] = response.data.viewer.zones;
	for (const { count, dimensions } of zone.httpRequestsAdaptiveGroups) {
		const key = dimensions.edgeResponseStatus + " " + dimensions.clientRequestPath;
		rows.set(key, (rows.get(key) ?? 0) + count);
	}
}
const served = [];
const open = [];
const dropped = [];
const hits = new Map();
let probes = 0;
let caught = 0;
for (const [key, count] of rows) {
	const space = key.indexOf(" ");
	const status = Number(key.slice(0, space));
	const path = key.slice(space + 1);
	const term = matcher.match(path, path);
	if (status < 400 && term !== null) served.push(count + " " + status + " " + path + " <- " + term);
	if (status !== 403 && status !== 404) continue;
	probes += count;
	if (term !== null) {
		caught += count;
		hits.set(term, (hits.get(term) ?? 0) + count);
		continue;
	}
	if (status === 403) dropped.push(count + " " + path);
	else open.push(new Tally(count, path));
}
open.sort((probe, probe2) => probe2.count - probe.count);
const terms = [];
for (const group of ["extensions", "exact", "patterns", "raw"]) {
	const kind = group.replace(/s$/, "");
	for (const word of Object.values(blocklist[group]).flat()) {
		const term = kind + " " + word;
		terms.push(new Tally(hits.get(term) ?? 0, term));
	}
}
terms.sort((term, term2) => term.count - term2.count);
const report = new Map();
report.set("terms", terms.map(term => term.line).join("\\n"));
report.set("coverage", (100 * caught / probes).toFixed(1) + "% of " + probes + " 403/404 requests");
report.set("falseBlocks", served.join("\\n"));
report.set("reopened", dropped.join("\\n"));
report.set("open", open.slice(0, 150).map(probe => probe.line).join("\\n"));
return Object.fromEntries(report);
}`;
		console.log(`wrote ${Program.#write("traffic-check.js", code)}: paste its content as the code of mcp__cloudflare__execute, with the account that owns the zone`);
		return 0;
	}

	static main(): number {
		const command = Process.argv[2];
		switch (command) {
		case "build": return Program.build();
		case "test": return Program.test();
		case "snippet": return Program.snippet();
		default:
			console.log("Usage: node rule.ts build --blocklist <file> --roots <folders> --out <folder> | test --blocklist <file> <path>... | snippet --blocklist <file> --out <folder>");
			return 1;
		}
	}
}
//#endregion

Process.exitCode = Program.main();
