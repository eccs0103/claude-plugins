"use strict";

import "adaptive-extender/web";
import { type Solution } from "../models/card.js";
import { Visibility, type Settings } from "../models/settings.js";
import { Markup } from "./markup.js";

//#region Head view
export class HeadView extends EventTarget {
	#letter: string;
	#title: string;
	#element: HTMLDivElement;
	#divIdea: HTMLDivElement | null = null;
	#spanReason: HTMLSpanElement | null = null;

	constructor(letter: string, { title, idea, recommended }: Solution) {
		super();
		this.#letter = letter;
		this.#title = title ?? String.empty;
		const divHead = Markup.create("div", "h", null);
		divHead.dataset["case"] = letter;
		divHead.append(...Markup.answer(this.name, title));
		if (idea !== null) divHead.append(this.#divIdea = Markup.create("div", "idea description font-smaller-2", idea));
		if (recommended !== null) divHead.append(this.#tag(recommended));
		divHead.tabIndex = 0;
		divHead.role = "button";
		divHead.ariaPressed = "false";
		divHead.addEventListener("click", event => this.dispatchEvent(new Event("press")));
		divHead.addEventListener("keydown", event => this.#press(event));
		this.#element = divHead;
	}

	#tag(reason: string): HTMLDivElement {
		const divTag = Markup.create("div", "tag highlight font-smaller-2", "Recommended");
		const spanReason = Markup.create("span", "reason", reason);
		divTag.append(spanReason);
		this.#spanReason = spanReason;
		return divTag;
	}

	#press(event: KeyboardEvent): void {
		if (event.key !== "Enter" && event.key !== " ") return;
		event.preventDefault();
		this.dispatchEvent(new Event("press"));
	}

	get element(): HTMLDivElement {
		return this.#element;
	}

	get letter(): string {
		return this.#letter;
	}

	get name(): string {
		return Markup.name(this.#letter);
	}

	get title(): string {
		return this.#title;
	}

	get text(): string {
		return `${this.name} · ${this.#title}`;
	}

	get recommended(): boolean {
		return this.#spanReason !== null;
	}

	set chosen(value: boolean) {
		this.#element.ariaPressed = String(value);
	}

	static #tooltip(host: HTMLElement, source: HTMLElement | null, mode: Visibility): void {
		if (source === null || mode !== Visibility.hover) return host.removeAttribute("title");
		host.title = source.textContent;
	}

	explain({ describe, why }: Settings): void {
		HeadView.#tooltip(this.#element, this.#divIdea, describe);
		const spanReason = this.#spanReason;
		const parent = spanReason?.parentElement ?? null;
		if (parent !== null) HeadView.#tooltip(parent, spanReason, why);
	}
}
//#endregion
