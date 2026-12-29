"use strict";

import "adaptive-extender/web";
import { type IRange, type editor } from "monaco-editor";
import { type LineRange, type LineRangeMapping, type RangeMapping } from "vs/editor/common/diff/linesDiffComputers";
import { Power, type Settings } from "../models/settings.js";
import { type MonacoService, PaneOptions } from "../services/monaco-service.js";
import { type CellView } from "./cell-view.js";
import { Markup } from "./markup.js";

//#region Pane
class Pane {
	#lines: string[];
	#editor: editor.IStandaloneCodeEditor;
	#marks: editor.IEditorDecorationsCollection;
	#zones: string[] = [];
	#changes: Map<Pane, readonly LineRangeMapping[]> = new Map();

	constructor(editor: editor.IStandaloneCodeEditor, text: string) {
		const divEditor = editor.getContainerDomNode();
		this.#lines = text.split(/\r\n|\r|\n/);
		this.#editor = editor;
		this.#marks = editor.createDecorationsCollection();
		editor.onDidContentSizeChange(event => this.#resize(divEditor));
		this.#resize(divEditor);
		editor.onMouseUp(event => this.#release(divEditor));
		divEditor.addEventListener("keydown", event => this.#hush(event), { capture: true });
	}

	// Monaco answers F1, Ctrl+F and Ctrl+G with its own boxes; code that is only read needs nothing but select all and copy.
	#hush(event: KeyboardEvent): void {
		if ((event.ctrlKey || event.metaKey) && (event.code === "KeyA" || event.code === "KeyC")) return;
		event.stopPropagation();
	}

	// Without selected text there is nothing to copy, so the keys go back to the page and scroll it.
	#release(divEditor: HTMLElement): void {
		if (this.#editor.getSelection()?.isEmpty() !== true) return;
		const { activeElement } = document;
		if (activeElement instanceof HTMLElement && divEditor.contains(activeElement)) activeElement.blur();
	}

	#resize(divEditor: HTMLElement): void {
		divEditor.style.setProperty("--size-content", `${this.#editor.getContentHeight()}px`);
	}

	get editor(): editor.IStandaloneCodeEditor {
		return this.#editor;
	}

	get #tab(): number {
		return this.#editor.getModel()?.getOptions().tabSize ?? 0;
	}

	get columns(): number {
		const tab = " ".repeat(this.#tab);
		return Math.max(...this.#lines.map(line => line.replaceAll("\t", tab).length));
	}

	compare(monaco: MonacoService, base: Pane): readonly LineRangeMapping[] {
		const cache = this.#changes;
		const found = cache.get(base) ?? monaco.compare(base.#lines, this.#lines);
		cache.set(base, found);
		return found;
	}

	// scrollBeyondLastColumn pads the shorter panes so all of them reach the same far end.
	widen(widest: number, wrapped: boolean): void {
		this.#editor.updateOptions({ scrollBeyondLastColumn: this.#tab + widest - this.columns, wordWrap: wrapped ? "on" : "off" });
	}

	mark(marks: readonly editor.IModelDeltaDecoration[]): void {
		this.#marks.set(marks);
	}

	fill(zones: readonly editor.IViewZone[]): void {
		const previous = this.#zones;
		this.#editor.changeViewZones((accessor) => {
			for (const zone of previous) accessor.removeZone(zone);
			this.#zones = zones.map(zone => accessor.addZone(zone));
		});
	}
}
//#endregion

//#region Tint
class LineSpan {
	startLineNumber: number;
	startColumn: number = 1;
	endLineNumber: number;
	endColumn: number = 1;

	constructor(line: number) {
		this.startLineNumber = line;
		this.endLineNumber = line;
	}
}

class LineStyle {
	isWholeLine: boolean = true;
	className: string;
	linesDecorationsClassName: string;

	constructor(kind: string, sign: string) {
		this.className = `line-${kind}`;
		this.linesDecorationsClassName = `${kind}-sign codicon codicon-${sign}`;
	}
}

class LetterStyle {
	inlineClassName: string;

	constructor(kind: string) {
		this.inlineClassName = `char-${kind}`;
	}
}

class Mark {
	range: IRange;
	options: editor.IModelDecorationOptions;

	constructor(range: IRange, options: editor.IModelDecorationOptions) {
		this.range = range;
		this.options = options;
	}

	get place(): string {
		return `${Object.values(this.range)} ${this.options.className}`;
	}
}

class Tint {
	#kind: string;
	#sign: string;

	constructor(kind: string, sign: string) {
		this.#kind = kind;
		this.#sign = sign;
	}

	*marks(lines: readonly LineRange[], parts: readonly IRange[]): Iterable<Mark> {
		const kind = this.#kind;
		const whole = new LineStyle(kind, this.#sign);
		const letters = new LetterStyle(kind);
		for (const { startLineNumber, endLineNumberExclusive } of lines) {
			for (const line of Iterator.range(startLineNumber, endLineNumberExclusive)) yield new Mark(new LineSpan(line), whole);
		}
		for (const range of parts) yield new Mark(range, letters);
	}
}
//#endregion

//#region Side
class Filler {
	afterLineNumber: number;
	heightInLines: number;
	domNode: HTMLElement = Markup.create("div", "diagonal-fill", null);

	constructor(after: number, lines: number) {
		this.afterLineNumber = after;
		this.heightInLines = lines;
	}
}

class Side {
	static #removal: Tint = new Tint("delete", "remove");
	static #addition: Tint = new Tint("insert", "add");
	#pane: Pane;
	#changes: readonly LineRangeMapping[];
	#zones: Filler[] = [];

