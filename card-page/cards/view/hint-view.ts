"use strict";

import "adaptive-extender/web";
import { Visibility } from "../models/settings.js";
import { type SettingsService } from "../services/settings-service.js";

declare global {
	interface InterestEvent extends Event {
		source: Element;
	}

	interface HTMLElementEventMap {
		"interest": InterestEvent;
	}
}

//#region Hint view
// One bubble for every button with a description, while Descriptions is On hover: the browser opens, places and closes it.
export class HintView {
	#element: HTMLElement;

	constructor(element: HTMLElement, settings: SettingsService) {
		this.#element = element;
		element.addEventListener("interest", event => this.#fill(event.source));
		// A press can close the card, and the browser leaves the bubble of a hidden button on the screen.
		document.addEventListener("click", event => element.hidePopover());
		settings.addEventListener("change", event => this.#connect(settings));
		this.#connect(settings);
	}

	static get supported(): boolean {
		return "interestForElement" in HTMLButtonElement.prototype;
	}

	#fill(source: Element): void {
		if (source instanceof HTMLElement) this.#element.textContent = source.dataset["hint"] ?? String.empty;
	}

	#connect({ settings }: SettingsService): void {
		const { id } = this.#element;
		for (const button of document.querySelectorAll("button[data-hint]")) {
			if (settings.describe === Visibility.hover) button.setAttribute("interestfor", id);
			else button.removeAttribute("interestfor");
		}
	}
}
//#endregion
