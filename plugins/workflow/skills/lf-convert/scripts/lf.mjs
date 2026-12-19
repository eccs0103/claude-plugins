import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

class Project {
	static #attributes = "* text=auto eol=lf";
	static #editor = "root = true\n\n[*]\nend_of_line = lf\n";

	#path;

	constructor(path) {
		this.#path = resolve(path);
	}

	get files() {
		const result = spawnSync("git", ["ls-files", "--eol"], { cwd: this.#path, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
		if (result.status !== 0) throw new Error(`not a git repository: ${this.#path}`);
		return result.stdout.split("\n").filter(Boolean).map(line => {
			const [index, worktree] = line.split(/\s+/);
			return { index, worktree, file: line.slice(line.indexOf("\t") + 1) };
		});
	}

	#read(file) {
		const path = join(this.#path, file);
		return existsSync(path) ? readFileSync(path, "utf8") : null;
	}

	settings(write) {
		const findings = [];
		const attributes = this.#read(".gitattributes");
		const editor = this.#read(".editorconfig");
		if (attributes === null && write) writeFileSync(join(this.#path, ".gitattributes"), Project.#attributes + "\n");
		if (editor === null && write) writeFileSync(join(this.#path, ".editorconfig"), Project.#editor);
		if (attributes === null) findings.push(`${write ? "wrote" : "would write"} .gitattributes`);
		if (editor === null) findings.push(`${write ? "wrote" : "would write"} .editorconfig`);
		if (attributes !== null && !attributes.includes(Project.#attributes)) findings.push("`.gitattributes` exists without `* text=auto eol=lf`: add it by hand");
		if (editor !== null && !/end_of_line\s*=\s*lf/.test(editor)) findings.push("`.editorconfig` exists without `end_of_line = lf` under `[*]`: merge it by hand");
		for (const name of [".prettierrc", ".prettierrc.json"]) {
			const prettier = this.#read(name);
			if (prettier !== null && !/"?endOfLine"?\s*:\s*"lf"/.test(prettier)) findings.push(`\`${name}\` has no \`endOfLine: "lf"\``);
		}
		return findings;
	}

	convert(write) {
		const converted = [];
		for (const { file } of this.files.filter(entry => entry.worktree === "w/crlf")) {
			if (write) {
				const path = join(this.#path, file);
				writeFileSync(path, readFileSync(path, "utf8").replaceAll("\r\n", "\n"));
			}
			converted.push(file);
		}
		return converted;
	}

	get indexed() {
		return this.files.filter(entry => entry.index === "i/crlf").map(entry => entry.file);
	}
}

function main() {
	const args = process.argv.slice(2);
	const write = args.includes("--write");
	const project = new Project(args.find(arg => !arg.startsWith("--")) ?? process.cwd());
	const settings = project.settings(write);
	const converted = project.convert(write);
	const index = project.indexed;
	console.log(`Settings: ${settings.length === 0 ? "ok" : ""}`);
	for (const line of settings) console.log(`  - ${line}`);
	console.log(`Working tree CRLF files: ${converted.length}${converted.length > 0 ? (write ? " converted" : " (run with --write to convert)") : ""}`);
	for (const file of converted) console.log(`  - ${file}`);
	if (index.length > 0) console.log(`Index CRLF files: ${index.length}. Fix with \`git add --renormalize .\`, a git write: only on the user's explicit ask.`);
	if (!write) console.log("\nDry run: nothing was written.");
}

main();
