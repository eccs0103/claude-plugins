"use strict";

import "adaptive-extender/web";
import { type CardView } from "./card-view.js";

//#region Reopen dialog
export class ReopenDialog {
	constructor(dialog: HTMLDialogElement, cards: Iterable<CardView>) {
		for (const card of cards) card.addEventListener("ask", event => this.#ask(dialog, card));
	}

	#ask(dialog: HTMLDialogElement, card: CardView): void {
		dialog.getElement(HTMLSpanElement, "span#reopen-number").textContent = String(card.number);
		dialog.returnValue = String.empty;
		dialog.addEventListener("close", event => this.#close(dialog, card), { once: true });
		dialog.showModal();
	}

	#close(dialog: HTMLDialogElement, card: CardView): void {
		if (dialog.returnValue === "reopen") card.reopen();
	}
}
//#endregion
