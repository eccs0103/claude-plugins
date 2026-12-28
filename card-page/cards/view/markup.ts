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

	static name(name: string): HTMLSpanElement[] {
		return [Markup.create("span", "bullet icon in-line", null), Markup.create("span", "letter", `${name}.`)];
	}

	static answer(name: string, title: string | null): HTMLSpanElement[] {
		return [...Markup.name(name), Markup.create("span", "title", title)];
	}

	static explain(button: HTMLButtonElement, texts: readonly (string | null)[]): void {
		const hint = texts.filter(text => text !== null).join("\n");
		if (hint !== String.empty) button.dataset["hint"] = hint;
	}

	// Stands for the description of a part that is no button itself.
	static question(text: string): HTMLButtonElement {
		const buttonQuestion = Markup.button("question", null);
		buttonQuestion.ariaLabel = "Description";
		buttonQuestion.append(Markup.create("span", "icon in-line", null));
		Markup.explain(buttonQuestion, [text]);
		return buttonQuestion;
	}

	// The reader looks at this element, so the page moves around it.
	static hold(element: Element, change: VoidFunction): void {
		const { top } = element.getBoundingClientRect();
		change();
		scrollBy({ top: element.getBoundingClientRect().top - top, behavior: "instant" });
	}
}
//#endregion
