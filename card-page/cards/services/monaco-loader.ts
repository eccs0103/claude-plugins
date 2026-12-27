"use strict";

import "adaptive-extender/web";
import type * as Monaco from "monaco-editor";
import { type LanguageRegistration, type ThemeRegistrationAny } from "@shikijs/core";

//#region Monaco loader
export type MonacoLibrary = typeof Monaco;

interface ModuleCallback {
	(): void;
}

interface ModuleLoader {
	(names: readonly string[], onLoad: ModuleCallback, onError: ErrorCallback): void;
	config(options: object): void;
}

interface ErrorCallback {
	(reason: unknown): void;
}

declare global {
	interface Window {
		require?: ModuleLoader;
		monaco?: MonacoLibrary;
	}
}

export class MonacoLoader {
	static #base: string = "https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.2/min";
	static #theme: string = "vs2019-dark";
	static #known: readonly string[] = Object.freeze(["csharp", "css", "markdown", "html", "javascript"]);
	static #plain: string = "plaintext";

	static get theme(): string {
		return MonacoLoader.#theme;
	}

	static #prepare(): void {
		const base = MonacoLoader.#base;
		const code = `self.MonacoEnvironment = { baseUrl: "${base}/" }; importScripts("${base}/vs/base/worker/workerMain.js");`;
		window.MonacoEnvironment = { getWorkerUrl: () => URL.createObjectURL(new Blob([code], { type: "text/javascript" })) };
	}

	static async #script(source: string): Promise<void> {
		const script = document.createElement("script");
		script.src = source;
		const { promise, resolve, reject } = Promise.withResolvers<void>();
		script.addEventListener("load", event => resolve());
		script.addEventListener("error", event => reject(new ReferenceError(`Unable to load '${source}'`)));
		document.head.append(script);
		await promise;
	}

	static async #library(): Promise<MonacoLibrary> {
		const base = MonacoLoader.#base;
		await MonacoLoader.#script(`${base}/vs/loader.min.js`);
		const loader = ReferenceError.suppress(window.require, "The Monaco loader is missing");
		loader.config({ paths: { vs: `${base}/vs` }, "vs/css": { disabled: true } });
		const { promise, resolve, reject } = Promise.withResolvers<void>();
		loader(["vs/editor/editor.main"], resolve, reject);
		await promise;
		return ReferenceError.suppress(window.monaco, "Monaco is missing after its load");
	}

	static async #grammar(id: string): Promise<LanguageRegistration> {
		const response = await fetch(`${id}.tmLanguage.json`);
		if (!response.ok) throw new ReferenceError(`Grammar '${id}.tmLanguage.json' is not published beside the page`);
		return { ...await response.json(), name: id };
	}

	static async #colour(monaco: MonacoLibrary, theme: ThemeRegistrationAny, languages: Iterable<string>): Promise<void> {
		const [{ createHighlighterCore }, { createJavaScriptRegexEngine }, { shikiToMonaco }, csharp, css, markdown, html, javascript] = await Promise.all([
			import("https://cdn.jsdelivr.net/npm/@shikijs/core@3.13.0/+esm"),
			import("https://cdn.jsdelivr.net/npm/@shikijs/engine-javascript@3.13.0/+esm"),
			import("https://cdn.jsdelivr.net/npm/@shikijs/monaco@3.13.0/+esm"),
			import("https://cdn.jsdelivr.net/npm/@shikijs/langs@3.13.0/dist/csharp.mjs/+esm"),
			import("https://cdn.jsdelivr.net/npm/@shikijs/langs@3.13.0/dist/css.mjs/+esm"),
			import("https://cdn.jsdelivr.net/npm/@shikijs/langs@3.13.0/dist/markdown.mjs/+esm"),
			import("https://cdn.jsdelivr.net/npm/@shikijs/langs@3.13.0/dist/html.mjs/+esm"),
			import("https://cdn.jsdelivr.net/npm/@shikijs/langs@3.13.0/dist/javascript.mjs/+esm"),
		]);
		const known = MonacoLoader.#known;
		const extra = Array.from(languages).filter(id => id !== MonacoLoader.#plain && !known.includes(id));
		const grammars = await Promise.all(extra.map(id => MonacoLoader.#grammar(id)));
		const langs = [csharp.default, css.default, markdown.default, html.default, javascript.default, ...grammars];
		// Monaco refuses a theme name with spaces, so the theme gets its own.
		const themes = [{ ...theme, name: MonacoLoader.#theme, type: "dark" as const }];
		const highlighter = await createHighlighterCore({ themes, langs, engine: createJavaScriptRegexEngine({ forgiving: true }) });
		for (const id of [...known, ...extra]) monaco.languages.register({ id });
		shikiToMonaco(highlighter, monaco);
		monaco.editor.setTheme(MonacoLoader.#theme);
	}

	static async load(theme: ThemeRegistrationAny, languages: Iterable<string>): Promise<MonacoLibrary> {
		MonacoLoader.#prepare();
		const monaco = await MonacoLoader.#library();
		await MonacoLoader.#colour(monaco, theme, languages);
		return monaco;
	}
}
//#endregion
