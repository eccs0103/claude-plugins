"use strict";

import Process from "node:process";

//#region Read mark
class Seen {
	constructor(seen) {
		this.seen = seen;
	}
}

class Merge {
	constructor(path, version, data) {
		this.op = "merge";
		this.path = path;
		this.ifVersion = version;
		this.data = data;
	}
}

// The page moves an answered question to the solved ones only after this mark, so the reminder comes together with the answers.
class ReadMark {
	static #collection = "answers";

	static #text(response) {
		if (typeof response === "string") return response;
		if (Array.isArray(response)) return response.map(ReadMark.#text).join("\n");
		return ReadMark.#text(response?.text ?? response?.content ?? "");
	}

	static *#documents(text) {
		for (const line of text.split("\n")) {
			if (!line.startsWith("{\"data\":")) continue;
			try {
				yield JSON.parse(line);
			} catch {
				continue;
			}
		}
	}

	static #unread({ data }) {
		if (!Array.isArray(data?.columns) || Number.isFinite(data.seen)) return false;
		return data.answer !== null || data.note.trim() !== "";
	}

	static async run() {
		let text = "";
		for await (const chunk of Process.stdin) text += chunk;
		const { tool_name: name, tool_input: input, tool_response: response } = JSON.parse(text);
		const collection = ReadMark.#collection;
		if (input.collection !== collection) return;
		const seen = new Seen(Date.now());
		const ops = Array.from(ReadMark.#documents(ReadMark.#text(response))).filter(ReadMark.#unread).map(({ id, version }) => new Merge(`${collection}/${id}`, version, seen));
		if (ops.length === 0) return;
		const additionalContext = `You have now read ${ops.length} new answers or notes of an example page. Mark them as read before anything else, so the page folds the answered questions into one new round and clears the plain notes. One call of ${name.replace(/[^_]+$/, "write")} with slug "${input.slug}" and these ops:\n${JSON.stringify(ops)}\nWhen it is refused, the user has changed an answer meanwhile: read the answers again.`;
		Process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext } }));
	}
}
//#endregion

await ReadMark.run();
