"use strict";

import "adaptive-extender/web";
import { Visibility } from "../models/settings.js";
import { type SettingsService } from "../services/settings-service.js";

declare global {
	export interface InterestEvent extends Event {
		source: Element;
	}

	export interface HTMLElementEventMap {
		"interest": InterestEvent;
	}
}

//#region Hint view
export class HintView {
	constructor(element: HTMLElement, settings: SettingsService) {
		element.addEventListener("interest", event => this.#fill(element, event.source));
		// A press can close the card, and the browser leaves the bubble of a hidden button on the screen.
		document.addEventListener("click", event => element.hidePopover());
		settings.addEventListener("change", event => this.#connect(element, settings));
		this.#connect(element, settings);
	}

	static get supported(): boolean {
		return "interestForElement" in HTMLButtonElement.prototype;
	}

	#fill(element: HTMLElement, source: Element): void {
		if (source instanceof HTMLElement) element.textContent = source.dataset["hint"] ?? String.empty;
	}

	#connect({ id }: HTMLElement, { content }: SettingsService): void {
		for (const button of document.getElements(HTMLButtonElement, "button[data-hint]")) {
			if (content.describe === Visibility.hover) button.setAttribute("interestfor", id);
			else button.removeAttribute("interestfor");
		}
	}
}
//#endregion
