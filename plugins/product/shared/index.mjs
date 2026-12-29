"use strict";

//#region Decision
export class Decision {
	static #open = Object.freeze(["rejected", "proposed"]);
	#number;
	#date;
	#title;
	#status;

	constructor(number, date, title, status) {
		this.#number = number;
		this.#date = date;
		this.#title = title;
		this.#status = status;
	}

	get number() {
		return this.#number;
	}

	get date() {
		return this.#date;
	}

	get title() {
		return this.#title;
	}

	get status() {
		return this.#status;
	}

	get accepted() {
		return this.#status === "accepted";
	}

	get open() {
		return Decision.#open.includes(this.#status);
	}

	line(status) {
		const head = `- ${this.#number} ${this.#title}`;
		if (!status) return head;
		return `${head} (${this.#status})`;
	}
}
//#endregion

//#region Index
export class Index {
	static #latest = 2;
	#text;

	constructor(text) {
		this.#text = text;
	}

	get format() {
		const match = this.#text.match(/^---\n(?:.*\n)*?format: (\d+)\n(?:.*\n)*?---\n/);
		if (match === null) return 1;
		const [, format] = match;
		return Number(format);
	}

	get outdated() {
		return this.format < Index.#latest;
	}

	get decisions() {
		return this.#text.split("\n").filter(line => /^\|\s*\[\d{4}\]/.test(line)).map(Index.#row);
	}

	static #row(line) {
		const [, number, date, title, status] = line.split(/(?<!\\)\|/).map(cell => cell.trim().replaceAll("\\|", "|"));
		return new Decision(number.slice(1, 5), date, title, status.replace(/\[(\d{4})\]\([^)]*\)/g, "$1"));
	}
}
//#endregion
