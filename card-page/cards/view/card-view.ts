"use strict";

import "adaptive-extender/web";
import { type Card } from "../models/card.js";
import { CardState } from "../models/card-state.js";
import { Letter } from "../models/row.js";
import { Power, type Settings } from "../models/settings.js";
import { type MonacoService } from "../services/monaco-service.js";
import { type SettingsService } from "../services/settings-service.js";
import { RowView } from "./cell-view.js";
import { type Choice, HeadView, NoteView } from "./choice.js";
import { Entry } from "./entry.js";
import { Markup } from "./markup.js";

//#region Card view
export class CardView extends Entry {
	#heads: readonly HeadView[];
	#rows: readonly RowView[];
	#switches: ReadonlyMap<string, HTMLButtonElement>;
	#spanProblem: HTMLSpanElement;
	#spanPicked: HTMLSpanElement;
	#buttonFold: HTMLButtonElement;
	#buttonAnnotate: HTMLButtonElement;
	#buttonReopen: HTMLButtonElement;
	#note: NoteView;
	#divHeads: HTMLDivElement;
	#divRows: HTMLDivElement;
	#picks: Set<string> = new Set([Letter.now]);
	#folded: boolean = false;
	#noted: boolean = false;
	#touched: boolean = false;
	#seen: number | null = null;
	#settled: boolean = false;
	#chosen: Choice | null = null;

	constructor(card: Card, { content }: SettingsService) {
		const { number, problem, about, letters } = card;
		super(Markup.create("section", "card layer", null), "card", number);
		this.#heads = Array.from(card.solutions).map(([letter, solution]) => new HeadView(letter, solution));
		this.#rows = card.rows.map(row => new RowView(row, letters));
		this.#switches = this.#buildSwitches();
		this.#spanProblem = Markup.create("span", "problem", problem);
		this.#spanPicked = Markup.create("span", "picked", null);
		this.#buttonFold = this.#buildFold(number, about);
		this.#buttonAnnotate = this.#buildAnnotate();
		this.#buttonReopen = this.#buildReopen();
		this.#note = this.#buildNote(content);
		this.#divHeads = this.#buildHeads(content);
		this.#divRows = this.#buildRows();
		this.#assemble();
		const others = this.#heads.filter(head => head.letter !== Letter.now);
		const first = others.find(head => head.recommended) ?? others.at(0);
		if (first !== undefined) this.#picks.add(first.letter);
		this.#render();
	}

	#buildSwitches(): ReadonlyMap<string, HTMLButtonElement> {
		const switches = new Map<string, HTMLButtonElement>();
		for (const { letter, name, title, recommended } of this.#heads) {
			const buttonSwitch = Markup.button(null, name);
			buttonSwitch.title = title;
			buttonSwitch.toggleAttribute("data-recommended", recommended);
			buttonSwitch.addEventListener("click", event => this.#click(letter));
			switches.set(letter, buttonSwitch);
		}
		return switches;
	}

	#buildFold(number: number, about: string | null): HTMLButtonElement {
		const buttonFold = Markup.button("fold", null);
		buttonFold.append(Markup.create("span", "arrow icon in-line", null), Markup.create("span", "num", `${number}.`), this.#spanProblem, Markup.create("span", "about description font-smaller-2", about), this.#spanPicked);
		Markup.explain(buttonFold, [about]);
		buttonFold.addEventListener("click", event => this.#fold(!this.#folded));
		return buttonFold;
	}

	#buildAnnotate(): HTMLButtonElement {
		const buttonAnnotate = Markup.icon("annotate", `Note for question ${this.number}`);
		buttonAnnotate.title = "Note";
		buttonAnnotate.addEventListener("click", event => this.#annotate());
		return buttonAnnotate;
	}

	#buildReopen(): HTMLButtonElement {
		const buttonReopen = Markup.icon("reopen", `Reopen question ${this.number}`);
		buttonReopen.hidden = true;
		buttonReopen.title = "Reopen, to change the answer";
		buttonReopen.addEventListener("click", event => this.dispatchEvent(new Event("ask")));
		return buttonReopen;
	}

