"use strict";

import "adaptive-extender/web";

declare global {
	interface ScrollIntoViewOptions {
		container?: "all" | "nearest";
	}
}

//#region Markup
export class Markup {
	static create<K extends keyof HTMLElementTagNameMap>(tag: K, classes: string | null, text: string | null): HTMLElementTagNameMap[K] {
		const element = document.createElement(tag);
		if (classes !== null) element.className = classes;
		if (text !== null) element.textContent = text;
		return element;
	}

	static button(classes: string | null, text: string | null): HTMLButtonElement {
		const button = Markup.create("button", classes, text);
		button.type = "button";
		return button;
	}

	static answer(letter: string, title: string | null): HTMLSpanElement[] {
		return [Markup.create("span", "bullet icon in-line", null), Markup.create("span", "letter", letter), Markup.create("span", "title", title)];
	}

	static name(letter: string): string {
		return letter === "now" ? "Now" : letter;
	}

	// The reader looks at this element, so the page moves around it.
	static hold(element: Element, change: VoidFunction): void {
		const { top } = element.getBoundingClientRect();
		change();
		scrollBy({ top: element.getBoundingClientRect().top - top, behavior: "instant" });
	}
}
//#endregion