	constructor(pane: Pane, changes: readonly LineRangeMapping[]) {
		this.#pane = pane;
		this.#changes = changes;
	}

	get changes(): readonly LineRangeMapping[] {
		return this.#changes;
	}

	#grow(lines: number, start: number, end: number): number {
		const inside = this.#changes.filter(({ original }) => original.startLineNumber >= start && original.endLineNumberExclusive <= end);
		return inside.reduce((sum, { original, modified }) => sum + modified.length - original.length, lines);
	}

	lines(start: number, end: number): number {
		return this.#grow(end - start, start, end);
	}

	extend(start: number, end: number, target: number): void {
		const lines = this.lines(start, end);
		if (lines >= target) return;
		this.#zones.push(new Filler(this.#grow(end - 1, 1, end), target - lines));
	}

	fill(): void {
		this.#pane.fill(this.#zones);
	}

	// A line that is only added or only removed is marked whole, without its letters.
	get #parts(): readonly RangeMapping[] {
		return this.#changes.filter(({ original, modified }) => original.length > 0 && modified.length > 0).flatMap(({ innerChanges }) => innerChanges ?? []);
	}

	removed(): Iterable<Mark> {
		return Side.#removal.marks(this.#changes.map(change => change.original), this.#parts.map(part => part.originalRange));
	}

	mark(): void {
		const added = Side.#addition.marks(this.#changes.map(change => change.modified), this.#parts.map(part => part.modifiedRange));
		this.#pane.mark(Array.from(added));
	}
}
//#endregion

//#region Strip
class Region {
	start: number;
	end: number;

	constructor(start: number, end: number) {
		this.start = start;
		this.end = end;
	}
}

export class Strip {
	#language: string;
	#cells: readonly CellView[];
	#panes: Map<CellView, Pane> = new Map();
	#offset: number = 0;
	#busy: boolean = false;
	#painted: string | null = null;

	constructor(language: string | null, cells: readonly CellView[]) {
		this.#language = language ?? "plaintext";
		this.#cells = cells;
	}

	#open(monaco: MonacoService, cells: readonly CellView[]): void {
		const panes = this.#panes;
		const language = this.#language;
		const measures = new Map<CellView, PaneOptions>();
		for (const cell of cells) {
			const { editor } = cell;
			if (editor !== null && !panes.has(cell)) measures.set(cell, new PaneOptions(editor, language));
		}
		for (const [cell, options] of measures) {
			const { editor, text } = cell;
			if (editor === null) continue;
			const pane = new Pane(monaco.open(editor, text, options), text);
			panes.set(cell, pane);
			this.#link(pane);
		}
	}

	#link({ editor }: Pane): void {
		editor.onDidScrollChange((event) => {
			if (this.#busy || !event.scrollLeftChanged || !editor.getContainerDomNode().checkVisibility()) return;
			this.#offset = event.scrollLeft;
			this.#follow();
		});
		editor.onDidLayoutChange(event => this.#follow());
	}

	#follow(): void {
		this.#busy = true;
		for (const { editor } of this.#panes.values()) editor.setScrollLeft(this.#offset);
		this.#busy = false;
	}

	paint(monaco: MonacoService, { wrap }: Settings, shown: readonly string[]): void {
		const wrapped = wrap === Power.on;
		const painted = `${wrapped} ${shown.join()}`;
		if (painted === this.#painted) return;
		const cells = this.#cells.filter(cell => shown.includes(cell.letter));
		this.#open(monaco, cells);
		const panes = cells.map(cell => this.#panes.get(cell)).filter(pane => pane !== undefined);
		const [base, ...others] = panes;
		if (base === undefined) return;
		const widest = Math.max(...panes.map(pane => pane.columns));
		for (const pane of panes) pane.widen(widest, wrapped);
		const sides = others.map(pane => new Side(pane, pane.compare(monaco, base)));
		const removed = sides.flatMap(side => Array.from(side.removed()));
		// One mark per place: the same line removed by several columns would stack its red.
		const unique = new Map<string, Mark>();
		for (const mark of removed) unique.set(mark.place, mark);
		base.mark(Array.from(unique.values()));
		for (const side of sides) side.mark();
		const all = [new Side(base, []), ...sides];
		// Wrapped lines break the line-count alignment, so the fill zones exist only while wrap is off.
		if (!wrapped) Strip.#align(all);
		for (const side of all) side.fill();
		this.#painted = painted;
	}

	static #align(sides: readonly Side[]): void {
		for (const { start, end } of Strip.#regions(sides)) {
			const target = Math.max(...sides.map(side => side.lines(start, end)));
			for (const side of sides) side.extend(start, end, target);
		}
	}

	static *#regions(sides: readonly Side[]): Iterable<Region> {
		const ranges = sides.flatMap(side => side.changes).map(change => change.original).sort((range, range2) => range.startLineNumber - range2.startLineNumber);
		const [first] = ranges;
		if (first === undefined) return;
		let start = first.startLineNumber;
		let end = start;
		for (const { startLineNumber, endLineNumberExclusive } of ranges) {
			if (startLineNumber > end) {
				yield new Region(start, end);
				start = startLineNumber;
			}
			end = Math.max(end, endLineNumberExclusive);
		}
		yield new Region(start, end);
	}
}
//#endregion
