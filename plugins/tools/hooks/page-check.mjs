"use strict";

import FileSystem from "node:fs/promises";
import Process from "node:process";
import { Deck } from "./check.mjs";

//#region Page check
// The template's own Deck judges the cards, so a page is never judged by code of its own.
class PageCheck {
	static #cards = /<script type="application\/json" id="cards">([\s\S]*?)<\/script>/;

	static async #pages(input) {
		const paths = [input.file_path, ...(input.files ?? []).map(file => file.path)].filter(path => typeof path === "string" && path.endsWith(".html"));
		const pages = await Promise.all(paths.map(path => FileSystem.readFile(path, "utf8")));
		return typeof input.content === "string" ? [...pages, input.content] : pages;
	}

	static #mistakes(page) {
		const match = PageCheck.#cards.exec(page);
		if (match === null) return [];
		const [, cards] = match;
		try {
			return Array.from(Deck.parse(cards).mistakes());
		} catch (reason) {
			return [`cards JSON: ${reason.message}`];
		}
	}

	static async run() {
		let text = "";
		for await (const chunk of Process.stdin) text += chunk;
		const pages = await PageCheck.#pages(JSON.parse(text).tool_input);
		const mistakes = pages.flatMap(page => [...PageCheck.#mistakes(page)]);
		if (mistakes.length === 0) return;
		const reason = `The page has ${mistakes.length} mistakes. Fix every one, then publish:\n${mistakes.map(mistake => `- ${mistake}`).join("\n")}`;
		Process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } }));
	}
}
//#endregion

await PageCheck.run();
