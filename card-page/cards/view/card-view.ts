"use strict";

import "adaptive-extender/web";
import { type Card } from "../models/card.js";
import { CardState } from "../models/card-state.js";
import { type Settings } from "../models/settings.js";
import { RowView } from "./cell-view.js";
import { Entry } from "./entry.js";
import { HeadView } from "./head-view.js";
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
	#textareaNote: HTMLTextAreaElement;
	#divHeads: HTMLDivElement;
	#divRows: HTMLDivElement;
	#picks: string[] = ["now"];
	#folded: boolean = false;
	#noted: boolean = false;
	#touched: boolean = false;
	#chosen: HeadView | null = null;

	constructor(card: Card) {
		const { number, problem, letters } = card;
		super(Markup.create("section", "card", null), "card", number);
		this.#heads = Array.from(card.solutions).map(([letter, solution]) => new HeadView(letter, solution));
		this.#rows = card.rows.map(row => new RowView(row, letters));
		this.#switches = this.#buildSwitches();
		this.#spanProblem = Markup.create("span", "problem", problem);
		this.#spanPicked = Markup.create("span", "picked", null);
		this.#buttonFold = this.#buildFold(card);
		this.#buttonAnnotate = this.#buildAnnotate();
		this.#textareaNote = this.#buildNote();
		this.#divHeads = this.#buildHeads();
		this.#divRows = this.#buildRows();
		this.#assemble();
		const first = this.#heads.find(head => head.recommended && head.letter !== "now") ?? this.#heads.find(head => head.letter !== "now");
		if (first !== undefined) this.#picks.push(first.letter);
		this.#show();
		this.#touched = false;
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

	#buildFold({ number, about }: Card): HTMLButtonElement {
		const buttonFold = Markup.button("fold", null);
		buttonFold.append(Markup.create("span", "num", String(number)), this.#spanProblem, Markup.create("span", "about description font-smaller-2", about), this.#spanPicked);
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

	#buildNote(): HTMLTextAreaElement {
		const textareaNote = Markup.create("textarea", "note", null);
		textareaNote.rows = 1;
		textareaNote.placeholder = "Add a note";
		textareaNote.ariaLabel = `Note for question ${this.number}`;
		textareaNote.addEventListener("input", event => this.#tell("input"));
		textareaNote.addEventListener("keydown", event => this.#finish(event));
		return textareaNote;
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
		for (const row of this.#rows) divRows.append(row.label(), ...row.cells.map(cell => cell.element));
		// Sticky cannot work inside the sideways-scrolling body grid (overflow-x makes it the scroll container), so the column titles live in the head grid and follow its scroll.
		divRows.addEventListener("scroll", event => this.#divHeads.scrollLeft = divRows.scrollLeft);
		return divRows;
	}

	#assemble(): void {
		const divSwitch = Markup.create("div", "switch", null);
		divSwitch.append(...this.#switches.values());
		const divTop = Markup.create("div", "top", null);
		divTop.append(this.#buttonFold, divSwitch, this.#buttonAnnotate);
		const headerCard = Markup.create("header", "head", null);
		headerCard.append(divTop, this.#textareaNote, this.#divHeads);
		this.element.append(headerCard, this.#divRows);
	}

	get letter(): string | null {
		return this.#chosen?.name ?? null;
	}

	get rows(): readonly RowView[] {
		return this.#rows;
	}

	get touched(): boolean {
		return this.#touched;
	}

	get shown(): string[] {
		if (this.#folded) return [];
		return this.#heads.map(head => head.letter).filter(letter => this.#picks.includes(letter));
	}

	get line(): string {
		const { number, letter } = this;
		const note = this.#textareaNote.value.trim().replace(/\s+/g, " ");
		return letter === null ? `${number}: ${note}` : `${number}: ${letter}. ${note}`;
	}

	get #columns(): string[] {
		return this.#heads.map(head => head.text);
	}

	get state(): CardState {
		const picks = this.#picks;
		const shown = this.#heads.map(head => head.letter).filter(letter => picks.includes(letter));
		return new CardState(this.#chosen?.text ?? null, shown, this.#folded, this.#textareaNote.value, this.#noted, this.#columns);
	}

	explain(settings: Settings): void {
		for (const head of this.#heads) head.explain(settings);
	}

	restore(state: CardState): void {
		const { note, noted, answer, shown, folded } = state;
		this.#textareaNote.value = note;
		this.#noted = noted ?? note !== String.empty;
		if (state.fits(this.#columns)) {
			const head = this.#heads.find(head => head.text === answer);
			if (head !== undefined) this.#choose(head);
			this.#picks = shown;
			this.#folded = folded;
		}
		this.#show();
	}

	#tell(name: string): void {
		this.#touched = true;
		this.dispatchEvent(new Event(name));
	}

	#press(head: HeadView): void {
		const chosen = this.#chosen !== head;
		this.#choose(chosen ? head : null);
		if (chosen && document.documentElement.dataset["fold"] === "on") this.#fold(true);
	}

	#choose(head: HeadView | null): void {
		this.#chosen = head;
		for (const other of this.#heads) other.chosen = other === head;
		this.#spanPicked.replaceChildren(...head === null ? [] : Markup.answer(head.name, head.title));
		this.#tell("answer");
	}

	#fold(folded: boolean): void {
		this.#folded = folded;
		if (folded && this.#textareaNote.value.trim() === String.empty) this.#noted = false;
		this.#show();
	}

	#annotate(): void {
		const noted = !this.#noted;
		this.#noted = noted;
		this.#show();
		if (noted) this.#textareaNote.focus({ preventScroll: true });
	}

	#finish(event: KeyboardEvent): void {
		if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
		event.preventDefault();
		this.#textareaNote.blur();
	}

	#click(letter: string): void {
		this.#toggle(letter);
		this.#show();
		if (this.#folded) return;
		const cell = this.#rows.at(0)?.cells.find(cell => cell.letter === letter);
		cell?.element.scrollIntoView({ inline: "start", block: "nearest", container: "nearest" });
	}

	#toggle(letter: string): void {
		const picks = this.#picks;
		const index = picks.indexOf(letter);
		const open = !this.#folded && index >= 0;
		this.#folded = open && picks.length === 1;
		if (index < 0) picks.push(letter);
		else if (open && picks.length > 1) picks.splice(index, 1);
	}

	#show(): void {
		Markup.hold(this.#spanProblem, this.#render.bind(this));
		this.#tell("pick");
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
			const on = picks.includes(letter);
			buttonSwitch.ariaPressed = String(on && !folded);
			buttonSwitch.toggleAttribute("data-kept", on && folded);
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
