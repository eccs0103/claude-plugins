"use strict";

import "adaptive-extender/core";

//#region Wording
export class Wording {
	static #title: Wording = new Wording(2, 8);
	static #question: Wording = new Wording(5, 12);
	static #description: Wording = new Wording(6, 16);
	#least: number;
	#most: number;

	constructor(least: number, most: number) {
		this.#least = least;
		this.#most = most;
	}

	static get title(): Wording {
		return Wording.#title;
	}

	static get question(): Wording {
		return Wording.#question;
	}

	static get description(): Wording {
		return Wording.#description;
	}

	static count(text: string | null): number {
		return text?.match(/\S+/g)?.length ?? 0;
	}

	*mistakes(name: string, text: string | null): Iterable<string> {
		const least = this.#least;
		const most = this.#most;
		const count = Wording.count(text);
		if (count < least) return yield `${name} has ${count} words: under ${least} it is only a label`;
		if (count > most) yield `${name} has ${count} words, at most ${most}: write each fact once`;
	}
}
//#endregion
