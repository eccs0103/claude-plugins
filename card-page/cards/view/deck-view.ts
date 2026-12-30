"use strict";

import "adaptive-extender/web";
import { type Deck } from "../models/deck.js";
import { type SettingsService } from "../services/settings-service.js";
import { CardView } from "./card-view.js";
import { DecisionView, type Entry } from "./entry.js";
import { Markup } from "./markup.js";

//#region Topic view
interface EntryFilter {
	(entry: Entry): boolean;
}

class TopicEntries {
	name: string | null;
	entries: readonly Entry[];

	constructor(name: string | null, entries: readonly Entry[]) {
		this.name = name;
		this.entries = entries;
	}
}

class TopicView {
	#entries: readonly Entry[] = [];
	#candidates: readonly Entry[];
	#element: HTMLElement;
	#rail: HTMLElement;

	constructor({ name, entries }: TopicEntries) {
		this.#candidates = entries;
		const sectionGroup = Markup.create("section", "group", null);
		sectionGroup.ariaLabel = name;
		this.#element = sectionGroup;
		const divRail = Markup.create("div", "part", null);
		if (name !== null) divRail.append(Markup.create("div", "topic description", name));
		this.#rail = divRail;
	}

	// Only an entry out of its place moves: a moved one loses its scroll position.
	arrange(holds: EntryFilter): void {
		const section = this.#element;
		const entries = this.#candidates.filter(holds);
		for (const { element } of this.#entries) {
			if (element.parentElement === section && !entries.some(entry => entry.element === element)) element.remove();
		}
		let next: Element | null = null;
		for (const { element } of entries.toReversed()) {
			if (element.parentElement !== section || element.nextElementSibling !== next) section.insertBefore(element, next);
			next = element;
		}
		section.hidden = entries.length === 0;
		this.#rail.hidden = entries.length === 0;
		this.#entries = entries;
	}

	get entries(): readonly Entry[] {
		return this.#entries;
	}

	get element(): HTMLElement {
		return this.#element;
	}

	get rail(): HTMLElement {
		return this.#rail;
	}
}
//#endregion

//#region Round view
class RoundView {
	#titles: readonly HTMLElement[];
	#topics: readonly TopicView[];
	#holds: EntryFilter;
	#element: HTMLDetailsElement;
	#rail: HTMLDetailsElement;

	constructor(topics: readonly TopicEntries[], holds: EntryFilter) {
		const views = topics.map(topic => new TopicView(topic));
		const titles = [Markup.create("h2", null, null), Markup.create("h3", null, null)];
		const [h2Round, h3Rail] = titles;
		const detailsRound = RoundView.#fold("round", h2Round, views.map(view => view.element));
		const detailsRail = RoundView.#fold("part", h3Rail, views.map(view => view.rail));
		detailsRound.addEventListener("toggle", event => detailsRail.open = detailsRound.open);
		detailsRail.addEventListener("toggle", event => detailsRound.open = detailsRail.open);
		this.#titles = titles;
		this.#topics = views;
		this.#holds = holds;
		this.#element = detailsRound;
		this.#rail = detailsRail;
	}

	static #fold(classes: string, title: HTMLElement, parts: readonly HTMLElement[]): HTMLDetailsElement {
		const detailsFold = Markup.create("details", classes, null);
		const summary = Markup.create("summary", null, null);
		summary.append(title);
		detailsFold.append(summary, ...parts);
		return detailsFold;
	}

	arrange(): void {
		for (const topic of this.#topics) topic.arrange(this.#holds);
		this.#element.hidden = this.empty;
	}

	get topics(): readonly TopicView[] {
		return this.#topics;
	}

	get empty(): boolean {
		return this.#topics.every(topic => topic.entries.length === 0);
	}

	get element(): HTMLElement {
		return this.#element;
	}

	get rail(): HTMLElement {
		return this.#rail;
	}

	set open(value: boolean) {
		this.#element.open = value;
		this.#rail.open = value;
	}

	set number(value: number) {
		for (const title of this.#titles) title.textContent = `Round ${value}`;
	}

	set titled(value: boolean) {
		for (const { parentElement } of this.#titles) parentElement?.toggleAttribute("hidden", !value);
	}
}
//#endregion

//#region Deck view
export class DeckView extends EventTarget {
	#main: HTMLElement;
	#cards: readonly CardView[];
	#topics: readonly TopicEntries[];
	#current: RoundView;
	#past: readonly RoundView[] = [];

	constructor(main: HTMLElement, { topics, solved }: Deck, settings: SettingsService) {
		super();
		this.#main = main;
		const cards: CardView[] = [];
		const groups: TopicEntries[] = [];
		for (const topic of topics) {
			const views = topic.cards.map(card => new CardView(card, settings));
			cards.push(...views);
			groups.push(new TopicEntries(topic.name, views));
		}
		groups.push(new TopicEntries(null, solved.map(decision => new DecisionView(decision))));
		for (const card of cards) card.addEventListener("reopen", event => this.#reopen(card));
		this.#cards = cards;
		this.#topics = groups;
		this.#current = new RoundView(groups, entry => !entry.solved);
		this.#current.open = true;
		this.#arrange();
	}

	// The open questions need the name of their round only beside an older one.
	#arrange(): void {
		const current = this.#current;
		const past = this.#past;
		for (const round of [current, ...past]) round.arrange();
		current.titled = past.some(round => !round.empty);
		this.#main.append(...this.rounds.map(round => round.element).filter(element => !element.isConnected));
		this.dispatchEvent(new Event("arrange"));
	}

	#reopen(card: CardView): void {
		this.#current.open = true;
		this.#arrange();
		card.element.scrollIntoView({ block: "start", behavior: "instant" });
	}

	get cards(): readonly CardView[] {
		return this.#cards;
	}

	get rounds(): readonly RoundView[] {
		return [this.#current, ...this.#past];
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
		const solved = this.#topics.flatMap(topic => topic.entries).filter(entry => entry.solved);
		const times = Array.from(new Set(solved.map(entry => entry.seen))).sort((seen, seen2) => (seen ?? -Infinity) - (seen2 ?? -Infinity));
		this.#past = times.map(seen => new RoundView(this.#topics, entry => entry.solved && entry.seen === seen)).reverse();
		for (const [index, round] of this.rounds.toReversed().entries()) round.number = index + 1;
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
