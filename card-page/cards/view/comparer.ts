"use strict";

import "adaptive-extender/web";
import type { editor } from "monaco-editor";
import { type MonacoLibrary } from "../services/monaco-loader.js";
import { Markup } from "./markup.js";

//#region Change
export class Change {
	#line: editor.ILineChange;

	constructor(line: editor.ILineChange) {
		this.#line = line;
	}

	static #count(start: number, end: number): number {
		return end === 0 ? 0 : end - start + 1;
	}

	get start(): number {
		const { originalStartLineNumber: start, originalEndLineNumber: end } = this.#line;
		return end === 0 ? start + 1 : start;
	}

	get end(): number {
		const { originalStartLineNumber: start, originalEndLineNumber: end } = this.#line;
		return end === 0 ? start + 1 : end + 1;
	}

	get growth(): number {
		const line = this.#line;
		return Change.#count(line.modifiedStartLineNumber, line.modifiedEndLineNumber) - Change.#count(line.originalStartLineNumber, line.originalEndLineNumber);
	}

	*#marks(monaco: MonacoLibrary, kind: string, sign: string, start: number, end: number): Iterable<editor.IModelDeltaDecoration> {
		for (let index = 0; index < Change.#count(start, end); index++) {
			yield { range: new monaco.Range(start + index, 1, start + index, 1), options: { isWholeLine: true, className: `line-${kind}`, linesDecorationsClassName: `${kind}-sign codicon codicon-${sign}` } };
		}
	}

	*removed(monaco: MonacoLibrary): Iterable<editor.IModelDeltaDecoration> {
		const { originalStartLineNumber, originalEndLineNumber, charChanges } = this.#line;
		yield* this.#marks(monaco, "delete", "remove", originalStartLineNumber, originalEndLineNumber);
		for (const part of charChanges ?? []) {
			if (part.originalEndLineNumber > 0) yield { range: new monaco.Range(part.originalStartLineNumber, part.originalStartColumn, part.originalEndLineNumber, part.originalEndColumn), options: { inlineClassName: "char-delete" } };
		}
	}

	*added(monaco: MonacoLibrary): Iterable<editor.IModelDeltaDecoration> {
		const { modifiedStartLineNumber, modifiedEndLineNumber, charChanges } = this.#line;
		yield* this.#marks(monaco, "insert", "add", modifiedStartLineNumber, modifiedEndLineNumber);
		for (const part of charChanges ?? []) {
			if (part.modifiedEndLineNumber > 0) yield { range: new monaco.Range(part.modifiedStartLineNumber, part.modifiedStartColumn, part.modifiedEndLineNumber, part.modifiedEndColumn), options: { inlineClassName: "char-insert" } };
		}
	}
}
//#endregion

//#region Comparer
export class Comparer {
	#monaco: MonacoLibrary;
	#divHidden: HTMLDivElement;

	constructor(monaco: MonacoLibrary) {
		this.#monaco = monaco;
		const divHidden = Markup.create("div", "comparer", null);
		document.body.append(divHidden);
		this.#divHidden = divHidden;
	}

	// Two diff editors at once in one element throw "Element already has context attribute", so each pair gets its own.
	async compare(left: string, right: string, language: string): Promise<readonly Change[]> {
		if (left === right) return [];
		const { editor } = this.#monaco;
		const original = editor.createModel(left, language);
		const modified = editor.createModel(right, language);
		const divDiff = this.#divHidden.appendChild(Markup.create("div", "diff", null));
		const diff = editor.createDiffEditor(divDiff, { renderSideBySide: true, ignoreTrimWhitespace: false });
		diff.setModel({ original, modified });
		const { promise, resolve } = Promise.withResolvers<void>();
		diff.onDidUpdateDiff(resolve);
		await promise;
		const lines = diff.getLineChanges() ?? [];
		diff.dispose();
		divDiff.remove();
		original.dispose();
		modified.dispose();
		return lines.map(line => new Change(line));
	}
}
//#endregion
