"use strict";

import FileSystem from "node:fs/promises";
import Process from "node:process";

//#region Shown example
class ShownExample {
	static #letter = /^\**(Now|[A-H]|\d+[A-H])\**$/;
	static #word = /option|recommend|choice/i;
	static #publisher = /^Artifact$|^mcp__.*artifacts__(publish_files|publish_version|edit_version)$/;
	static #shells = Object.freeze(["bash", "sh", "shell", "powershell", "text"]);
	static #plan = /plan-for-review\.md$/;
	static #link = /https:\/\/claude\.ai\/(code\/)?artifact\//;

	static #cells(line) {
		return line.trim().replace(/^\||\|$/g, "").split("|").map(cell => cell.trim());
	}

	static #tables(text) {
		const lines = text.split("\n");
		const tables = [];
		for (let index = 0; index + 1 < lines.length; index++) {
			if (!lines[index].trim().startsWith("|") || !/^\s*\|?[\s:|-]+\|?\s*$/.test(lines[index + 1]) || !lines[index + 1].includes("-")) continue;
			const rows = [];
			for (let next = index + 2; next < lines.length && lines[next].trim().startsWith("|"); next++) rows.push(ShownExample.#cells(lines[next]));
			tables.push({ head: ShownExample.#cells(lines[index]), rows });
		}
		return tables;
	}

	static #options(table) {
		const letters = table.head.filter(cell => ShownExample.#letter.test(cell)).length;
		if (letters >= 2) return true;
		if (table.head.some(cell => ShownExample.#word.test(cell))) return true;
		return table.rows.filter(row => ShownExample.#letter.test(row[0] ?? "")).length >= 2;
	}

	static #code(text) {
		return [...text.matchAll(/^\s*```([\w#+-]+)[^\n]*\n([\s\S]*?)^\s*```/gm)].some(([, language, body]) => !ShownExample.#shells.includes(language) && body.trim().split("\n").length > 3);
	}

	static reply(text) {
		if (ShownExample.#tables(text).some(ShownExample.#options)) return "The reply holds a table of options.";
		if (ShownExample.#code(text)) return "The reply holds an example (a code block over 3 lines).";
		return null;
	}

	static plan(text) {
		const lines = text.split("\n").filter(line => line.trim() !== "").length;
		if (lines > 12) return `The plan has ${lines} lines, the most is 12.`;
		if (text.includes("```") || ShownExample.#tables(text).length > 0) return "The plan holds code or a table.";
		if (!ShownExample.#link.test(text)) return "The plan has no link to a page.";
		return null;
	}

	static #prompt(entry) {
		if (entry.type !== "user" || entry.isMeta === true) return false;
		const { content } = entry.message ?? {};
		if (typeof content === "string") return true;
		return Array.isArray(content) && content.some(block => block.type === "text");
	}

	static #publish(block) {
		return block.type === "tool_use" && ShownExample.#publisher.test(block.name) && (block.input?.action ?? "publish") === "publish";
	}

	static async #published(path) {
		const entries = (await FileSystem.readFile(path, "utf8")).split("\n").filter(line => line.trim() !== "").map(line => JSON.parse(line));
		const start = Math.max(0, entries.findLastIndex(ShownExample.#prompt));
		return entries.slice(start).some(entry => entry.type === "assistant" && Array.isArray(entry.message?.content) && entry.message.content.some(ShownExample.#publish));
	}

	static async #judge(input) {
		if (input.hook_event_name === "PostToolUse") return ShownExample.#plan.test(input.tool_input.file_path) ? ShownExample.plan(await FileSystem.readFile(input.tool_input.file_path, "utf8")) : null;
		if (input.stop_hook_active === true) return null;
		const reason = ShownExample.reply(input.last_assistant_message ?? "");
		return reason === null || await ShownExample.#published(input.transcript_path) ? null : reason;
	}

	static async run() {
		let text = "";
		for await (const chunk of Process.stdin) text += chunk;
		const reason = await ShownExample.#judge(JSON.parse(text));
		if (reason === null) return;
		Process.stdout.write(JSON.stringify({ decision: "block", reason: `${reason} Put it on a page of cards (skill showing-examples), then give its link and a short summary.` }));
	}
}
//#endregion

await ShownExample.run();
