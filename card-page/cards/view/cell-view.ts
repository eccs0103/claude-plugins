"use strict";

import "adaptive-extender/web";
import { type Row } from "../models/row.js";
import { Markup } from "./markup.js";

//#region Cell view
export class CellView {
	#row: Row;
	#letter: string;
	#element: HTMLElement;
	#spanDelta: HTMLSpanElement | null = null;
	#divEditor: HTMLDivElement | null = null;

	constructor(row: Row, letter: string) {
		this.#row = row;
		this.#letter = letter;
		const element = this.#build();
		element.append(Markup.create("div", "say description font-smaller-2", row.say(letter)));
		this.#element = element;
	}

	#build(): HTMLElement {
		switch (this.#row.kind) {
		case "number": return this.#buildNumber();
		case "result": return this.#buildResult();
		default: return this.#buildStrip();
		}
	}

	#buildNumber(): HTMLElement {
		const row = this.#row;
		const divCell = Markup.create("div", "v", `${row.value(this.#letter)}${row.unit} `);
		const spanDelta = Markup.create("span", "delta", null);
		divCell.append(spanDelta);
		this.#spanDelta = spanDelta;
		return divCell;
	}

	#buildResult(): HTMLElement {
		const divCell = Markup.create("div", null, null);
		divCell.setHTMLUnsafe(this.text);
		return divCell;
	}

	#buildStrip(): HTMLElement {
		const divCell = Markup.create("div", "strip", null);
		const divEditor = Markup.create("div", "editor", this.text);
		divCell.append(divEditor);
		this.#divEditor = divEditor;
		return divCell;
	}

	get element(): HTMLElement {
		return this.#element;
	}

	get editor(): HTMLDivElement | null {
		return this.#divEditor;
	}

	get letter(): string {
		return this.#letter;
	}

	get text(): string {
		return this.#row.text(this.#letter);
	}

	compare(base: string): void {
		const row = this.#row;
		const letter = this.#letter;
		const { classList } = this.#element;
		classList.toggle("w", row.beats(letter, base));
		classList.toggle("c", row.beats(base, letter));
		const spanDelta = this.#spanDelta;
		if (spanDelta === null) return;
		const value = row.value(letter);
		const value2 = row.value(base);
		if (value === null || value2 === null) return;
		const delta = Number((value - value2).toFixed(10));
		const sign = delta < 0 ? "−" : "+";
		spanDelta.textContent = delta === 0 ? String.empty : `${sign}${Math.abs(delta)}`;
	}
}
//#endregion

//#region Row view
export class RowView {
	#row: Row;
	#cells: readonly CellView[];

	constructor(row: Row, letters: readonly string[]) {
		this.#row = row;
		this.#cells = letters.map(letter => new CellView(row, letter));
	}

	get language(): string {
		return this.#row.language;
	}

	get cells(): readonly CellView[] {
		return this.#cells;
	}

	label(): HTMLElement {
		const { label, detail } = this.#row;
		const divLabel = Markup.create("div", "l font-smaller-2", null);
		const divText = Markup.create("div", "text", label);
		if (detail !== null) divText.append(Markup.create("div", "detail description", detail));
		divLabel.append(divText);
		return divLabel;
	}
}
//#endregion
