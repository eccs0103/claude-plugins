"use strict";

import FileSystem from "node:fs/promises";
import Path from "node:path";
import Process from "node:process";
import URLUtilities from "node:url";
import VirtualMachine from "node:vm";

//#region Page check
class PageCheck {
	static #root = Path.dirname(Path.dirname(URLUtilities.fileURLToPath(import.meta.url)));
	static #cards = /<script type="application\/json" id="cards">([\s\S]*?)<\/script>/;

	// The template's own Row and Check judge the cards, so a page is never judged by code of its own.
	static async #judge() {
		const page = await FileSystem.readFile(Path.join(PageCheck.#root, "skills", "showing-examples", "card-page.html"), "utf8");
		const start = page.indexOf("class Row {");
		const end = page.indexOf("class Renderer {");
		if (start < 0 || end < start) throw new ReferenceError("Row and Check are missing in card-page.html");
		return VirtualMachine.runInNewContext(`${page.slice(start, end)}; Check`);
	}

	static async #pages(input) {
		const paths = [input.file_path, ...(input.files ?? []).map(file => file.path)].filter(path => typeof path === "string" && path.endsWith(".html"));
		const pages = await Promise.all(paths.map(path => FileSystem.readFile(path, "utf8")));
		return typeof input.content === "string" ? [...pages, input.content] : pages;
	}

	static #mistakes(judge, page) {
		const match = PageCheck.#cards.exec(page);
		if (match === null) return [];
		const [, cards] = match;
		try {
			return judge.deck(JSON.parse(cards));
		} catch (error) {
			return [`cards JSON: ${error.message}`];
		}
	}

	static async run() {
		let text = "";
		for await (const chunk of Process.stdin) text += chunk;
		const judge = await PageCheck.#judge();
		const pages = await PageCheck.#pages(JSON.parse(text).tool_input);
		const mistakes = pages.flatMap(page => [...PageCheck.#mistakes(judge, page)]);
		if (mistakes.length === 0) return;
		const reason = `The page has ${mistakes.length} mistakes. Fix every one, then publish:\n${mistakes.map(mistake => `- ${mistake}`).join("\n")}`;
		Process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } }));
	}
}
//#endregion

await PageCheck.run();
