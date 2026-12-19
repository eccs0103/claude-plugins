"use strict";

import FileSystem from "node:fs/promises";
import Process from "node:process";

//#region Options table
class OptionsTable {
	static #reason = "Options are in a chat table. Show them as a page of cards (skill showing-examples), then ask in one chat line.";
	static #letter = /^\**(Now|[A-H]|\d+[A-H])\**$/;
	static #word = /option|recommend|choice/i;

	static #cells(line) {
		return line.trim().replace(/^\||\|$/g, "").split("|").map(cell => cell.trim());
	}

	static #tables(text) {
		const lines = text.split("\n");
		const tables = [];
		for (let index = 0; index + 1 < lines.length; index++) {
			if (!lines[index].trim().startsWith("|") || !/^\s*\|?[\s:|-]+\|?\s*$/.test(lines[index + 1]) || !lines[index + 1].includes("-")) continue;
			const rows = [];
			for (let next = index + 2; next < lines.length && lines[next].trim().startsWith("|"); next++) rows.push(OptionsTable.#cells(lines[next]));
			tables.push({ head: OptionsTable.#cells(lines[index]), rows });
		}
		return tables;
	}

	static #options(table) {
		const letters = table.head.filter(cell => OptionsTable.#letter.test(cell)).length;
		if (letters >= 2) return true;
		if (table.head.some(cell => OptionsTable.#word.test(cell))) return true;
		return table.rows.filter(row => OptionsTable.#letter.test(row[0] ?? "")).length >= 2;
	}

	static #prompt(entry) {
		if (entry.type !== "user" || entry.isMeta === true) return false;
		const { content } = entry.message ?? {};
		if (typeof content === "string") return true;
		return Array.isArray(content) && content.some(block => block.type === "text");
	}

	static #publish(block) {
		return block.type === "tool_use" && block.name === "Artifact" && (block.input?.action ?? "publish") === "publish";
	}

	static async #published(path) {
		const entries = (await FileSystem.readFile(path, "utf8")).split("\n").filter(line => line.trim() !== "").map(line => JSON.parse(line));
		const start = Math.max(0, entries.findLastIndex(OptionsTable.#prompt));
		return entries.slice(start).some(entry => entry.type === "assistant" && Array.isArray(entry.message?.content) && entry.message.content.some(OptionsTable.#publish));
	}

	static async run() {
		let text = "";
		for await (const chunk of Process.stdin) text += chunk;
		const input = JSON.parse(text);
		if (input.stop_hook_active === true) return;
		const reply = input.last_assistant_message ?? "";
		if (!OptionsTable.#tables(reply).some(OptionsTable.#options)) return;
		if (await OptionsTable.#published(input.transcript_path)) return;
		Process.stdout.write(JSON.stringify({ decision: "block", reason: OptionsTable.#reason }));
	}
}
//#endregion

await OptionsTable.run();
