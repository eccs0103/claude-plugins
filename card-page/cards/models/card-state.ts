"use strict";

import "adaptive-extender/core";
import { Field, Model, Nullable } from "adaptive-extender/core";

//#region Card state
export interface CardStateScheme {
	answer: string | null;
	shown: string[];
	folded: boolean;
	note: string;
	noted: boolean | null;
	columns: string[];
	seen: number | null;
}

export class CardState extends Model {
	@Field(Nullable.Of(String), { name: "answer" })
	answer: string | null = null;

	@Field(Array.Of(String), { name: "shown" })
	shown: string[];

	@Field(Boolean, { name: "folded" })
	folded: boolean;

	@Field(String, { name: "note" })
	note: string = String.empty;

	@Field(Nullable.Of(Boolean), { name: "noted" })
	noted: boolean | null = null;

	@Field(Array.Of(String), { name: "columns" })
	columns: string[];

	@Field(Nullable.Of(Number), { name: "seen" })
	seen: number | null = null;

	constructor();
	constructor(answer: string | null, shown: string[], folded: boolean, note: string, noted: boolean, columns: string[], seen: number | null);
	constructor(answer?: string | null, shown?: string[], folded?: boolean, note?: string, noted?: boolean, columns?: string[], seen?: number | null) {
		super();
		if (answer === undefined || shown === undefined || folded === undefined || note === undefined || noted === undefined || columns === undefined || seen === undefined) return;
		this.answer = answer;
		this.shown = shown;
		this.folded = folded;
		this.note = note;
		this.noted = noted;
		this.columns = columns;
		this.seen = seen;
	}

	// A read note is done when it was no comment on a picked answer, or when its card was redrawn since.
	spent(columns: readonly string[]): boolean {
		return this.seen !== null && (this.answer === null || !this.fits(columns));
	}

	confirms(state: CardState): boolean {
		return this.seen !== null && this.answer === state.answer && this.note === state.note;
	}

	// A card whose columns changed since the visit opens fresh, so a new option is never hidden behind an old answer.
	fits(columns: readonly string[]): boolean {
		return this.columns.length === columns.length && this.columns.every((column, index) => column === columns[index]);
	}
}
//#endregion
