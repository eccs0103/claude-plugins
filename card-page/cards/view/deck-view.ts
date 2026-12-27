"use strict";

import "adaptive-extender/web";
import { type Decision, type Deck } from "../models/deck.js";
import { type Settings } from "../models/settings.js";
import { CardView } from "./card-view.js";
import { DecisionView, type Entry } from "./entry.js";
import { Markup } from "./markup.js";

//#region Section view
export class SectionView {
	#name: string;
	#entries: readonly Entry[];
	#element: HTMLElement;

	constructor(name: string, entries: readonly Entry[], ...content: readonly HTMLElement[]) {
		const sectionGroup = Markup.create("section", "group", null);
		sectionGroup.ariaLabel = name;
		sectionGroup.append(...content);
		this.#name = name;
		this.#entries = entries;
		this.#element = sectionGroup;
	}

	static solved(decisions: readonly Decision[]): SectionView {
		const lines = decisions.map(decision => new DecisionView(decision));
		const detailsSolved = Markup.create("details", "solved", null);
		const summarySolved = Markup.create("summary", "top", null);
		const spanFold = Markup.create("span", "fold", null);
		const spanTitle = Markup.create("span", "title", "Solved questions");
		spanFold.append(spanTitle);
		summarySolved.append(spanFold, Markup.create("span", "description", String(lines.length)));
		summarySolved.addEventListener("click", (event) => {
			event.preventDefault();
			Markup.hold(spanTitle, () => detailsSolved.open = !detailsSolved.open);
		});
		detailsSolved.append(summarySolved, ...lines.map(line => line.element));
		return new SectionView("Solved", lines, detailsSolved);
	}

	get name(): string {
		return this.#name;
	}

	get entries(): readonly Entry[] {
		return this.#entries;
	}

	get element(): HTMLElement {
		return this.#element;
	}
}
//#endregion

//#region Deck view
export class DeckView {
	#cards: readonly CardView[];
	#sections: readonly SectionView[];

	constructor({ topics, solved }: Deck) {
		const sections: SectionView[] = [];
		const all: CardView[] = [];
		for (const { name, cards } of topics) {
			const views = cards.map(card => new CardView(card));
			all.push(...views);
			sections.push(new SectionView(name, views, ...views.map(view => view.element)));
		}
		if (solved.length > 0) sections.push(SectionView.solved(solved));
		this.#cards = all;
		this.#sections = sections;
	}

	get cards(): readonly CardView[] {
		return this.#cards;
	}

	get sections(): readonly SectionView[] {
		return this.#sections;
	}

	get text(): string {
		return this.#cards.map(card => card.line).join("\n");
	}

	explain(settings: Settings): void {
		for (const card of this.#cards) card.explain(settings);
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
