"use strict";

import "adaptive-extender/core";
import { Field, Model, Nullable } from "adaptive-extender/core";
import { Card, type CardScheme } from "./card.js";
import { Wording } from "./wording.js";

//#region Topic
export interface TopicScheme {
	topic: string;
	cards: CardScheme[];
}

export class Topic extends Model {
	@Field(String, { name: "topic" })
	name: string;

	@Field(Array.Of(Card), { name: "cards" })
	cards: Card[];
}
//#endregion

//#region Decision
export interface DecisionScheme {
	number: number;
	problem: string | null;
	letter: string | null;
	answer: string | null;
}

export class Decision extends Model {
	static #letter: RegExp = /^(Now|Note|[A-Z])$/;

	@Field(Number, { name: "number" })
	number: number;

	@Field(Nullable.Of(String), { name: "problem" })
	problem: string | null;

	@Field(Nullable.Of(String), { name: "letter" })
	letter: string | null;

	@Field(Nullable.Of(String), { name: "answer" })
	answer: string | null;

	constructor() {
		super();
		this.problem = null;
		this.letter = null;
		this.answer = null;
	}

	*mistakes(): Iterable<string> {
		const { number, problem, letter, answer } = this;
		if (Wording.count(problem) >= 5 && Wording.count(answer) >= 2 && letter !== null && Decision.#letter.test(letter)) return;
		yield `solved ${number}: write the whole question in problem, the picked letter and its whole answer`;
	}
}
//#endregion

//#region Deck
export interface DeckScheme {
	groups: TopicScheme[];
	solved: DecisionScheme[];
}

export class Deck extends Model {
	@Field(Array.Of(Topic), { name: "groups" })
	topics: Topic[];

	@Field(Array.Of(Decision), { name: "solved" })
	solved: Decision[];

	constructor() {
		super();
		this.solved = [];
	}

	static parse(text: string): Deck {
		return Deck.import(JSON.parse(text), "cards");
	}

	get cards(): Card[] {
		return this.topics.flatMap(topic => topic.cards);
	}

	get languages(): ReadonlySet<string> {
		return new Set(this.cards.flatMap(card => card.rows).filter(row => row.written).map(row => row.language).filter(language => language !== null));
	}

	*#numberMistakes(): Iterable<string> {
		const numbers = [...this.cards, ...this.solved].map(item => item.number);
		const twice = new Set(numbers.filter((number, index) => numbers.indexOf(number) !== index));
		if (twice.size > 0) yield `numbers used twice: ${Array.from(twice).join(", ")}`;
	}

	*mistakes(): Iterable<string> {
		yield* this.#numberMistakes();
		for (const decision of this.solved) yield* decision.mistakes();
		for (const card of this.cards) yield* card.mistakes();
	}
}
//#endregion
