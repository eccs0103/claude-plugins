"use strict";

import "adaptive-extender/web";
import type { editor } from "monaco-editor";
import { MonacoLoader, type MonacoLibrary } from "../services/monaco-loader.js";
import { type CellView, type RowView } from "./cell-view.js";
import { type Change, type Comparer } from "./comparer.js";
import { Markup } from "./markup.js";

//#region Pane
export class Pane {
	static #digits: number = 3;
	#letter: string;
	#text: string;
	#editor: editor.IStandaloneCodeEditor;
	#marks: editor.IEditorDecorationsCollection;
	#zones: string[] = [];

	constructor(monaco: MonacoLibrary, { letter, text }: CellView, divEditor: HTMLDivElement, language: string) {
		const { fontSize, lineHeight } = getComputedStyle(divEditor);
		divEditor.replaceChildren();
		const editor = monaco.editor.create(divEditor, { value: text, language, theme: MonacoLoader.theme, readOnly: true, domReadOnly: true, minimap: { enabled: false }, scrollBeyondLastLine: false, wordWrap: Pane.#wrapped ? "on" : "off", fontSize: parseFloat(fontSize), lineNumbersMinChars: Pane.#digits, folding: false, glyphMargin: false, lineDecorationsWidth: parseFloat(lineHeight), renderLineHighlight: "none", overviewRulerLanes: 0, overviewRulerBorder: false, hideCursorInOverviewRuler: true, contextmenu: false, automaticLayout: true, scrollbar: { vertical: "hidden", horizontal: "auto", alwaysConsumeMouseWheel: false } });
		this.#letter = letter;
		this.#text = text;
		this.#editor = editor;
		this.#marks = editor.createDecorationsCollection();
		editor.onDidContentSizeChange(event => this.#resize(divEditor));
		this.#resize(divEditor);
	}

	static get #wrapped(): boolean {
		return document.documentElement.dataset["wrap"] === "on";
	}

	#resize(divEditor: HTMLDivElement): void {
		divEditor.style.setProperty("--size-content", `${this.#editor.getContentHeight()}px`);
	}

	get letter(): string {
		return this.#letter;
	}

	get text(): string {
		return this.#text;
	}

	get editor(): editor.IStandaloneCodeEditor {
		return this.#editor;
	}

	get wrapped(): boolean {
		return Pane.#wrapped;
	}

	get #tab(): number {
		return this.#editor.getModel()?.getOptions().tabSize ?? 0;
	}

	get columns(): number {
		const tab = " ".repeat(this.#tab);
		return Math.max(...this.#text.split(/\r?\n/).map(line => line.replaceAll("\t", tab).length));
	}

	// scrollBeyondLastColumn pads the shorter panes so all of them reach the same far end.
	widen(widest: number): void {
		this.#editor.updateOptions({ scrollBeyondLastColumn: this.#tab + widest - this.columns });
	}

	wrap(): void {
		this.#editor.updateOptions({ wordWrap: Pane.#wrapped ? "on" : "off" });
	}

	mark(marks: readonly editor.IModelDeltaDecoration[]): void {
		this.#marks.set(marks);
	}

	clear(): void {
		const zones = this.#zones.splice(0);
		this.#editor.changeViewZones((accessor) => {
			for (const zone of zones) accessor.removeZone(zone);
		});
	}

	fill(line: number, lines: number): void {
		this.#editor.changeViewZones(accessor => this.#zones.push(accessor.addZone({ afterLineNumber: line, heightInLines: lines, domNode: Markup.create("div", "diagonal-fill", null) })));
	}
}
//#endregion

//#region Side
class Side {
	#pane: Pane;
	#changes: readonly Change[];

	constructor(pane: Pane, changes: readonly Change[]) {
		this.#pane = pane;
		this.#changes = changes;
	}

	get changes(): readonly Change[] {
		return this.#changes;
	}

	lines(start: number, end: number): number {
		return this.#changes.filter(change => change.start >= start && change.end <= end).reduce((sum, change) => sum + change.growth, end - start);
	}

