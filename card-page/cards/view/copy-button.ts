"use strict";

import "adaptive-extender/web";
import { type DeckView } from "./deck-view.js";

//#region Copy button
export class CopyButton {
	static #ready: string = "Copy";
	static #done: string = "Copied";
	static #refused: string = "Try again";
	static #flash: number = 1500;
	#button: HTMLButtonElement;

	constructor(button: HTMLButtonElement, deck: DeckView) {
		this.#button = button;
		button.addEventListener("click", event => void this.#copy(deck));
		for (const card of deck.cards) card.addEventListener("answer", event => this.#tell(CopyButton.#ready));
	}

	#tell(word: string): void {
		this.#button.getElement(HTMLSpanElement, "span.word").textContent = word;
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
		const written = await CopyButton.#write(deck.text);
		this.#tell(written ? CopyButton.#done : CopyButton.#refused);
		for (const animation of button.getAnimations()) animation.cancel();
		const flash = button.animate([{ filter: "brightness(1.5)" }, { filter: "none", offset: 0.25 }, { filter: "none" }], CopyButton.#flash);
		flash.addEventListener("finish", event => this.#tell(CopyButton.#ready));
	}
}
//#endregion
