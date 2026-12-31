"use strict";

import "adaptive-extender/web";
import { type Memory } from "../services/memory.js";
import { type DeckView } from "./deck-view.js";
import { Markup } from "./markup.js";

//#region Progress
export class Progress {
	static #events: readonly string[] = Object.freeze(["answer", "input", "read"]);

	constructor(rail: HTMLElement, deck: DeckView, memory: Memory) {
		deck.addEventListener("arrange", event => this.#show(rail, deck, memory));
		memory.addEventListener("change", event => this.#show(rail, deck, memory));
		for (const card of deck.cards) {
			for (const name of Progress.#events) card.addEventListener(name, event => this.#show(rail, deck, memory));
		}
		this.#show(rail, deck, memory);
	}

	#show(rail: HTMLElement, { open, lines, read }: DeckView, { saved }: Memory): void {
		const divProgress = rail.getElement(HTMLElement, "div.progress");
		const spanBar = divProgress.getElement(HTMLElement, "span.bar");
		rail.toggleAttribute("data-unsaved", !saved);
		divProgress.hidden = open.length === 0;
		divProgress.toggleAttribute("data-answered", lines.length > 0);
		divProgress.toggleAttribute("data-read", read);
		spanBar.style.setProperty("--steps", String(open.length));
		spanBar.replaceChildren(...open.map(card => Progress.#step(card.line !== null)));
		const text = `${lines.length} of ${open.length} answered. ${Progress.#word(saved, read)}`;
		divProgress.title = text;
		divProgress.getElement(HTMLElement, "span.unseen").textContent = text;
	}

	static #step(answered: boolean): HTMLElement {
		const spanStep = Markup.create("span", "step", null);
		spanStep.toggleAttribute("data-answered", answered);
		return spanStep;
	}

	static #word(saved: boolean, read: boolean): string {
		if (!saved) return "Not saved: copy them into the chat";
		return read ? "Claude has read them" : "Saved for Claude";
	}
}
//#endregion
