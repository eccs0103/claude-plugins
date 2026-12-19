"use strict";

import Process from "node:child_process";
import FileSystem from "node:fs";
import Path from "node:path";

class Driver {
	static #skipped: ReadonlySet<string> = new Set(["node_modules", ".git", "src", "docs", "environment"]);
	static #limit: number = 120_000;

	#folder: string;

	constructor(folder: string) {
		this.#folder = folder;
	}

	#prepare(extension: string | undefined): string[] {
		const folder = this.#folder;
		const driver = Path.join(folder, "driver");
		FileSystem.cpSync(Path.join(import.meta.dirname, "driver"), driver, { recursive: true });
		FileSystem.copyFileSync(Path.join(folder, "check.js"), Path.join(driver, "check.js"));
		if (extension === undefined) return [driver];
		const copy = Path.join(folder, "extension");
		FileSystem.cpSync(extension, copy, { recursive: true, filter: source => !Driver.#skipped.has(Path.basename(source)) });
		return [driver, copy];
	}

	#findProgram(): string {
		const found = Process.execFileSync("where.exe", ["code"], { encoding: "utf8" });
		const script = found.split(/\r?\n/).find(path => path.endsWith(".cmd"));
		if (script === undefined) throw new ReferenceError("The code command is not on PATH");
		return Path.join(Path.dirname(script), "..", "Code.exe");
	}

	async run(extension: string | undefined): Promise<string> {
		const paths = this.#prepare(extension);
		const result = Path.join(this.#folder, "driver", "result.json");
		const options = paths.map(path => `--extensionDevelopmentPath=${path}`);
		Process.spawn(this.#findProgram(), ["--new-window", ...options], { detached: true, stdio: "ignore" }).unref();
		const end = Date.now() + Driver.#limit;
		while (!FileSystem.existsSync(result)) {
			if (Date.now() > end) throw new Error("The check gave no result. Look at the window, and close it by hand only if it is the check's own");
			await new Promise(resolve => setTimeout(resolve, 250));
		}
		return FileSystem.readFileSync(result, "utf8");
	}

	static async main(): Promise<void> {
		const [, , folder, extension] = process.argv;
		if (folder === undefined) throw new TypeError("Usage: drive.ts <folder with check.js> [extension folder]");
		console.log(await new Driver(Path.resolve(folder)).run(extension));
	}
}

await Driver.main();
