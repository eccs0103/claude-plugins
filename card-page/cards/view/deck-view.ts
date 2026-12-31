"use strict";

import "adaptive-extender/web";
import { type Deck } from "../models/deck.js";
import { Opening, type Settings } from "../models/settings.js";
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
	#topics: readonly TopicView[];
	#holds: EntryFilter;
	#element: HTMLElement;
	#rail: HTMLElement;
	#button: HTMLButtonElement;

	constructor(topics: readonly TopicEntries[], holds: EntryFilter, finished: boolean) {
		const views = topics.map(topic => new TopicView(topic));
		const sectionRound = Markup.create("section", "round", null);
		sectionRound.append(...views.map(view => view.element));
		sectionRound.toggleAttribute("data-finished", finished);
		const divRail = Markup.create("div", "part", null);
		divRail.append(...views.map(view => view.rail));
		const buttonTurn = Markup.button("turn", null);
		buttonTurn.toggleAttribute("data-finished", finished);
		buttonTurn.addEventListener("click", event => this.#press());
		this.#topics = views;
		this.#holds = holds;
		this.#element = sectionRound;
		this.#rail = divRail;
		this.#button = buttonTurn;
		this.open = !finished;
	}

	// An older round can open below the screen, and the press would seem to do nothing.
	#press(): void {
		const open = this.#button.ariaPressed !== "true";
		this.open = open;
		const entry = this.#topics.flatMap(topic => topic.entries).at(0);
		if (open && entry !== undefined) Markup.reveal(entry.element, "nearest");
	}

	// A round without questions would leave its line on the page.
	#show(): void {
		const hidden = this.empty || this.#button.ariaPressed !== "true";
		this.#element.hidden = hidden;
		this.#rail.hidden = hidden;
	}

	arrange(): void {
		const topics = this.#topics;
		for (const topic of topics) topic.arrange(this.#holds);
		const last = topics.findLast(topic => topic.entries.length > 0);
		for (const topic of topics) topic.element.toggleAttribute("data-last", topic === last);
		this.#show();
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

	get button(): HTMLButtonElement {
		return this.#button;
	}

	set open(value: boolean) {
		this.#button.ariaPressed = String(value);
		this.#show();
	}

	set number(value: number) {
		const name = `Round ${value}`;
		this.#button.textContent = name;
		this.#element.ariaLabel = name;
	}

	set titled(value: boolean) {
		this.#button.hidden = !value;
	}
}
//#endregion

//#region Deck view
class Folding {
	#opening: Opening | null = null;

	constructor(deck: DeckView, settings: SettingsService) {
		settings.addEventListener("change", event => this.#change(deck, settings.content));
		for (const card of deck.cards) card.addEventListener("pick", event => this.#yield(deck, card));
	}

	// The settings of all pages come seconds after the saved answers, so a new value opens and closes the questions again.
	#change(deck: DeckView, { open }: Settings): void {
		const opening = this.#opening;
		if (opening === null || opening === open) return;
		this.#opening = open;
		this.#present(deck, open);
	}

	#present({ open }: DeckView, opening: Opening): void {
		const waiting = open.filter(card => card.letter === null);
		const shown = new Set(opening === Opening.all ? waiting : waiting.slice(0, opening === Opening.one ? 1 : 0));
		for (const card of open) card.present(!shown.has(card));
	}

	#yield({ cards }: DeckView, card: CardView): void {
		if (this.#opening !== Opening.one || card.shown.length === 0) return;
		Markup.hold(card.element, () => {
			for (const other of cards) if (other !== card) other.present(true);
		});
	}

	settle(deck: DeckView, opening: Opening): void {
		this.#opening = opening;
		if (opening !== Opening.all) this.#present(deck, opening);
	}
}

export class DeckView extends EventTarget {
	#main: HTMLElement;
	#cards: readonly CardView[];
	#topics: readonly TopicEntries[];
	#current: RoundView;
	#folding: Folding;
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
		for (const card of cards) {
			card.addEventListener("reopen", event => this.#reopen(card));
		}
		this.#cards = cards;
		this.#folding = new Folding(this, settings);
		this.#topics = groups;
		this.#current = new RoundView(groups, entry => !entry.solved, false);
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

	get read(): boolean {
		const answered = this.open.filter(card => card.line !== null);
		return answered.length > 0 && answered.every(card => card.seen !== null);
	}

	// Runs once, when the page opens, so no question moves under the reader's eyes.
	settle({ open }: Settings): void {
		for (const card of this.#cards) card.settle();
		const solved = this.#topics.flatMap(topic => topic.entries).filter(entry => entry.solved);
		const times = Array.from(new Set(solved.map(entry => entry.seen))).sort((seen, seen2) => (seen ?? -Infinity) - (seen2 ?? -Infinity));
		this.#past = times.map(seen => new RoundView(this.#topics, entry => entry.solved && entry.seen === seen, true)).reverse();
		for (const [index, round] of this.rounds.toReversed().entries()) round.number = index + 1;
		this.#arrange();
		this.#folding.settle(this, open);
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
