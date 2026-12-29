declare module "https://cdn.jsdelivr.net/npm/@shikijs/core@3.13.0/+esm" {
	export * from "@shikijs/core";
}

declare module "https://cdn.jsdelivr.net/npm/@shikijs/engine-javascript@3.13.0/+esm" {
	export * from "@shikijs/engine-javascript";
}

declare module "https://cdn.jsdelivr.net/npm/@shikijs/monaco@3.13.0/+esm" {
	export * from "@shikijs/monaco";
}

declare module "vs/editor/editor.main" {
	import { type IDisposable, type editor, type languages } from "monaco-editor";

	export interface MonacoEditors {
		create(container: HTMLElement, options: editor.IStandaloneEditorConstructionOptions): editor.IStandaloneCodeEditor;
		colorizeModelLine(model: editor.ITextModel, line: number): string;
		registerLinkOpener(opener: editor.ILinkOpener): IDisposable;
	}

	export interface LanguageDefaults {
		setModeConfiguration(configuration: languages.css.ModeConfiguration): void;
	}

	export interface TypescriptLanguages {
		typescriptDefaults: LanguageDefaults;
		javascriptDefaults: LanguageDefaults;
	}

	export interface CssLanguages {
		cssDefaults: LanguageDefaults;
		scssDefaults: LanguageDefaults;
		lessDefaults: LanguageDefaults;
	}

	export interface HtmlLanguages {
		htmlDefaults: LanguageDefaults;
		handlebarDefaults: LanguageDefaults;
		razorDefaults: LanguageDefaults;
	}

	export interface JsonLanguages {
		jsonDefaults: LanguageDefaults;
	}

	export interface MonacoLanguages {
		typescript: TypescriptLanguages;
		css: CssLanguages;
		html: HtmlLanguages;
		json: JsonLanguages;
		register(language: languages.ILanguageExtensionPoint): void;
	}

	export interface MonacoLibrary {
		editor: MonacoEditors;
		languages: MonacoLanguages;
	}
}

declare module "vs/editor/common/diff/linesDiffComputers" {
	import { type IRange } from "monaco-editor";

	export interface LineRange {
		startLineNumber: number;
		endLineNumberExclusive: number;
		length: number;
	}

	export interface RangeMapping {
		originalRange: IRange;
		modifiedRange: IRange;
	}

	export interface LineRangeMapping {
		original: LineRange;
		modified: LineRange;
		innerChanges: readonly RangeMapping[] | undefined;
	}

	export interface LinesDiffOptions {
		ignoreTrimWhitespace: boolean;
		maxComputationTimeMs: number;
		computeMoves: boolean;
	}

	export interface LinesDiff {
		changes: readonly LineRangeMapping[];
	}

	export interface LinesDiffComputer {
		computeDiff(original: string[], modified: string[], options: LinesDiffOptions): LinesDiff;
	}

	export interface LinesDiffComputers {
		getDefault(): LinesDiffComputer;
	}

	export interface MonacoDiffer {
		linesDiffComputers: LinesDiffComputers;
	}
}
