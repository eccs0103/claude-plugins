"use strict";

import "adaptive-extender/web";
import { type SettingsService } from "../services/settings-service.js";
import { type DeckView } from "./deck-view.js";
import { type Entry } from "./entry.js";
import { Markup } from "./markup.js";

//#region Rail
export class Rail {
	static #reach: number = 0.4;
	static #slack: number = 1.5;
	#links: Map<Element, HTMLAnchorElement> = new Map();
	#visible: Set<Element> = new Set();
	#observer: IntersectionObserver | null = null;

	constructor(divLinks: HTMLElement, deck: DeckView, settings: SettingsService) {
		deck.addEventListener("arrange", event => this.#fill(divLinks, deck));
		matchMedia("(orientation: portrait)").addEventListener("change", event => this.#watch());
		settings.addEventListener("change", event => this.#watch());
		this.#fill(divLinks, deck);
	}

	#fill(divLinks: HTMLElement, { sections }: DeckView): void {
		const previous = this.#links;
		const links = new Map<Element, HTMLAnchorElement>();
		const items: HTMLElement[] = [];
		for (const section of sections) {
			const { entries, rail } = section;
			if (entries.length === 0) continue;
			const divItems = Markup.create("div", "items", null);
			for (const entry of entries) {
				const { element } = entry;
				const aLink = previous.get(element) ?? Rail.#link(entry);
				links.set(element, aLink);
				divItems.append(aLink);
			}
			rail.querySelector(".items")?.remove();
			rail.append(divItems);
			items.push(rail);
		}
		divLinks.replaceChildren(...items);
		this.#links = links;
		this.#watch();
	}

	static #link(entry: Entry): HTMLAnchorElement {
		const { element } = entry;
		const aLink = Markup.create("a", null, null);
		aLink.href = `#${element.id}`;
		Rail.#mark(aLink, entry);
		entry.addEventListener("answer", event => Rail.#mark(aLink, entry));
		return aLink;
	}

	static #mark(aLink: HTMLAnchorElement, { number, letter }: Entry): void {
		aLink.toggleAttribute("data-answered", letter !== null);
		aLink.replaceChildren(Markup.create("span", "bullet icon in-line", null), `${number}.`, Markup.create("span", "letter", letter));
	}

	static #pixels(element: Element, name: string): number {
		return parseFloat(getComputedStyle(element).getPropertyValue(name));
	}

	// Without an explicit root the margins are ignored in a cross-origin frame. The bar, the stuck title's padding and one and a half lines hide the item before a jump target, which touches the edge.
	#watch(): void {
		const { body, documentElement } = document;
		const headerCard = document.querySelector(".head");
		if (headerCard === null) return;
		this.#observer?.disconnect();
		this.#visible.clear();
		const edge = Math.round(Rail.#slack * Rail.#pixels(body, "line-height") + Rail.#pixels(headerCard, "padding-top") + Rail.#pixels(documentElement, "scroll-padding-top"));
		const rootMargin = `-${edge}px 0px -${100 * (1 - Rail.#reach)}% 0px`;
		const observer = new IntersectionObserver(this.#update.bind(this), { root: document, rootMargin });
		for (const element of this.#links.keys()) observer.observe(element);
		this.#observer = observer;
	}

	#update(entries: Iterable<IntersectionObserverEntry>): void {
		const visible = this.#visible;
		const links = this.#links;
		for (const { target, isIntersecting } of entries) visible.toggle(target, isIntersecting);
		const current = links.keys().find(element => visible.has(element));
		for (const [element, aLink] of links) {
			const active = element === current;
			aLink.ariaCurrent = String(active);
			if (active) Markup.reveal(aLink, "nearest");
		}
	}
}
//#endregion