	fill(start: number, end: number, target: number): void {
		const lines = this.lines(start, end);
		if (lines >= target) return;
		const last = this.#changes.filter(change => change.end <= end).reduce((sum, change) => sum + change.growth, end - 1);
		this.#pane.fill(last, target - lines);
	}

	mark(monaco: MonacoLibrary): void {
		this.#pane.mark(this.#changes.flatMap(change => Array.from(change.added(monaco))));
	}
}
//#endregion

//#region Strip
export class Strip {
	#language: string;
	#panes: readonly Pane[];
	#cache: Map<string, Promise<readonly Change[]>> = new Map();
	#turn: number = 0;

	constructor(monaco: MonacoLibrary, { language, cells }: RowView) {
		const panes: Pane[] = [];
		for (const cell of cells) {
			const { editor } = cell;
			if (editor !== null) panes.push(new Pane(monaco, cell, editor, language));
		}
		this.#language = language;
		this.#panes = panes;
		this.#link();
	}

	// Every pane of a code row scrolls sideways together.
	#link(): void {
		const panes = this.#panes;
		let offset = 0;
		let busy = false;
		const follow = (): void => {
			busy = true;
			for (const { editor } of panes) editor.setScrollLeft(offset);
			busy = false;
		};
		const widest = Math.max(...panes.map(pane => pane.columns));
		for (const pane of panes) {
			const { editor } = pane;
			pane.widen(widest);
			editor.onDidScrollChange((event) => {
				if (busy || !event.scrollLeftChanged || !editor.getContainerDomNode().checkVisibility()) return;
				offset = event.scrollLeft;
				follow();
			});
			editor.onDidLayoutChange(event => follow());
		}
	}

	#compare(comparer: Comparer, base: Pane, pane: Pane): Promise<readonly Change[]> {
		const cache = this.#cache;
		const key = `${base.letter} ${pane.letter}`;
		const found = cache.get(key) ?? comparer.compare(base.text, pane.text, this.#language);
		cache.set(key, found);
		return found;
	}

	wrap(): void {
		for (const pane of this.#panes) pane.wrap();
	}

	// The first shown pane is the base the others are marked and aligned against; a newer call cancels an older one that still waits for its diff.
	async paint(monaco: MonacoLibrary, comparer: Comparer, shown: readonly string[]): Promise<void> {
		const turn = ++this.#turn;
		const panes = this.#panes;
		const [base, ...others] = panes.filter(pane => shown.includes(pane.letter));
		if (base === undefined) return;
		const sides = await Promise.all(others.map(async pane => new Side(pane, await this.#compare(comparer, base, pane))));
		if (turn !== this.#turn) return;
		const removed = sides.flatMap(side => side.changes.flatMap(change => Array.from(change.removed(monaco))));
		// One mark per place: the same line removed by several columns would stack its red.
		base.mark(Array.from(new Map(removed.map(mark => [`${mark.range} ${mark.options.className}`, mark])).values()));
		for (const side of sides) side.mark(monaco);
		for (const pane of panes) pane.clear();
		// Wrapped lines break the line-count alignment, so the fill zones exist only while wrap is off.
		if (!base.wrapped) Strip.#align([new Side(base, []), ...sides]);
	}

	static #align(sides: readonly Side[]): void {
		for (const [start, end] of Strip.#regions(sides)) {
			const target = Math.max(...sides.map(side => side.lines(start, end)));
			for (const side of sides) side.fill(start, end, target);
		}
	}

	static *#regions(sides: readonly Side[]): Iterable<readonly [number, number]> {
		const changes = sides.flatMap(side => side.changes).sort((change, change2) => change.start - change2.start);
		const [first] = changes;
		if (first === undefined) return;
		let { start, end } = first;
		for (const change of changes) {
			if (change.start > end) {
				yield [start, end];
				({ start, end } = change);
			}
			end = Math.max(end, change.end);
		}
		yield [start, end];
	}
}
//#endregion
