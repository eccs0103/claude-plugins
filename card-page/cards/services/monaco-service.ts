"use strict";

import "adaptive-extender/web";
import { URI } from "adaptive-extender/web";
import { type Uri, type editor } from "monaco-editor";
import { type LanguageInput } from "@shikijs/core";
import { type MonacoLibrary } from "vs/editor/editor.main";
import { type LineRangeMapping, type LinesDiffComputer, type MonacoDiffer } from "vs/editor/common/diff/linesDiffComputers";
import { Grammar } from "../models/grammar.js";
import { Theme } from "../models/theme.js";

//#region Module loader
export interface ModuleListener<T> {
	(module: T): void;
}

export interface FailureListener {
	(reason: unknown): void;
}

export interface LoaderPaths {
	vs: string;
}

export interface LoaderStyles {
	disabled: boolean;
}

export interface LoaderOptions {
	["paths"]: LoaderPaths;
	["vs/css"]: LoaderStyles;
}

export interface ModuleLoader {
	<T>(names: readonly string[], onLoad: ModuleListener<T>, onError: FailureListener): void;
	config(options: LoaderOptions): void;
}

declare global {
	export interface Window {
		require: ModuleLoader | undefined;
	}
}
//#endregion

//#region Monaco workers
class MonacoWorkers {
	#code: string;

	constructor(base: URI) {
		const main = new URI("vs/base/worker/workerMain.js", base);
		this.#code = `self.MonacoEnvironment = { baseUrl: "${base.href}" }; importScripts("${main.href}");`;
	}

	getWorkerUrl(): string {
		return URL.createObjectURL(new Blob([this.#code], { type: "text/javascript" }));
	}
}
//#endregion

//#region Page links
// Monaco opens a link with window.open, and that tab keeps the artifact's sandbox and stays blocked; the viewer opens an ordinary link itself, but hears its click only inside the document.
class PageLinks {
	open(resource: Uri): boolean {
		const anchor = document.createElement("a");
		anchor.href = resource.toString(true);
		anchor.target = "_blank";
		anchor.rel = "noopener";
		document.body.append(anchor);
		anchor.click();
		anchor.remove();
		return true;
	}
}
//#endregion

//#region Monaco service
class PaneSize {
	width: number;
	height: number;

	constructor({ clientWidth, clientHeight }: HTMLElement) {
		this.width = clientWidth;
		this.height = clientHeight;
	}
}

// Read before any editor of the row is built: each new editor makes the next read lay out the whole page again.
export class PaneOptions {
	language: string;
	dimension: PaneSize;
	fontSize: number;
	lineDecorationsWidth: number;

	constructor(divEditor: HTMLElement, language: string) {
		const { fontSize, lineHeight } = getComputedStyle(divEditor);
		this.language = language;
		this.dimension = new PaneSize(divEditor);
		this.fontSize = parseFloat(fontSize);
		this.lineDecorationsWidth = parseFloat(lineHeight);
	}
}

export class MonacoService {
	static #base: URI = new URI("https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.2/min/");
	static #languages: URI = new URI("https://cdn.jsdelivr.net/npm/@shikijs/langs@3.13.0/dist/");
	static #theme: string = "vs2019-dark";
	static #plain: ReadonlySet<string> = new Set(["plaintext", "text"]);
	static #fenced: ReadonlySet<string> = new Set(["csharp", "css", "html", "javascript", "typescript"]);
	static #patience: number = 5000;
	#library: MonacoLibrary;
	#computer: LinesDiffComputer;
	#mistakes: readonly string[];

	constructor(library: MonacoLibrary, computer: LinesDiffComputer, mistakes: readonly string[]) {
		this.#library = library;
		this.#computer = computer;
		this.#mistakes = mistakes;
	}

	static async #script({ href }: URI): Promise<void> {
		const script = document.createElement("script");
		script.src = href;
		await Promise.withSignal((signal, resolve, reject) => {
			script.addEventListener("load", event => resolve(), { signal });
			script.addEventListener("error", event => reject(new ReferenceError(`Unable to load '${href}'`)), { signal });
			document.head.append(script);
		});
	}

	static get #loader(): ModuleLoader {
		return ReferenceError.suppress(window.require, "The Monaco loader is missing");
	}

	static async #module<T>(name: string): Promise<T> {
		const { promise, resolve, reject } = Promise.withResolvers<T>();
		MonacoService.#loader([name], resolve, reject);
		return await promise;
	}

