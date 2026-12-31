"use strict";

import "adaptive-extender/web";
import { Kind, type Row } from "../models/row.js";
import { type Settings } from "../models/settings.js";
import { type MonacoService } from "../services/monaco-service.js";
import { Markup } from "./markup.js";
import { Strip } from "./strip.js";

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
		element.append(this.#buildSay());
		this.#element = element;
	}

	#buildSay(): HTMLDivElement {
		const divSay = Markup.create("div", "say description font-smaller-2", null);
		const text = this.#row.say(this.#letter);
		if (!String.isEmpty(text)) divSay.append(Markup.create("span", null, text), Markup.question(text));
		return divSay;
	}

	#build(): HTMLElement {
		switch (this.#row.kind) {
		case Kind.number: return this.#buildNumber();
		case Kind.result: return this.#buildResult();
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
		const divCell = Markup.create("div", "result", null);
		divCell.classList.toggle("live", this.#row.live);
		divCell.setHTMLUnsafe(this.text);
		return divCell;
	}

	#buildStrip(): HTMLElement {
		const divCell = Markup.create("div", "strip", null);
		const divEditor = Markup.create("div", "editor code", this.text);
		divEditor.style.setProperty("--lines", String(this.text.split("\n").length));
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
	#cells: readonly CellView[];
	#strip: Strip;
	#divLabel: HTMLDivElement;

	constructor(row: Row, letters: readonly string[]) {
		const cells = letters.map(letter => new CellView(row, letter));
		this.#cells = cells;
		this.#strip = new Strip(row.language, cells);
		this.#divLabel = this.#buildLabel(row);
	}

	#buildLabel({ label, detail, live }: Row): HTMLDivElement {
		const divLabel = Markup.create("div", "l font-smaller-2", null);
		const divText = Markup.create("div", "text", label);
		if (detail !== null) divText.append(Markup.question(detail), Markup.create("div", "detail description", detail));
		if (live) divText.append(this.#mark());
		divLabel.append(divText);
		return divLabel;
	}

	#mark(): HTMLDivElement {
		const divMark = Markup.create("div", "mark-live highlight", null);
		divMark.append(Markup.create("span", "icon in-line", null), "Live, try it");
		return divMark;
	}

	paint(monaco: MonacoService, settings: Settings, shown: readonly string[]): void {
		this.#strip.paint(monaco, settings, shown);
	}

	get cells(): readonly CellView[] {
		return this.#cells;
	}

	get label(): HTMLElement {
		return this.#divLabel;
	}
}
//#endregion
