"use strict";

import "adaptive-extender/web";
import { type DeckView } from "./deck-view.js";

//#region Copy button
export class CopyButton {
	static #done: string = "Copied";
	static #refused: string = "Try again";
	static #flash: number = 1500;

	constructor(button: HTMLButtonElement, deck: DeckView) {
		button.addEventListener("click", event => void this.#copy(button, deck));
		deck.addEventListener("arrange", event => this.#count(button, deck));
		for (const card of deck.cards) {
			card.addEventListener("answer", event => this.#count(button, deck));
			card.addEventListener("input", event => this.#count(button, deck));
		}
		this.#count(button, deck);
	}

	#count(button: HTMLButtonElement, { open, lines }: DeckView): void {
		const { length } = lines;
		button.hidden = open.length === 0;
		button.disabled = length === 0;
		this.#tell(button, `Copy ${length} of ${open.length}`);
	}

	#tell(button: HTMLButtonElement, word: string): void {
		button.getElement(HTMLSpanElement, "span.icon + span").textContent = word;
	}

	static async #write(text: string): Promise<boolean> {
		try {
			await navigator.clipboard.writeText(text);
			return true;
		} catch {
			return false;
		}
	}

	async #copy(button: HTMLButtonElement, deck: DeckView): Promise<void> {
		const written = await CopyButton.#write(deck.lines.join("\n"));
		this.#tell(button, written ? CopyButton.#done : CopyButton.#refused);
		for (const animation of button.getAnimations()) animation.cancel();
		const flash = button.animate([{ filter: "brightness(1.5)" }, { filter: "none", offset: 0.25 }, { filter: "none" }], CopyButton.#flash);
		flash.addEventListener("finish", event => this.#count(button, deck));
	}
}
//#endregion
