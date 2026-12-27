"use strict";

import "adaptive-extender/web";
import { type SectionView } from "./deck-view.js";
import { type Entry } from "./entry.js";
import { Markup } from "./markup.js";

//#region Rail
export class Rail {
	static #reach: number = 0.4;
	static #slack: number = 1.5;
	#links: Map<Element, HTMLAnchorElement> = new Map();
	#visible: Set<Element> = new Set();
	#observer: IntersectionObserver | null = null;

	constructor(divLinks: HTMLElement, sections: Iterable<SectionView>) {
		for (const { name, entries } of sections) {
			const divItems = Markup.create("div", null, null);
			divItems.append(...entries.map(entry => this.#link(entry)));
			divLinks.append(Markup.create("div", "topic description", name), divItems);
		}
	}

	#link(entry: Entry): HTMLAnchorElement {
		const { element } = entry;
		const link = Markup.create("a", null, null);
		link.href = `#${element.id}`;
		Rail.#mark(link, entry);
		entry.addEventListener("answer", event => Rail.#mark(link, entry));
		this.#links.set(element, link);
		return link;
	}

	static #mark(link: HTMLAnchorElement, { number, letter }: Entry): void {
		link.replaceChildren(String(number));
		if (letter !== null) link.append(Markup.create("span", "bullet icon in-line", null), Markup.create("span", "letter", letter));
	}

	static #pixels(element: Element, name: string): number {
		return parseFloat(getComputedStyle(element).getPropertyValue(name));
	}

	// Without an explicit root the margins are ignored in a cross-origin frame. The bar, the stuck title's padding and one and a half lines hide the item before a jump target: it touches the edge or lies under the stuck Solved title.
	watch(): void {
		const { body, documentElement } = document;
		const head = document.querySelector(".head, .solved > summary");
		if (head === null) return;
		this.#observer?.disconnect();
		this.#visible.clear();
		const edge = Math.round(Rail.#slack * Rail.#pixels(body, "line-height") + Rail.#pixels(head, "padding-top") + Rail.#pixels(documentElement, "scroll-padding-top"));
		const rootMargin = `-${edge}px 0px -${100 * (1 - Rail.#reach)}% 0px`;
		const observer = new IntersectionObserver(this.#update.bind(this), { root: document, rootMargin });
		for (const element of this.#links.keys()) observer.observe(element);
		this.#observer = observer;
	}

	#update(entries: Iterable<IntersectionObserverEntry>): void {
		const visible = this.#visible;
		const links = this.#links;
		for (const { target, isIntersecting } of entries) {
			if (isIntersecting) visible.add(target);
			else visible.delete(target);
		}
		const current = links.keys().find(element => visible.has(element));
		for (const [element, link] of links) {
			const active = element === current;
			link.ariaCurrent = String(active);
			if (active) link.scrollIntoView({ block: "nearest", container: "nearest" });
		}
	}
}
//#endregion
