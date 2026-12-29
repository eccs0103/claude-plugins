"use strict";

import ChildProcess from "node:child_process";
import FileSystem from "node:fs";
import Path from "node:path";
import Process from "node:process";

//#region Project
class Entry {
	constructor(line) {
		const [index, worktree] = line.split(/\s+/);
		this.index = index;
		this.worktree = worktree;
		this.file = line.slice(line.indexOf("\t") + 1);
	}
}

class Project {
	static #attributes = "* text=auto eol=lf";
	static #editor = "root = true\n\n[*]\nend_of_line = lf\n";
	static #buffer = 64 * 1024 * 1024;
	#path;

	constructor(path) {
		this.#path = Path.resolve(path);
	}

	get files() {
		const path = this.#path;
		const { status, stdout } = ChildProcess.spawnSync("git", ["ls-files", "--eol"], { cwd: path, encoding: "utf8", maxBuffer: Project.#buffer });
		if (status !== 0) throw new Error(`not a git repository: ${path}`);
		return stdout.split("\n").filter(line => line !== "").map(line => new Entry(line));
	}

	#read(file) {
		const path = Path.join(this.#path, file);
		return FileSystem.existsSync(path) ? FileSystem.readFileSync(path, "utf8") : null;
	}

	#write(file, text) {
		FileSystem.writeFileSync(Path.join(this.#path, file), text);
	}

	settings(write) {
		const line = Project.#attributes;
		const word = write ? "wrote" : "would write";
		const findings = [];
		const attributes = this.#read(".gitattributes");
		const editor = this.#read(".editorconfig");
		if (attributes === null && write) this.#write(".gitattributes", `${line}\n`);
		if (editor === null && write) this.#write(".editorconfig", Project.#editor);
		if (attributes === null) findings.push(`${word} .gitattributes`);
		if (editor === null) findings.push(`${word} .editorconfig`);
		if (attributes !== null && !attributes.includes(line)) findings.push("`.gitattributes` exists without `* text=auto eol=lf`: add it by hand");
		if (editor !== null && !/end_of_line\s*=\s*lf/.test(editor)) findings.push("`.editorconfig` exists without `end_of_line = lf` under `[*]`: merge it by hand");
		for (const name of [".prettierrc", ".prettierrc.json"]) {
			const prettier = this.#read(name);
			if (prettier !== null && !/"?endOfLine"?\s*:\s*"lf"/.test(prettier)) findings.push(`\`${name}\` has no \`endOfLine: "lf"\``);
		}
		return findings;
	}

	convert(write) {
		const files = this.files.filter(entry => entry.worktree === "w/crlf").map(entry => entry.file);
		if (!write) return files;
		for (const file of files) this.#write(file, this.#read(file).replaceAll("\r\n", "\n"));
		return files;
	}

	get indexed() {
		return this.files.filter(entry => entry.index === "i/crlf").map(entry => entry.file);
	}
}
//#endregion

//#region Program
class Program {
	static #note(count, write) {
		if (count === 0) return "";
		return write ? " converted" : " (run with --write to convert)";
	}

	static main() {
		const [, , ...words] = Process.argv;
		const write = words.includes("--write");
		const project = new Project(words.find(word => !word.startsWith("--")) ?? Process.cwd());
		const settings = project.settings(write);
		const converted = project.convert(write);
		const { length } = project.indexed;
		console.log(`Settings: ${settings.length === 0 ? "ok" : ""}`);
		for (const line of settings) console.log(`  - ${line}`);
		console.log(`Working tree CRLF files: ${converted.length}${Program.#note(converted.length, write)}`);
		for (const file of converted) console.log(`  - ${file}`);
		if (length > 0) console.log(`Index CRLF files: ${length}. Fix with \`git add --renormalize .\`, a git write: only on the user's explicit ask.`);
		if (!write) console.log("\nDry run: nothing was written.");
	}
}
//#endregion

Program.main();
