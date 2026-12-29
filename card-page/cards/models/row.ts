"use strict";

import "adaptive-extender/core";
import { type Constructor, Field, Model, Nullable } from "adaptive-extender/core";
import { Cell } from "./cell.js";

//#region Row
export enum Kind {
	code = "code",
	output = "output",
	number = "number",
	result = "result",
}

export enum Better {
	lower = "lower",
	higher = "higher",
}

export enum Letter {
	now = "now",
}

export interface RowScheme {
	kind: string | null;
	label: string;
	detail: string | null;
	language: string | null;
	unit: string | null;
	better: string | null;
	rank: string[][] | null;
	say: Record<string, string>;
	live: boolean;
}

export class Row extends Model {
	static #kinds: readonly string[] = Object.freeze(Object.values(Kind));
	static #code: RegExp = /[·`(){}\[\]<>=;:_\\/|]|\.\w|[a-z][A-Z]/;
	static #reaction: RegExp = /\s(on[a-z]+|interestfor|commandfor|popovertarget|title)\s*=/i;
	static #extension: RegExp = /\.([a-z]+)$/i;
	static #letter: RegExp = /^(now|[a-z])$/i;
	#cells: ReadonlyMap<string, Cell> = new Map();

	@Field(Nullable.Of(String), { name: "kind" })
	kind: string | null;

	@Field(String, { name: "label" })
	label: string;

	@Field(Nullable.Of(String), { name: "detail" })
	detail: string | null;

	@Field(Nullable.Of(String), { name: "language" })
	language: string | null;

	@Field(Nullable.Of(String), { name: "unit" })
	measure: string | null;

	@Field(Nullable.Of(String), { name: "better" })
	better: string | null;

	@Field(Nullable.Of(Array.Of(Array.Of(String))), { name: "rank" })
	rank: string[][] | null;

	@Field(Map.AsRecord(String), { name: "say" })
	comments: Map<string, string>;

	@Field(Boolean, { name: "live" })
	live: boolean;

	constructor() {
		super();
		this.kind = null;
		this.detail = null;
		this.language = null;
		this.measure = null;
		this.better = null;
		this.rank = null;
		this.comments = new Map();
		this.live = false;
	}

	static import<I extends Model>(this: Constructor<I>, source: any, name: string): I {
		const row = super.import<I>(source, name);
		if (!(row instanceof Row)) return row;
		const cells = new Map<string, Cell>();
		for (const [letter, cell] of Object.entries(source)) {
			if (Row.#letter.test(letter)) cells.set(letter, Cell.import(cell, `${name}.${letter}`));
		}
		row.#cells = cells;
		return row;
	}

	get unit(): string {
		const { measure } = this;
		return measure === null ? String.empty : ` ${measure}`;
	}

	get tangible(): boolean {
		const { kind } = this;
		return kind === Kind.output || kind === Kind.result;
	}

	get written(): boolean {
		const { kind } = this;
		return kind !== Kind.number && kind !== Kind.result;
	}

	say(letter: string): string {
		return this.comments.get(letter) ?? String.empty;
	}

	value(letter: string): number | null {
		return this.#cells.get(letter)?.value ?? null;
	}

	get #now(): string {
		return this.#cells.get(Letter.now)?.text(String.empty) ?? String.empty;
	}

	text(letter: string): string {
		return this.#cells.get(letter)?.text(this.#now) ?? String.empty;
	}

	level(letter: string): number | null {
		const { kind, better, rank } = this;
		if (kind === Kind.number) {
			const value = this.value(letter);
			if (value === null) return null;
			return better === Better.higher ? -value : value;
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
		const { better } = this;
		if (better !== Better.lower && better !== Better.higher) yield `better is "${better}", expected lower or higher`;
		for (const letter of letters) {
			if (this.value(letter) === null) yield `${letter} is not a number`;
		}
	}

	static #named(extension: string): string | null {
		switch (extension) {
		case "cs": return "csharp";
		case "css": return "css";
		case "go": return "go";
		case "html": return "html";
		case "js": return "javascript";
		case "json": return "json";
		case "md": return "markdown";
		case "mjs": return "javascript";
		case "ps1": return "powershell";
		case "py": return "python";
		case "qrz": return "qrz";
		case "sh": return "shellscript";
		case "sql": return "sql";
		case "ts": return "typescript";
		case "tsx": return "tsx";
		case "xml": return "xml";
		case "yml": return "yaml";
		case "yaml": return "yaml";
		default: return null;
		}
	}

	get #expected(): string | null {
		const [, extension] = this.detail?.match(Row.#extension) ?? [];
		if (extension === undefined) return null;
		return Row.#named(extension.toLowerCase());
	}

	*#languageMistakes(): Iterable<string> {
		const { written, language, kind, detail } = this;
		const expected = this.#expected;
		if (kind === Kind.code && language !== null && expected !== null && language !== expected) yield `language is "${language}", but ${detail} is ${expected}`;
		if (written && language === null) yield "no language: name the exact one, or plaintext for text without a language";
		if (!written && language !== null) yield "only a code or output row has a language";
	}

	*#liveMistakes(letters: readonly string[]): Iterable<string> {
		const { kind, live } = this;
		if (live && kind !== Kind.result) yield "only a result row can be live";
		if (!live && kind === Kind.result && letters.some(letter => Row.#reaction.test(this.text(letter)))) yield "a cell reacts to the reader, so the row needs live: true";
	}

	*#rankMistakes(letters: readonly string[]): Iterable<string> {
		const { rank } = this;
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
		const kinds = Row.#kinds;
		yield* this.#titleMistakes();
		if (kind === null || !kinds.includes(kind)) return yield `kind is "${kind}", expected ${kinds.join(", ")}`;
		const missing = letters.filter(letter => !this.#cells.has(letter));
		if (missing.length > 0) return yield `no cell for ${missing.join(", ")}`;
		yield* this.#cellMistakes(letters);
		yield* this.#languageMistakes();
		yield* this.#liveMistakes(letters);
		if (kind === Kind.number) yield* this.#numberMistakes(letters);
		else yield* this.#rankMistakes(letters);
		if (new Set(letters.map(letter => this.text(letter))).size === 1) yield "every cell is equal, so it shows no diff";
		else if (kind !== Kind.code && new Set(letters.map(letter => this.level(letter))).size === 1) yield "a result row ranks everything equal";
	}
}
//#endregion
