"use strict";

import "adaptive-extender/web";
import { type Decision } from "../models/deck.js";
import { Markup } from "./markup.js";

//#region Entry
export class Entry extends EventTarget {
	#element: HTMLElement;
	#number: number;

	constructor(element: HTMLElement, name: string, number: number) {
		super();
		if (new.target === Entry) throw new TypeError("Unable to create an instance of an abstract class");
		element.id = `${name}-${number}`;
		this.#element = element;
		this.#number = number;
	}

	get element(): HTMLElement {
		return this.#element;
	}

	get number(): number {
		return this.#number;
	}

	get letter(): string | null {
		return null;
	}
}
//#endregion

//#region Decision view
export class DecisionView extends Entry {
	constructor({ number, problem, letter, answer }: Decision) {
		const divLine = Markup.create("div", "line", null);
		super(divLine, "solved", number);
		const spanPicked = Markup.create("span", "picked", null);
		spanPicked.append(...Markup.answer(letter ?? String.empty, answer));
		divLine.append(Markup.create("span", "num", String(number)), Markup.create("span", "problem", problem), spanPicked);
	}
}
//#endregion
