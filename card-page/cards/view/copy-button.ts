"use strict";

import "adaptive-extender/web";
import { type DeckView } from "./deck-view.js";

//#region Copy button
export class CopyButton extends EventTarget {
	static #done: string = "Copied";
	static #refused: string = "Try again";
	static #flash: number = 1500;
	#button: HTMLButtonElement;

	constructor(button: HTMLButtonElement, deck: DeckView) {
		super();
		this.#button = button;
		button.addEventListener("click", event => void this.#copy(deck));
		this.addEventListener("refresh", event => this.#count(deck));
		for (const card of deck.cards) {
			card.addEventListener("answer", event => this.refresh());
			card.addEventListener("input", event => this.refresh());
		}
		this.refresh();
	}

	#count({ open, lines }: DeckView): void {
		const button = this.#button;
		const { length } = lines;
		button.hidden = open.length === 0;
		button.disabled = length === 0;
		this.#tell(`Copy ${length} of ${open.length}`);
	}

	refresh(): void {
		this.dispatchEvent(new Event("refresh"));
	}

	#tell(word: string): void {
		this.#button.getElement(HTMLSpanElement, "span.icon + span").textContent = word;
	}

	static async #write(text: string): Promise<boolean> {
		try {
			await navigator.clipboard.writeText(text);
			return true;
		} catch {
			return false;
		}
	}

	async #copy(deck: DeckView): Promise<void> {
		const button = this.#button;
		const written = await CopyButton.#write(deck.lines.join("\n"));
		this.#tell(written ? CopyButton.#done : CopyButton.#refused);
		for (const animation of button.getAnimations()) animation.cancel();
		const flash = button.animate([{ filter: "brightness(1.5)" }, { filter: "none", offset: 0.25 }, { filter: "none" }], CopyButton.#flash);
		flash.addEventListener("finish", event => this.refresh());
	}
}
//#endregion
