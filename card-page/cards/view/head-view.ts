"use strict";

import "adaptive-extender/web";
import { Nullable } from "adaptive-extender/web";
import { type Solution } from "../models/card.js";
import { Letter } from "../models/row.js";
import { type Choice } from "./choice.js";
import { Markup } from "./markup.js";

//#region Head view
export class HeadView extends EventTarget implements Choice {
	#letter: string;
	#title: string;
	#element: HTMLButtonElement;
	#recommended: boolean;

	constructor(letter: string, { title, idea, recommended }: Solution) {
		super();
		this.#letter = letter;
		this.#title = title ?? String.empty;
		const buttonHead = Markup.button("h", null);
		buttonHead.append(...Markup.answer(this.name, title));
		if (idea !== null) buttonHead.append(Markup.create("span", "idea description font-smaller-2", idea));
		if (recommended !== null) buttonHead.append(this.#tag(recommended));
		Markup.explain(buttonHead, [idea, Nullable.map(recommended, reason => `Recommended · ${reason}`)]);
		this.#recommended = recommended !== null;
		buttonHead.ariaPressed = "false";
		buttonHead.addEventListener("click", event => this.dispatchEvent(new Event("press")));
		this.#element = buttonHead;
	}

	#tag(reason: string): HTMLSpanElement {
		const spanTag = Markup.create("span", "tag highlight font-smaller-2", "Recommended");
		spanTag.append(Markup.create("span", "reason", reason));
		return spanTag;
	}

	get element(): HTMLElement {
		return this.#element;
	}

	get letter(): string {
		return this.#letter;
	}

	get name(): string {
		const letter = this.#letter;
		return letter === Letter.now ? "Now" : letter;
	}

	get title(): string {
		return this.#title;
	}

	get text(): string {
		return `${this.name} · ${this.#title}`;
	}

	get recommended(): boolean {
		return this.#recommended;
	}

	set chosen(value: boolean) {
		this.#element.ariaPressed = String(value);
	}

	set locked(value: boolean) {
		const button = this.#element;
		button.ariaReadOnly = String(value);
		button.tabIndex = value ? -1 : 0;
	}
}
//#endregion
