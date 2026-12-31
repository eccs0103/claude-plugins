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

	get solved(): boolean {
		return true;
	}

	// The time when Claude read the answer, one for all answers read together. A decision made elsewhere has none, and counts as the oldest.
	get seen(): number | null {
		return null;
	}
}
//#endregion

//#region Decision view
export class DecisionView extends Entry {
	#letter: string | null;

	constructor({ number, problem, letter, answer }: Decision) {
		const sectionCard = Markup.create("section", "card layer", null);
		super(sectionCard, "solved", number);
		this.#letter = letter;
		const spanPicked = Markup.create("span", "picked", null);
		spanPicked.append(...Markup.answer(letter ?? String.empty, answer));
		const divFold = Markup.create("div", "fold", null);
		divFold.append(Markup.create("span", "num", `${number}.`), Markup.create("span", "problem", problem), spanPicked);
		const headerCard = Markup.create("header", "head layer", null);
		headerCard.append(divFold);
		sectionCard.append(headerCard);
	}

	get letter(): string | null {
		return this.#letter;
	}
}
//#endregion
