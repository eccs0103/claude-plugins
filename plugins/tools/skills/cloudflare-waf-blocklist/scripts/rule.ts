"use strict";

import FileSystem from "node:fs";
import Path from "node:path";
import Process from "node:process";

//#region Blocklist
interface Groups {
	[group: string]: string[];
}

interface Blocklist {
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
		const flat = (groups: Groups) => Object.values(groups).flat();
		this.#guards = blocklist.guards;
		this.#extensions = flat(blocklist.extensions);
		this.#exact = flat(blocklist.exact);
		this.#patterns = flat(blocklist.patterns);
		this.#raw = flat(blocklist.raw);
		this.#except = blocklist.except;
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
		for (const guard of this.#guards) if (path.startsWith(guard)) return null;
		const extension = Matcher.#extension(path);
		for (const term of this.#extensions) if (Matcher.#regex(term).test(extension)) return `extension ${term}`;
		const lower = path.toLowerCase();
		for (const term of this.#exact) if (lower === term) return `exact ${term}`;
		for (const term of this.#patterns) if (Matcher.#regex(term).test(path) && !this.#excepted(term, path)) return `pattern ${term}`;
		for (const term of this.#raw) if (Matcher.#regex(term).test(raw)) return `raw ${term}`;
		return null;
	}
}
//#endregion

//#region Expression
class Expression {
	static #limit = 4000;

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
		const extensions = Object.values(blocklist.extensions).flat();
		const plain = extensions.filter(term => !term.includes("*"));
		clauses.push(`lower(http.request.uri.path.extension) in ${Expression.#set(plain)}`);
		for (const term of extensions.filter(term => term.includes("*"))) clauses.push(`http.request.uri.path.extension wildcard ${Expression.#literal(term)}`);
		clauses.push(`lower(http.request.uri.path) in ${Expression.#set(Object.values(blocklist.exact).flat())}`);
		for (const term of Object.values(blocklist.patterns).flat()) clauses.push(Expression.#pattern(term, blocklist.except[term] ?? []));
		for (const term of Object.values(blocklist.raw).flat()) clauses.push(`raw.http.request.uri.path wildcard ${Expression.#literal(term)}`);
		return clauses;
	}

	static #wrap(guard: string, clauses: string[]): string {
		return `${guard}(\n${clauses.join("\nor ")}\n)`;
	}

	static pack(blocklist: Blocklist): string[] {
		const guard = blocklist.guards.map(prefix => `not starts_with(http.request.uri.path, ${Expression.#literal(prefix)}) and `).join("");
		const expressions: string[] = [];
		let current: string[] = [];
		for (const clause of Expression.#clauses(blocklist)) {
			if (Expression.#wrap(guard, [...current, clause]).length <= Expression.#limit) {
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
	static #skipped = new Set(["node_modules", "dist", ".git", ".wrangler", "coverage"]);
	static #sources = new Set([".ts", ".tsx", ".js", ".mjs", ".html", ".jsonc"]);
	static #literal = /["'`](\/[A-Za-z0-9_@.\-][\w@.\-\/]*)["'`]/g;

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

	static *#walk(folder: string): Generator<string> {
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

	static *#files(folder: string): Generator<string> {
		for (const entry of FileSystem.readdirSync(folder, { withFileTypes: true, recursive: true })) {
			if (entry.isFile()) yield Path.join(entry.parentPath, entry.name);
		}
	}

	static served(project: string): string[] {
		const client = Path.join(project, "dist", "client");
		if (!FileSystem.existsSync(client)) return [];
		const paths: string[] = [];
		for (const file of Inventory.#files(client)) {
			const path = "/" + Path.relative(client, file).replaceAll("\\", "/");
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
			if (FileSystem.statSync(file).size > 1_000_000) continue;
			for (const match of FileSystem.readFileSync(file, "utf8").matchAll(Inventory.#literal)) paths.add(match[1]);
		}
		return [...paths];
	}
}
//#endregion

//#region Program
class Program {
	static #options = Object.freeze(["--blocklist", "--roots", "--out"]);

	static #blocklist(): Blocklist {
		const file = Program.#option("--blocklist");
		if (file === null) throw new TypeError("Pass --blocklist <file> (your blocklist.json)");
		return JSON.parse(FileSystem.readFileSync(file, "utf8"));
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
		const args = Process.argv.slice(3);
		for (let index = 0; index < args.length; index++) {
			if (Program.#options.includes(args[index])) index++;
			else paths.push(args[index]);
		}
		return paths;
	}

	static #out(): string {
		const out = Program.#option("--out");
		if (out === null) throw new TypeError("Pass --out <folder> (a temporary folder)");
		FileSystem.mkdirSync(out, { recursive: true });
		return out;
	}

	static build(): number {
		const blocklist = Program.#blocklist();
		const matcher = new Matcher(blocklist);
		const expressions = Expression.pack(blocklist);
		let failed = false;
		console.log("Expressions:");
		for (const [index, expression] of expressions.entries()) console.log(`  ${blocklist.rules[index] ?? `(no rule slot ${index + 1})`}: ${expression.length} / 4000`);
		if (expressions.length > blocklist.rules.length) {
			console.log(`OVERFLOW: ${expressions.length} expressions for ${blocklist.rules.length} rules`);
			failed = true;
		}
		const roots = Program.#roots();
		if (roots.length === 0) console.log("WARNING no --roots: no served file was checked");
		for (const project of Inventory.projects(roots)) {
			const name = Path.basename(project);
			const served = Inventory.served(project);
			if (served.length === 0) console.log(`WARNING ${name}: no dist/client, build it to check its files`);
			for (const path of served) {
				const term = matcher.match(path, path);
				if (term === null) continue;
				console.log(`BLOCKED REAL FILE ${name} ${path} ← ${term}`);
				failed = true;
			}
			for (const path of Inventory.referenced(project)) {
				const term = matcher.match(path, path);
				if (term !== null) console.log(`review ${name} source literal ${path} ← ${term}`);
			}
			console.log(`checked ${name}: ${served.length} served paths`);
		}
		const out = Program.#out();
		const file = Path.join(out, "expressions.json");
		FileSystem.writeFileSync(file, JSON.stringify({ zone: blocklist.zone, ruleset: blocklist.ruleset, rules: blocklist.rules, keep: blocklist.keep, expressions }, null, "\t"));
		console.log(`wrote ${file}`);
		return failed ? 1 : 0;
	}

	static test(): number {
		const matcher = new Matcher(Program.#blocklist());
		for (const path of Program.#paths()) console.log(`${path} ← ${matcher.match(path, path) ?? "not blocked"}`);
		return 0;
	}

	static snippet(): number {
		const blocklist = Program.#blocklist();
		const code = `async () => {
const blocklist = ${JSON.stringify(blocklist)};
const Matcher = ${Matcher.toString()};
const matcher = new Matcher(blocklist);
const query = "query($zone:String!,$from:Time!,$to:Time!){viewer{zones(filter:{zoneTag:$zone}){httpRequestsAdaptiveGroups(limit:9000,filter:{datetime_geq:$from,datetime_lt:$to,requestSource:\\"eyeball\\"}){count dimensions{clientRequestPath edgeResponseStatus}}}}}";
const day = 86400000;
const end = Date.now();
const rows = new Map();
for (let begin = end - 30 * day; begin < end; begin += 3 * day) {
	const variables = { zone: blocklist.zone, from: new Date(begin).toISOString(), to: new Date(Math.min(begin + 3 * day, end)).toISOString() };
	const response = await cloudflare.request({ method: "POST", path: "/graphql", body: { query, variables } });
	if (response.errors) return response.errors;
	for (const row of response.data.viewer.zones[0].httpRequestsAdaptiveGroups) {
		const key = row.dimensions.edgeResponseStatus + " " + row.dimensions.clientRequestPath;
		rows.set(key, (rows.get(key) ?? 0) + row.count);
	}
}
const served = [], open = [], dropped = [];
const hits = new Map();
let probes = 0, caught = 0;
for (const [key, count] of rows) {
	const space = key.indexOf(" ");
	const status = Number(key.slice(0, space)), path = key.slice(space + 1);
	const term = matcher.match(path, path);
	if (status < 400 && term !== null) served.push(count + " " + status + " " + path + " <- " + term);
	if (status !== 403 && status !== 404) continue;
	probes += count;
	if (term !== null) { caught += count; hits.set(term, (hits.get(term) ?? 0) + count); continue; }
	if (status === 403) dropped.push(count + " " + path);
	else open.push([count, path]);
}
open.sort((a, b) => b[0] - a[0]);
const terms = [];
for (const [kind, groups] of [["extension", blocklist.extensions], ["exact", blocklist.exact], ["pattern", blocklist.patterns], ["raw", blocklist.raw]]) for (const term of Object.values(groups).flat()) terms.push([hits.get(kind + " " + term) ?? 0, kind + " " + term]);
terms.sort((a, b) => a[0] - b[0]);
return { terms: terms.map(([count, term]) => count + " " + term).join("\\n"), coverage: (100 * caught / probes).toFixed(1) + "% of " + probes + " 403/404 requests", falseBlocks: served.join("\\n"), reopened: dropped.join("\\n"), open: open.slice(0, 150).map(([count, path]) => count + " " + path).join("\\n") };
}`;
		const file = Path.join(Program.#out(), "traffic-check.js");
		FileSystem.writeFileSync(file, code);
		console.log(`wrote ${file}: paste its content as the code of mcp__cloudflare__execute, with the account that owns the zone`);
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
