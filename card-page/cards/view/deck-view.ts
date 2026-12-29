"use strict";

import "adaptive-extender/web";
import { type Deck } from "../models/deck.js";
import { type SettingsService } from "../services/settings-service.js";
import { CardView } from "./card-view.js";
import { DecisionView, type Entry } from "./entry.js";
import { Markup } from "./markup.js";

//#region Section view
class SectionView {
	#entries: readonly Entry[] = [];
	#element: HTMLElement;
	#rail: HTMLElement;

	constructor(element: HTMLElement, rail: HTMLElement) {
		this.#element = element;
		this.#rail = rail;
	}

	get entries(): readonly Entry[] {
		return this.#entries;
	}

	// Only an entry out of its place moves: a moved one loses its scroll position.
	set entries(entries: readonly Entry[]) {
		const section = this.#element;
		for (const { element } of this.#entries) {
			if (element.parentElement === section && !entries.some(entry => entry.element === element)) element.remove();
		}
		let next: Element | null = null;
		for (const { element } of entries.toReversed()) {
			if (element.parentElement !== section || element.nextElementSibling !== next) section.insertBefore(element, next);
			next = element;
		}
		section.hidden = entries.length === 0;
		this.#entries = entries;
	}

	get element(): HTMLElement {
		return this.#element;
	}

	get rail(): HTMLElement {
		return this.#rail;
	}
}
//#endregion

//#region Topic view
class TopicView extends SectionView {
	constructor(name: string) {
		const sectionGroup = Markup.create("section", "group", null);
		sectionGroup.ariaLabel = name;
		const divRail = Markup.create("div", "part", null);
		divRail.append(Markup.create("div", "topic description", name));
		super(sectionGroup, divRail);
	}
}
//#endregion

//#region Round view
class RoundView extends SectionView {
	constructor(number: number) {
		const name = `Round ${number}`;
		const detailsGroup = RoundView.#fold("group solved", name);
		const detailsRail = RoundView.#fold("part", name);
		detailsGroup.addEventListener("toggle", event => detailsRail.open = detailsGroup.open);
		detailsRail.addEventListener("toggle", event => detailsGroup.open = detailsRail.open);
		super(detailsGroup, detailsRail);
	}

	static #fold(classes: string, name: string): HTMLDetailsElement {
		const detailsFold = Markup.create("details", classes, null);
		detailsFold.append(Markup.create("summary", "description font-smaller-2", name));
		return detailsFold;
	}
}
//#endregion

//#region Deck view
export class DeckView extends EventTarget {
	#cards: readonly CardView[];
	#topics: ReadonlyMap<TopicView, readonly CardView[]>;
	#decisions: readonly DecisionView[];
	#rounds: ReadonlyMap<number | null, RoundView> = new Map();

	constructor(main: HTMLElement, { topics, solved }: Deck, settings: SettingsService) {
		super();
		const sections = new Map<TopicView, readonly CardView[]>();
		for (const { name, cards } of topics) sections.set(new TopicView(name), cards.map(card => new CardView(card, settings)));
		const cards = Array.from(sections.values()).flat();
		for (const card of cards) card.addEventListener("reopen", event => this.#reopen(card));
		this.#cards = cards;
		this.#topics = sections;
		this.#decisions = solved.map(decision => new DecisionView(decision));
		this.addEventListener("arrange", event => main.append(...this.sections.map(section => section.element).filter(element => !element.isConnected)));
		this.#arrange();
	}

	#arrange(): void {
		for (const [topic, cards] of this.#topics) topic.entries = cards.filter(card => !card.solved);
		const { solved } = this;
		for (const [seen, round] of this.#rounds) round.entries = solved.filter(entry => entry.seen === seen);
		this.dispatchEvent(new Event("arrange"));
	}

	#reopen(card: CardView): void {
		this.#arrange();
		card.element.scrollIntoView({ block: "start", behavior: "instant" });
	}

	get cards(): readonly CardView[] {
		return this.#cards;
	}

	get solved(): readonly Entry[] {
		const solved: readonly Entry[] = [...this.#decisions, ...this.#cards.filter(card => card.solved)];
		return solved.toSorted((entry, entry2) => entry.number - entry2.number);
	}

	get sections(): readonly SectionView[] {
		return [...this.#topics.keys(), ...Array.from(this.#rounds.values()).reverse()];
	}

	get open(): readonly CardView[] {
		return this.#cards.filter(card => !card.solved);
	}

	get lines(): readonly string[] {
		return this.open.map(card => card.line).filter(line => line !== null);
	}

	// Runs once, when the page opens, so no question moves under the reader's eyes.
	settle(): void {
		for (const card of this.#cards) card.settle();
		const times = Array.from(new Set(this.solved.map(entry => entry.seen))).sort((seen, seen2) => (seen ?? -Infinity) - (seen2 ?? -Infinity));
		const rounds = new Map<number | null, RoundView>();
		for (const seen of times) rounds.set(seen, new RoundView(rounds.size + 1));
		this.#rounds = rounds;
		this.#arrange();
	}

	static report(main: HTMLElement, mistakes: readonly string[]): void {
		if (mistakes.length === 0) return;
		const asideCheck = Markup.create("aside", "check", null);
		asideCheck.role = "alert";
		const ulMistakes = Markup.create("ul", null, null);
		ulMistakes.append(...mistakes.map(mistake => Markup.create("li", null, mistake)));
		asideCheck.append(Markup.create("b", null, `Mistakes on this page: ${mistakes.length}`), ulMistakes);
		main.prepend(asideCheck);
	}
}
//#endregion
