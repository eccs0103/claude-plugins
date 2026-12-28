"use strict";

import "adaptive-extender/web";
import { type SectionView } from "./deck-view.js";
import { type Entry } from "./entry.js";
import { Markup } from "./markup.js";

//#region Rail
export class Rail {
	static #reach: number = 0.4;
	static #slack: number = 1.5;
	#divLinks: HTMLElement;
	#links: Map<Element, HTMLAnchorElement> = new Map();
	#visible: Set<Element> = new Set();
	#observer: IntersectionObserver | null = null;

	constructor(divLinks: HTMLElement) {
		this.#divLinks = divLinks;
	}

	fill(sections: Iterable<SectionView>): void {
		const previous = this.#links;
		const links = new Map<Element, HTMLAnchorElement>();
		const items: HTMLElement[] = [];
		for (const section of sections) {
			const { entries, rail } = section;
			if (entries.length === 0) continue;
			const divItems = Markup.create("div", "items", null);
			for (const entry of entries) {
				const { element } = entry;
				const link = previous.get(element) ?? Rail.#link(entry);
				links.set(element, link);
				divItems.append(link);
			}
			rail.querySelector(".items")?.remove();
			rail.append(divItems);
			items.push(rail);
		}
		this.#divLinks.replaceChildren(...items);
		this.#links = links;
	}

	static #link(entry: Entry): HTMLAnchorElement {
		const { element } = entry;
		const link = Markup.create("a", null, null);
		link.href = `#${element.id}`;
		Rail.#mark(link, entry);
		entry.addEventListener("answer", event => Rail.#mark(link, entry));
		return link;
	}

	static #mark(link: HTMLAnchorElement, { number, letter }: Entry): void {
		link.toggleAttribute("data-answered", letter !== null);
		link.replaceChildren(Markup.create("span", "bullet icon in-line", null), `${number}.`, Markup.create("span", "letter", letter));
	}

	static #pixels(element: Element, name: string): number {
		return parseFloat(getComputedStyle(element).getPropertyValue(name));
	}

	// Without an explicit root the margins are ignored in a cross-origin frame. The bar, the stuck title's padding and one and a half lines hide the item before a jump target, which touches the edge.
	watch(): void {
		const { body, documentElement } = document;
		const head = document.querySelector(".head");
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
