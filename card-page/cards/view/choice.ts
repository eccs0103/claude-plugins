"use strict";

import "adaptive-extender/web";
import { Nullable } from "adaptive-extender/web";
import { type Solution } from "../models/card.js";
import { Letter } from "../models/row.js";
import { Markup } from "./markup.js";

//#region Choice
export interface Choice {
	name: string;
	title: string;
	text: string;
	set chosen(value: boolean);
}
//#endregion

//#region Head view
export class HeadView extends EventTarget implements Choice {
	#letter: string;
	#title: string;
	#element: HTMLButtonElement;
	#recommended: boolean;

	constructor(letter: string, { title, idea, recommended }: Solution) {
		super();
		this.#letter = letter;
		this.#title = title ?? String.empty;
		const buttonHead = Markup.button("h", null);
		buttonHead.append(...Markup.answer(this.name, title));
		if (idea !== null) buttonHead.append(Markup.create("span", "idea description font-smaller-2", idea));
		if (recommended !== null) buttonHead.append(this.#tag(recommended));
		Markup.explain(buttonHead, [idea, Nullable.map(recommended, reason => `Recommended · ${reason}`)]);
		this.#recommended = recommended !== null;
		buttonHead.ariaPressed = "false";
		buttonHead.addEventListener("click", event => this.dispatchEvent(new Event("press")));
		this.#element = buttonHead;
	}

	#tag(reason: string): HTMLSpanElement {
		const spanTag = Markup.create("span", "tag highlight font-smaller-2", "Recommended");
		spanTag.append(Markup.create("span", "reason", reason));
		return spanTag;
	}

	get element(): HTMLElement {
		return this.#element;
	}

	get letter(): string {
		return this.#letter;
	}

	get name(): string {
		const letter = this.#letter;
		return letter === Letter.now ? "Now" : letter;
	}

	get title(): string {
		return this.#title;
	}

	get text(): string {
		return `${this.name} · ${this.#title}`;
	}

	get recommended(): boolean {
		return this.#recommended;
	}

	set chosen(value: boolean) {
		this.#element.ariaPressed = String(value);
	}

	set locked(value: boolean) {
		const button = this.#element;
		button.ariaReadOnly = String(value);
		button.tabIndex = value ? -1 : 0;
	}
}
//#endregion

//#region Note view
// Its circle can be pressed before the text is written, so "meant" waits for the text; an empty note is never an answer.
export class NoteView extends EventTarget implements Choice {
	#element: HTMLDivElement;
	#buttonChoice: HTMLButtonElement;
	#textareaNote: HTMLTextAreaElement;
	#meant: boolean = false;

	constructor(number: number) {
		super();
		const divReply = Markup.create("div", "reply", null);
		const buttonChoice = this.#buildChoice(number);
		const textareaNote = this.#buildNote(number);
		divReply.append(buttonChoice, textareaNote);
		this.#element = divReply;
		this.#buttonChoice = buttonChoice;
		this.#textareaNote = textareaNote;
	}

	#buildChoice(number: number): HTMLButtonElement {
		const buttonChoice = Markup.button("flex with-gap", null);
		buttonChoice.title = "Use the note as the answer";
		buttonChoice.ariaLabel = `Use the note as the answer to question ${number}`;
		buttonChoice.ariaPressed = "false";
		buttonChoice.append(...Markup.name(this.name));
		buttonChoice.addEventListener("click", event => this.#press());
		return buttonChoice;
	}

	#buildNote(number: number): HTMLTextAreaElement {
		const textareaNote = Markup.create("textarea", "note depth rounded with-padding", null);
		textareaNote.rows = 1;
		textareaNote.placeholder = "Add a note";
		textareaNote.ariaLabel = `Note for question ${number}`;
		textareaNote.addEventListener("input", event => this.dispatchEvent(new Event("input")));
		textareaNote.addEventListener("keydown", event => this.#finish(event));
		textareaNote.addEventListener("blur", event => this.#leave());
		return textareaNote;
	}

	#press(): void {
		if (!this.blank) return void this.dispatchEvent(new Event("press"));
		this.expect();
	}

	#finish(event: KeyboardEvent): void {
		if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
		event.preventDefault();
		this.#textareaNote.blur();
		this.dispatchEvent(new Event("finish"));
	}

	#leave(): void {
		if (this.blank) this.#meant = false;
	}

	get element(): HTMLElement {
		return this.#element;
	}

	get name(): string {
		return "Note";
	}

	get text(): string {
		return this.name;
	}

	get title(): string {
		return this.value.trim().replace(/\s+/g, " ");
	}

	get blank(): boolean {
		return String.isWhitespace(this.value);
	}

	get meant(): boolean {
		return this.#meant;
	}

	get value(): string {
		return this.#textareaNote.value;
	}

	set value(value: string) {
		this.#textareaNote.value = value;
	}

	set chosen(value: boolean) {
		this.#buttonChoice.ariaPressed = String(value);
		this.#meant = value;
	}

	set locked(value: boolean) {
		this.#element.ariaReadOnly = String(value);
		const textarea = this.#textareaNote;
		textarea.readOnly = value;
		for (const control of [this.#buttonChoice, textarea]) control.tabIndex = value ? -1 : 0;
	}

	expect(): void {
		this.#meant = true;
		this.focus();
	}

	focus(): void {
		this.#textareaNote.focus({ preventScroll: true });
	}
}
//#endregion
