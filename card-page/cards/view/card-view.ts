"use strict";

import "adaptive-extender/web";
import { type Card } from "../models/card.js";
import { CardState } from "../models/card-state.js";
import { RowView } from "./cell-view.js";
import { type Choice } from "./choice.js";
import { Entry } from "./entry.js";
import { HeadView } from "./head-view.js";
import { Markup } from "./markup.js";
import { NoteView } from "./note-view.js";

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
	#picks: string[] = ["now"];
	#folded: boolean = false;
	#noted: boolean = false;
	#touched: boolean = false;
	#seen: number | null = null;
	#settled: boolean = false;
	#chosen: Choice | null = null;

	constructor(card: Card) {
		const { number, problem, about, letters } = card;
		super(Markup.create("section", "card", null), "card", number);
		this.#heads = Array.from(card.solutions).map(([letter, solution]) => new HeadView(letter, solution));
		this.#rows = card.rows.map(row => new RowView(row, letters));
		this.#switches = this.#buildSwitches();
		this.#spanProblem = Markup.create("span", "problem", problem);
		this.#spanPicked = Markup.create("span", "picked", null);
		this.#buttonFold = this.#buildFold(number, about);
		this.#buttonAnnotate = this.#buildAnnotate();
		this.#buttonReopen = this.#buildReopen();
		this.#note = this.#buildNote(number);
		this.#divHeads = this.#buildHeads();
		this.#divRows = this.#buildRows();
		this.#assemble();
		const first = this.#heads.find(head => head.recommended && head.letter !== "now") ?? this.#heads.find(head => head.letter !== "now");
		if (first !== undefined) this.#picks.push(first.letter);
		this.#show();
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
		buttonFold.append(Markup.create("span", "num", `${number}.`), this.#spanProblem, Markup.create("span", "about description font-smaller-2", about), this.#spanPicked);
		Markup.explain(buttonFold, [about]);
		buttonFold.addEventListener("click", event => this.#fold(!this.#folded));
		return buttonFold;
	}

	#buildAnnotate(): HTMLButtonElement {
		const buttonAnnotate = Markup.button("annotate", null);
		buttonAnnotate.title = "Note";
		buttonAnnotate.ariaLabel = `Note for question ${this.number}`;
		buttonAnnotate.append(Markup.create("span", "icon in-line", null));
		buttonAnnotate.addEventListener("click", event => this.#annotate());
		return buttonAnnotate;
	}

	#buildReopen(): HTMLButtonElement {
		const buttonReopen = Markup.button("reopen", null);
		buttonReopen.hidden = true;
		buttonReopen.title = "Reopen, to change the answer";
		buttonReopen.ariaLabel = `Reopen question ${this.number}`;
		buttonReopen.append(Markup.create("span", "icon in-line", null));
		buttonReopen.addEventListener("click", event => this.dispatchEvent(new Event("ask")));
		return buttonReopen;
	}

	#buildNote(number: number): NoteView {
		const note = new NoteView(number);
		note.addEventListener("press", event => this.#press(note));
		note.addEventListener("input", event => this.#write(note));
		note.addEventListener("finish", event => this.#finish(note));
		return note;
	}

	#buildHeads(): HTMLDivElement {
		const divHeads = Markup.create("div", "grid", null);
		divHeads.append(Markup.create("div", "h corner", null));
		for (const head of this.#heads) {
			head.addEventListener("press", event => this.#press(head));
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
		const divTools = Markup.create("div", "tools", null);
		divTools.append(divSwitch, divActions);
		const divTop = Markup.create("div", "top", null);
		divTop.append(this.#buttonFold, divTools);
		const headerCard = Markup.create("header", "head", null);
		headerCard.append(divTop, this.#note.element, this.#divHeads);
		this.element.append(headerCard, this.#divRows);
	}

	get letter(): string | null {
		return this.#chosen?.name ?? null;
	}

	get seen(): number | null {
		return this.#seen;
	}

	get rows(): readonly RowView[] {
		return this.#rows;
	}

	get touched(): boolean {
		return this.#touched;
	}

	// Answered, read by Claude, and standing after the line: it can be looked at, and only Reopen lets it change.
	get solved(): boolean {
		return this.#settled;
	}

	get shown(): string[] {
		if (this.#folded) return [];
		return this.#heads.map(head => head.letter).filter(letter => this.#picks.includes(letter));
	}

	get line(): string | null {
		const { number, letter } = this;
		const { blank, title } = this.#note;
		if (letter !== null) return `${number}: ${letter}. ${title}`;
		return blank ? null : `${number}: ${title}`;
	}

	get #columns(): string[] {
		return this.#heads.map(head => head.text);
	}

	get state(): CardState {
		const picks = this.#picks;
		const shown = this.#heads.map(head => head.letter).filter(letter => picks.includes(letter));
		return new CardState(this.#chosen?.text ?? null, shown, this.#folded, this.#note.value, this.#noted, this.#columns, this.#seen);
	}

	restore(state: CardState): void {
		const { note, noted, answer, shown, folded, seen, spent } = state;
		const view = this.#note;
		if (!spent) {
			view.value = note;
			this.#noted = noted ?? note !== String.empty;
		}
		if (state.fits(this.#columns)) {
			const choices: readonly Choice[] = [...this.#heads, view];
			const choice = choices.find(choice => choice.text === answer);
			if (choice !== undefined) this.#choose(choice);
			if (shown.length > 0) this.#picks = shown;
			this.#folded = folded;
		}
		this.#seen = seen;
		this.#show();
	}

	confirm(state: CardState): void {
		if (state.confirms(this.state)) this.#seen = state.seen;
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
		this.dispatchEvent(new Event(name));
	}

	#press(choice: Choice): void {
		if (this.#settled) return;
		const chosen = this.#chosen !== choice;
		this.#choose(chosen ? choice : null);
		if (chosen) this.#close();
	}

	#write(note: NoteView): void {
		if (note.meant && !note.blank) return this.#choose(note);
		if (this.#chosen !== note) return this.#change("input");
		this.#choose(null);
		note.expect();
	}

	#finish(note: NoteView): void {
		if (!this.#settled && this.#chosen === note) this.#close();
	}

	#close(): void {
		if (document.documentElement.dataset["fold"] === "on") this.#fold(true);
	}

	#choose(choice: Choice | null): void {
		const note = this.#note;
		this.#chosen = choice;
		for (const other of this.#heads) other.chosen = other === choice;
		note.chosen = note === choice;
		this.#spanPicked.replaceChildren(...choice === null ? [] : Markup.answer(choice.name, choice.title));
		this.#change("answer");
	}

	// A closed card already shows a note that is its answer, so the field closes with it.
	#fold(folded: boolean): void {
		const note = this.#note;
		this.#folded = folded;
		if (folded && (note.blank || note === this.#chosen)) this.#noted = false;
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
		cell?.element.scrollIntoView({ inline: "start", block: "nearest", container: "nearest" });
	}

	// The last letter stays picked when it closes the card, so the arrow has a set to bring back.
	#toggle(letter: string): void {
		if (this.#folded) {
			this.#picks = [letter];
			return this.#fold(false);
		}
		const picks = this.#picks;
		const index = picks.indexOf(letter);
		if (index >= 0 && picks.length === 1) return this.#fold(true);
		if (index < 0) picks.push(letter);
		else picks.splice(index, 1);
		this.#show();
	}

	#show(): void {
		Markup.hold(this.#spanProblem, this.#render.bind(this));
		this.dispatchEvent(new Event("pick"));
	}

	#render(): void {
		const { element, shown } = this;
		const picks = this.#picks;
		const folded = this.#folded;
		const noted = this.#noted;
		element.toggleAttribute("data-folded", folded);
		element.toggleAttribute("data-noted", noted);
		element.style.setProperty("--shown", String(picks.length));
		this.#buttonFold.ariaExpanded = String(!folded);
		this.#buttonAnnotate.ariaPressed = String(noted);
		for (const [letter, buttonSwitch] of this.#switches) {
			buttonSwitch.ariaPressed = String(shown.includes(letter));
		}
		this.#divHeads.hidden = folded;
		this.#divRows.hidden = folded;
		const [base] = shown;
		if (base !== undefined) this.#compare(shown, base);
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