	static async #main(): Promise<MonacoLibrary> {
		const base = MonacoService.#base;
		await MonacoService.#script(new URI("vs/loader.min.js", base));
		MonacoService.#loader.config({ ["paths"]: { vs: new URI("vs", base).href }, ["vs/css"]: { disabled: true } });
		return await MonacoService.#module("vs/editor/editor.main");
	}

	// Shiki's own languages come first; any other one is published beside the page.
	static async #grammar(id: string): Promise<LanguageInput> {
		try {
			return await import(/* @vite-ignore */ new URI(`${id}.mjs/+esm`, MonacoService.#languages).href);
		} catch {
			return await MonacoService.#published(id);
		}
	}

	static async #published(id: string): Promise<LanguageInput> {
		const file = `${id}.tmLanguage.json`;
		try {
			const response = await fetch(file);
			if (!response.ok) throw new ReferenceError(`'${file}' answered ${response.status}`);
			const grammar = Grammar.import(await response.json(), file);
			grammar.name = id;
			const language: LanguageInput = Grammar.export(grammar);
			// Shiki stops for every language when it refuses one grammar, so a published one is tried alone first.
			const [{ createHighlighterCore }, { createJavaScriptRegexEngine }] = await Promise.all([
				import("https://cdn.jsdelivr.net/npm/@shikijs/core@3.13.0/+esm"),
				import("https://cdn.jsdelivr.net/npm/@shikijs/engine-javascript@3.13.0/+esm"),
			]);
			await createHighlighterCore({ themes: [], langs: [language], engine: createJavaScriptRegexEngine({ forgiving: true }) });
			return language;
		} catch (reason) {
			throw new ReferenceError(`Language '${id}' is unknown, and '${file}' beside the page is missing or damaged`, { cause: reason });
		}
	}

	static async load(theme: Theme, languages: ReadonlySet<string>): Promise<MonacoService> {
		const used = languages.has("markdown") ? languages.union(MonacoService.#fenced) : languages;
		const ids = used.difference(MonacoService.#plain);
		window.MonacoEnvironment = new MonacoWorkers(MonacoService.#base);
		const [library, { createHighlighterCore }, { createJavaScriptRegexEngine }, { shikiToMonaco }, grammars] = await Promise.all([
			MonacoService.#main(),
			import("https://cdn.jsdelivr.net/npm/@shikijs/core@3.13.0/+esm"),
			import("https://cdn.jsdelivr.net/npm/@shikijs/engine-javascript@3.13.0/+esm"),
			import("https://cdn.jsdelivr.net/npm/@shikijs/monaco@3.13.0/+esm"),
			Promise.allSettled(Array.from(ids, id => MonacoService.#grammar(id))),
		]);
		const langs = grammars.filter(grammar => grammar.status === "fulfilled").map(grammar => grammar.value);
		const mistakes = grammars.filter(grammar => grammar.status === "rejected").map(grammar => Error.from(grammar.reason).message);
		const { linesDiffComputers } = await MonacoService.#module<MonacoDiffer>("vs/editor/common/diff/linesDiffComputers");
		// Monaco refuses a theme name with spaces, so the theme gets its own.
		const highlighter = await createHighlighterCore({ themes: [{ ...Theme.export(theme), name: MonacoService.#theme, type: "dark" }], langs, engine: createJavaScriptRegexEngine({ forgiving: true }) });
		for (const id of highlighter.getLoadedLanguages()) library.languages.register({ id });
		shikiToMonaco(highlighter, library);
		library.editor.registerLinkOpener(new PageLinks());
		// Monaco's language services are for editing: they strike names through, add colour boxes and popups, and replace Shiki's JSON colours.
		const { typescript, css, html, json } = library.languages;
		for (const defaults of [typescript.typescriptDefaults, typescript.javascriptDefaults, css.cssDefaults, css.scssDefaults, css.lessDefaults, html.htmlDefaults, html.handlebarDefaults, html.razorDefaults, json.jsonDefaults]) defaults.setModeConfiguration({});
		return new MonacoService(library, linesDiffComputers.getDefault(), mistakes);
	}

	get mistakes(): readonly string[] {
		return this.#mistakes;
	}

	open(divEditor: HTMLDivElement, value: string, options: PaneOptions): editor.IStandaloneCodeEditor {
		const { editor: library } = this.#library;
		divEditor.replaceChildren();
		const editor = library.create(divEditor, { ...options, value, theme: MonacoService.#theme, readOnly: true, domReadOnly: true, tabIndex: -1, matchBrackets: "never", occurrencesHighlight: "off", selectionHighlight: false, emptySelectionClipboard: false, minimap: { enabled: false }, scrollBeyondLastLine: false, lineNumbersMinChars: 3, folding: false, glyphMargin: false, renderLineHighlight: "none", overviewRulerLanes: 0, overviewRulerBorder: false, hideCursorInOverviewRuler: true, contextmenu: false, automaticLayout: true, stickyScroll: { enabled: false }, scrollbar: { vertical: "hidden", horizontal: "auto", alwaysConsumeMouseWheel: false } });
		const model = editor.getModel();
		// Monaco colours a new editor only in idle time, seconds late when many open together; asking for the last line colours all of it now.
		if (model !== null) library.colorizeModelLine(model, model.getLineCount());
		return editor;
	}

	compare(original: string[], modified: string[]): readonly LineRangeMapping[] {
		return this.#computer.computeDiff(original, modified, { ignoreTrimWhitespace: false, maxComputationTimeMs: MonacoService.#patience, computeMoves: false }).changes;
	}
}
//#endregion
