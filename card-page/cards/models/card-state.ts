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

	constructor();
	constructor(answer: string | null, shown: string[], folded: boolean, note: string, noted: boolean, columns: string[]);
	constructor(answer?: string | null, shown?: string[], folded?: boolean, note?: string, noted?: boolean, columns?: string[]) {
		super();
		if (answer === undefined || shown === undefined || folded === undefined || note === undefined || noted === undefined || columns === undefined) return;
		this.answer = answer;
		this.shown = shown;
		this.folded = folded;
		this.note = note;
		this.noted = noted;
		this.columns = columns;
	}

	// A card whose columns changed since the visit opens fresh, so a new option is never hidden behind an old answer.
	fits(columns: readonly string[]): boolean {
		return this.columns.length === columns.length && this.columns.every((column, index) => column === columns[index]);
	}
}
//#endregion
