"use strict";

import ChildProcess from "node:child_process";
import FileSystem from "node:fs";
import Path from "node:path";
import Process from "node:process";
import Timers from "node:timers/promises";

//#region Driver
class Driver {
	static #skipped: ReadonlySet<string> = new Set(["node_modules", ".git", "src", "docs", "environment"]);
	static #limit: number = 120_000;
	#folder: string;

	constructor(folder: string) {
		this.#folder = folder;
	}

	static #keep(source: string): boolean {
		return !Driver.#skipped.has(Path.basename(source));
	}

	#prepare(extension: string | null): string[] {
		const folder = this.#folder;
		const driver = Path.join(folder, "driver");
		FileSystem.cpSync(Path.join(import.meta.dirname, "driver"), driver, { recursive: true });
		FileSystem.copyFileSync(Path.join(folder, "check.js"), Path.join(driver, "check.js"));
		if (extension === null) return [driver];
		const copy = Path.join(folder, "extension");
		FileSystem.cpSync(extension, copy, { recursive: true, filter: Driver.#keep });
		return [driver, copy];
	}

	#findProgram(): string {
		const found = ChildProcess.execFileSync("where.exe", ["code"], { encoding: "utf8" });
		const script = found.split(/\r?\n/).find(path => path.endsWith(".cmd"));
		if (script === undefined) throw new ReferenceError("The code command is not on PATH");
		return Path.join(Path.dirname(script), "..", "Code.exe");
	}

	async run(extension: string | null): Promise<string> {
		const paths = this.#prepare(extension);
		const result = Path.join(this.#folder, "driver", "result.json");
		const options = paths.map(path => `--extensionDevelopmentPath=${path}`);
		ChildProcess.spawn(this.#findProgram(), ["--new-window", ...options], { detached: true, stdio: "ignore" }).unref();
		const end = Date.now() + Driver.#limit;
		while (!FileSystem.existsSync(result)) {
			if (Date.now() > end) throw new Error("The check gave no result. Look at the window, and close it by hand only if it is the check's own");
			await Timers.setTimeout(250);
		}
		return FileSystem.readFileSync(result, "utf8");
	}

	static async main(): Promise<void> {
		const [, , folder, extension = null] = Process.argv;
		if (folder === undefined) throw new TypeError("Usage: drive.ts <folder with check.js> [extension folder]");
		console.log(await new Driver(Path.resolve(folder)).run(extension));
	}
}
//#endregion

await Driver.main();
