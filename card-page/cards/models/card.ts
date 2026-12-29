"use strict";

import "adaptive-extender/core";
import { Field, Model, Nullable } from "adaptive-extender/core";
import { Letter, Row, type RowScheme } from "./row.js";
import { Wording } from "./wording.js";

//#region Solution
export interface SolutionScheme {
	title: string | null;
	idea: string | null;
	recommended: string | null;
}

export class Solution extends Model {
	@Field(Nullable.Of(String), { name: "title" })
	title: string | null;

	@Field(Nullable.Of(String), { name: "idea" })
	idea: string | null;

	@Field(Nullable.Of(String), { name: "recommended" })
	recommended: string | null;

	constructor() {
		super();
		this.title = null;
		this.idea = null;
		this.recommended = null;
	}

	*mistakes(letter: string): Iterable<string> {
		yield* Wording.title.mistakes(`${letter}: the title`, this.title);
		yield* Wording.description.mistakes(`${letter}: the description`, this.idea);
	}
}
//#endregion

//#region Card
export interface CardScheme {
	number: number;
	problem: string | null;
	about: string | null;
	solutions: Record<string, SolutionScheme>;
	rows: RowScheme[];
}

export class Card extends Model {
	@Field(Number, { name: "number" })
	number: number;

	@Field(Nullable.Of(String), { name: "problem" })
	problem: string | null;

	@Field(Nullable.Of(String), { name: "about" })
	about: string | null;

	@Field(Map.AsRecord(Solution), { name: "solutions" })
	solutions: Map<string, Solution>;

	@Field(Array.Of(Row), { name: "rows" })
	rows: Row[];

	constructor() {
		super();
		this.problem = null;
		this.about = null;
	}

	get letters(): string[] {
		return Array.from(this.solutions.keys());
	}

	get recommended(): string[] {
		return this.letters.filter(letter => this.solutions.get(letter)?.recommended !== null);
	}

	*#columnMistakes(): Iterable<string> {
		const { letters, recommended } = this;
		const [first, ...others] = letters;
		if (first !== Letter.now || others.length === 0 || others.join() !== others.toSorted().join()) yield `columns are ${letters.join(", ")}, expected now first, then A, B…`;
		if (recommended.length !== 1) yield `${recommended.length} recommended columns, expected 1`;
	}

	*#textMistakes(): Iterable<string> {
		yield* Wording.question.mistakes("the question", this.problem);
		yield* Wording.description.mistakes("its description", this.about);
		for (const [letter, solution] of this.solutions) yield* solution.mistakes(letter);
	}

	*#rowMistakes(): Iterable<string> {
		const { letters, rows } = this;
		for (const row of rows) {
			for (const mistake of row.mistakes(letters)) yield `row "${row.label}": ${mistake}`;
		}
		if (!rows.some(row => row.tangible)) yield "no output or result row: show what each solution gives";
	}

	*#balanceMistakes(): Iterable<string> {
		const { letters, rows, recommended } = this;
		const best = recommended.at(0) ?? null;
		for (const letter of letters) {
			if (letter === Letter.now) continue;
			if (!rows.some(row => row.beats(letter, Letter.now))) yield `${letter} never beats Now: drop it, or add the row with its win`;
			if (best === null || letter === best) continue;
			if (!rows.some(row => row.beats(best, letter))) yield `${letter} never loses to the recommended ${best}: add the row with its cost`;
		}
	}

	*mistakes(): Iterable<string> {
		const { number } = this;
		for (const mistakes of [this.#columnMistakes(), this.#textMistakes(), this.#rowMistakes(), this.#balanceMistakes()]) {
			for (const mistake of mistakes) yield `card ${number}: ${mistake}`;
		}
	}
}
//#endregion
