"use strict";

import "adaptive-extender/core";
import { Field, Model, Nullable } from "adaptive-extender/core";
import { Cell } from "./cell.js";

//#region Facts
export interface FactsScheme {
	kind: string | null;
	label: string;
	detail: string | null;
	language: string;
	unit: string | null;
	better: string | null;
	rank: string[][] | null;
	say: Record<string, string>;
	live: boolean;
}

export class Facts extends Model {
	@Field(Nullable.Of(String), { name: "kind" })
	kind: string | null;

	@Field(String, { name: "label" })
	label: string;

	@Field(Nullable.Of(String), { name: "detail" })
	detail: string | null;

	@Field(String, { name: "language" })
	language: string;

	@Field(Nullable.Of(String), { name: "unit" })
	unit: string | null;

	@Field(Nullable.Of(String), { name: "better" })
	better: string | null;

	@Field(Nullable.Of(Array.Of(Array.Of(String))), { name: "rank" })
	rank: string[][] | null;

	@Field(Map.AsRecord(String), { name: "say" })
	say: Map<string, string>;

	@Field(Boolean, { name: "live" })
	live: boolean;

	constructor() {
		super();
		this.kind = null;
		this.detail = null;
		this.language = "plaintext";
		this.unit = null;
		this.better = null;
		this.rank = null;
		this.say = new Map();
		this.live = false;
	}
}
//#endregion

//#region Row
export class Row {
	static #kinds: readonly string[] = Object.freeze(["code", "output", "number", "result"]);
	static #code: RegExp = /[·`(){}\[\]<>=;:_\\/|]|\.\w|[a-z][A-Z]/;
	static #reaction: RegExp = /\s(on[a-z]+|interestfor|commandfor|popovertarget|title)\s*=/i;
	static #letter: RegExp = /^(now|[a-z])$/i;
	#facts: Facts;
	#cells: ReadonlyMap<string, Cell>;

	constructor();
	constructor(facts: Facts, cells: ReadonlyMap<string, Cell>);
	constructor(facts?: Facts, cells?: ReadonlyMap<string, Cell>) {
		if (facts === undefined || cells === undefined) return;
		this.#facts = facts;
		this.#cells = cells;
	}

	static import(source: any, name: string): Row {
		const facts = Facts.import(source, name);
		const cells = new Map<string, Cell>();
		for (const [letter, cell] of Object.entries(source)) {
			if (Row.#letter.test(letter)) cells.set(letter, Cell.import(cell, `${name}.${letter}`));
		}
		return new Row(facts, cells);
	}

	static export(source: Row): object {
		void source;
		throw new TypeError("A row is only read from a page");
	}

	get kind(): string | null {
		return this.#facts.kind;
	}

	get label(): string {
		return this.#facts.label;
	}

	get detail(): string | null {
		return this.#facts.detail;
	}

	get language(): string {
		return this.#facts.language;
	}

	// The reader can press, point at or type into its cells.
	get live(): boolean {
		return this.#facts.live;
	}

	get unit(): string {
		const { unit } = this.#facts;
		return unit === null ? String.empty : ` ${unit}`;
	}

	// A row that shows a result, next to the ones that show what was written or counted.
	get tangible(): boolean {
		const { kind } = this;
		return kind === "output" || kind === "result";
	}

	say(letter: string): string {
		return this.#facts.say.get(letter) ?? String.empty;
	}

	value(letter: string): number | null {
		return this.#cells.get(letter)?.value ?? null;
	}

	get #now(): string {
		return this.#cells.get("now")?.text(String.empty) ?? String.empty;
	}

	text(letter: string): string {
		return this.#cells.get(letter)?.text(this.#now) ?? String.empty;
	}

	level(letter: string): number | null {
		const { kind, better, rank } = this.#facts;
		if (kind === "number") {
			const value = this.value(letter);
			if (value === null) return null;
			return better === "higher" ? -value : value;
		}
		const level = (rank ?? []).findIndex(tie => tie.includes(letter));
		return level < 0 ? null : level;
	}

	beats(letter: string, letter2: string): boolean {
		const level = this.level(letter);
		const level2 = this.level(letter2);
		return level !== null && level2 !== null && level < level2;
	}

	*#titleMistakes(): Iterable<string> {
		const { label } = this;
		if (Row.#code.test(label)) yield "the title holds code: write what the row compares in plain words, and put the file or input in detail";
		if (label.split(" ").length > 4) yield "the title is longer than 4 words";
	}

	*#cellMistakes(letters: readonly string[]): Iterable<string> {
		for (const letter of letters) {
			const mistakes = this.#cells.get(letter)?.mistakes(this.#now) ?? [];
			for (const mistake of mistakes) yield `${letter} ${mistake}`;
		}
	}

	*#numberMistakes(letters: readonly string[]): Iterable<string> {
		const { better } = this.#facts;
		if (better !== "lower" && better !== "higher") yield `better is "${better}", expected lower or higher`;
		for (const letter of letters) {
			if (this.value(letter) === null) yield `${letter} is not a number`;
		}
	}

	*#liveMistakes(letters: readonly string[]): Iterable<string> {
		const { kind, live } = this;
		if (live && kind !== "result") yield "only a result row can be live";
		if (!live && kind === "result" && letters.some(letter => Row.#reaction.test(this.text(letter)))) yield "a cell reacts to the reader, so the row needs live: true";
	}

	*#rankMistakes(letters: readonly string[]): Iterable<string> {
		const { rank } = this.#facts;
		if (rank === null) return yield "no rank";
		const ranked = rank.flat();
		if (ranked.toSorted().join() !== letters.toSorted().join()) yield `rank holds ${ranked.join(", ")}, columns are ${letters.join(", ")}`;
		for (const [index, letter] of letters.entries()) {
			for (const letter2 of letters.slice(index + 1)) {
				if (this.text(letter) === this.text(letter2) && this.level(letter) !== this.level(letter2)) yield `${letter} and ${letter2} are equal but ranked differently`;
			}
		}
	}

	*mistakes(letters: readonly string[]): Iterable<string> {
		const { kind } = this;
		yield* this.#titleMistakes();
		if (kind === null || !Row.#kinds.includes(kind)) return yield `kind is "${kind}", expected ${Row.#kinds.join(", ")}`;
		const missing = letters.filter(letter => !this.#cells.has(letter));
		if (missing.length > 0) return yield `no cell for ${missing.join(", ")}`;
		yield* this.#cellMistakes(letters);
		yield* this.#liveMistakes(letters);
		if (kind === "number") yield* this.#numberMistakes(letters);
		else yield* this.#rankMistakes(letters);
		if (new Set(letters.map(letter => this.text(letter))).size === 1) yield "every cell is equal, so it shows no diff";
		else if (kind !== "code" && new Set(letters.map(letter => this.level(letter))).size === 1) yield "a result row ranks everything equal";
	}
}
//#endregion
