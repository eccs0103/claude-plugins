"use strict";

import "adaptive-extender/core";
import { Field, Model } from "adaptive-extender/core";

//#region Edit
export interface EditScheme {
	old: string;
	new: string;
}

export class Edit extends Model {
	@Field(String, { name: "old" })
	old: string;

	@Field(String, { name: "new" })
	fresh: string;

	apply(text: string): string {
		return text.replace(this.old, () => this.fresh);
	}

	count(text: string): number {
		return text.split(this.old).length - 1;
	}
}
//#endregion

//#region Cell
export class Cell {
	constructor() {
		if (new.target === Cell) throw new TypeError("Unable to create an instance of an abstract class");
	}

	static import(source: any, name: string): Cell {
		if (Array.isArray(source)) return new EditsCell(Array.Of<Edit, EditScheme>(Edit).import(source, name));
		if (typeof source === "number") return new NumberCell(source);
		return new TextCell(String.import(source, name));
	}

	get value(): number | null {
		return null;
	}

	text(now: string): string {
		return now;
	}

	*mistakes(now: string): Iterable<string> {
		void now;
	}
}

export class TextCell extends Cell {
	#text: string;

	constructor(text: string) {
		super();
		this.#text = text;
	}

	text(now: string): string {
		void now;
		return this.#text;
	}
}

export class NumberCell extends Cell {
	#value: number;

	constructor(value: number) {
		super();
		this.#value = value;
	}

	get value(): number {
		return this.#value;
	}

	text(now: string): string {
		void now;
		return String(this.#value);
	}
}

export class EditsCell extends Cell {
	#edits: readonly Edit[];

	constructor(edits: readonly Edit[]) {
		super();
		this.#edits = edits;
	}

	text(now: string): string {
		return this.#edits.reduce((text, edit) => edit.apply(text), now);
	}

	*mistakes(now: string): Iterable<string> {
		let text = now;
		for (const edit of this.#edits) {
			const found = edit.count(text);
			if (found !== 1) yield `old text found ${found} times: ${edit.old}`;
			text = edit.apply(text);
		}
	}
}
//#endregion