	#buildNote(settings: Settings): NoteView {
		const note = new NoteView(this.number);
		note.addEventListener("press", event => this.#press(settings, note));
		note.addEventListener("input", event => this.#write(note));
		note.addEventListener("finish", event => this.#finish(settings, note));
		return note;
	}

	#buildHeads(settings: Settings): HTMLDivElement {
		const divHeads = Markup.create("div", "grid", null);
		divHeads.append(Markup.create("div", "h corner", null));
		for (const head of this.#heads) {
			head.addEventListener("press", event => this.#press(settings, head));
			divHeads.append(head.element);
		}
		return divHeads;
	}

	#buildRows(): HTMLDivElement {
		const divRows = Markup.create("div", "grid", null);
		for (const row of this.#rows) divRows.append(row.label, ...row.cells.map(cell => cell.element));
		// Sticky cannot work inside the sideways-scrolling body grid (overflow-x makes it the scroll container), so the column titles live in the head grid and follow its scroll.
		divRows.addEventListener("scroll", event => this.#divHeads.scrollLeft = divRows.scrollLeft);
		return divRows;
	}

	#assemble(): void {
		const divSwitch = Markup.create("div", "switch", null);
		divSwitch.append(...this.#switches.values());
		const divActions = Markup.create("div", "actions", null);
		divActions.append(this.#buttonAnnotate, this.#buttonReopen);
		const divTools = Markup.create("div", "flex with-gap", null);
		divTools.append(divSwitch, divActions);
		const divTop = Markup.create("div", "top", null);
		divTop.append(this.#buttonFold, divTools);
		const headerCard = Markup.create("header", "head layer", null);
		headerCard.append(divTop, this.#note.element, this.#divHeads);
		this.element.append(headerCard, this.#divRows);
	}

	get letter(): string | null {
		return this.#chosen?.name ?? null;
	}

	get seen(): number | null {
		return this.#seen;
	}

	get touched(): boolean {
		return this.#touched;
	}

	get solved(): boolean {
		return this.#settled;
	}

	get #picked(): string[] {
		return this.#heads.map(head => head.letter).filter(letter => this.#picks.has(letter));
	}

	get shown(): string[] {
		return this.#folded ? [] : this.#picked;
	}

	get line(): string | null {
		const { number, letter } = this;
		const { blank, title } = this.#note;
		if (letter !== null) return `${number}: ${letter}. ${title}`;
		return blank ? null : `${number}: ${title}`;
	}

	get #choices(): readonly Choice[] {
		return [...this.#heads, this.#note];
	}

	get #columns(): string[] {
		return this.#heads.map(head => head.text);
	}

	get state(): CardState {
		return new CardState(this.#chosen?.text ?? null, this.#picked, this.#folded, this.#note.value, this.#noted, this.#columns, this.#seen);
	}

	restore(state: CardState): void {
		const { note, noted, answer, shown, folded, seen } = state;
		const columns = this.#columns;
		if (!state.spent(columns)) {
			this.#note.value = note;
			this.#noted = noted ?? !String.isEmpty(note);
		}
		if (state.fits(columns)) {
			const choice = this.#choices.find(choice => choice.text === answer);
			if (choice !== undefined) this.#choose(choice);
			if (shown.length > 0) this.#picks = new Set(shown);
			this.#folded = folded;
		}
		this.#seen = seen;
		this.#render();
		this.dispatchEvent(new Event("pick"));
	}

	confirm(state: CardState): void {
		if (!state.confirms(this.state)) return;
		this.#seen = state.seen;
		this.dispatchEvent(new Event("read"));
	}

	// The page opens or closes the card, not the reader, so nothing is saved.
	present(folded: boolean): void {
		if (folded === this.#folded) return;
		this.#lay(folded);
		this.#render();
		this.dispatchEvent(new Event("present"));
	}

	settle(): void {
		if (this.#seen === null || this.#chosen === null) return;
		this.#lock(true);
		if (this.#folded && !this.#noted) return;
		this.#noted = false;
		this.#fold(true);
	}

	reopen(): void {
		this.#lock(false);
		this.#seen = null;
		this.#folded = false;
		this.#show();
		this.dispatchEvent(new Event("reopen"));
	}

	#lock(settled: boolean): void {
		this.#settled = settled;
		const note = this.#note;
		note.locked = settled;
		for (const head of this.#heads) head.locked = settled;
		this.#buttonReopen.hidden = !settled;
		this.#buttonAnnotate.hidden = settled && note.blank;
	}

	#change(name: string): void {
		this.#touched = true;
		this.#seen = null;
		this.#sign();
		this.dispatchEvent(new Event(name));
	}

	#sign(): void {
		this.element.toggleAttribute("data-written", !this.#note.blank);
	}

	#press(settings: Settings, choice: Choice): void {
		if (this.#settled) return;
		const chosen = this.#chosen !== choice;
		this.#choose(chosen ? choice : null);
		if (chosen) this.#close(settings);
	}

	#write(note: NoteView): void {
		if (note.meant && !note.blank) return this.#choose(note);
		if (this.#chosen !== note) return this.#change("input");
		this.#choose(null);
		note.expect();
	}

	#finish(settings: Settings, note: NoteView): void {
		if (!this.#settled && this.#chosen === note) this.#close(settings);
	}

	#close({ fold }: Settings): void {
		if (fold === Power.on) this.#fold(true);
	}

	#choose(choice: Choice | null): void {
		this.#chosen = choice;
		for (const other of this.#choices) other.chosen = other === choice;
		this.#spanPicked.replaceChildren(...choice === null ? [] : Markup.answer(choice.name, choice.title));
		this.#change("answer");
	}

	// A closed card already shows a note that is its answer, so the field closes with it.
	#lay(folded: boolean): void {
		const note = this.#note;
		this.#folded = folded;
		if (folded && (note.blank || note === this.#chosen)) this.#noted = false;
	}

	#fold(folded: boolean): void {
		this.#lay(folded);
		this.#show();
	}

	#annotate(): void {
		const noted = !this.#noted;
		this.#noted = noted;
		this.#show();
		if (noted) this.#note.focus();
	}

	#click(letter: string): void {
		this.#toggle(letter);
		if (this.#folded) return;
		const cell = this.#rows.at(0)?.cells.find(cell => cell.letter === letter);
		if (cell !== undefined) Markup.reveal(cell.element, "start");
	}

	// The last letter stays picked when it closes the card, so the arrow has a set to bring back.
	#toggle(letter: string): void {
		if (this.#folded) {
			this.#picks = new Set([letter]);
			return this.#fold(false);
		}
		const picks = this.#picks;
		if (picks.size === 1 && picks.has(letter)) return this.#fold(true);
		picks.toggle(letter);
		this.#show();
	}

	#show(): void {
		Markup.hold(this.#spanProblem, this.#render.bind(this));
		this.dispatchEvent(new Event("pick"));
	}

	#render(): void {
		const { element, shown } = this;
		const folded = this.#folded;
		const noted = this.#noted;
		this.#sign();
		element.toggleAttribute("data-noted", noted);
		element.style.setProperty("--shown", String(this.#picks.size));
		this.#buttonFold.ariaExpanded = String(!folded);
		this.#buttonAnnotate.ariaPressed = String(noted);
		for (const [letter, buttonSwitch] of this.#switches) buttonSwitch.ariaPressed = String(shown.includes(letter));
		this.#divHeads.hidden = folded;
		this.#divRows.hidden = folded;
		const [base] = shown;
		if (base !== undefined) this.#compare(shown, base);
	}

	paint(monaco: MonacoService, { content }: SettingsService): void {
		const { shown } = this;
		for (const row of this.#rows) row.paint(monaco, content, shown);
	}

	#compare(shown: readonly string[], base: string): void {
		const cells = this.#rows.flatMap(row => row.cells);
		for (const { letter, element } of [...this.#heads, ...cells]) {
			element.classList.toggle("base", letter === base);
			element.classList.toggle("off", !shown.includes(letter));
		}
		for (const cell of cells) cell.compare(base);
	}
}
//#endregion
