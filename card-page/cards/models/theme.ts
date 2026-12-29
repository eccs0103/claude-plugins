"use strict";

import "adaptive-extender/core";
import { Field, Model, Optional } from "adaptive-extender/core";

//#region Scopes
// A theme writes one scope, several with commas between them, or a list.
export class Scopes {
	static import(source: any, name: string): string[] {
		if (typeof source !== "string") return Array.Of(String).import(source, name);
		return source.replace(/^,+|,+$/g, String.empty).split(",").map(scope => scope.trim());
	}

	static export(scopes: string[]): string[] {
		return Array.Of(String).export(scopes);
	}
}
//#endregion

//#region Paint
// Some themes list several colours for one place; the first one counts.
export class Paint {
	static import(source: any, name: string): string {
		return String.import(Array.isArray(source) ? source.at(0) : source, name);
	}

	static export(color: string): string {
		return color;
	}
}
//#endregion

//#region Ink
export interface InkScheme {
	foreground: string | undefined;
	background: string | undefined;
	fontStyle: string | undefined;
}

export class Ink extends Model {
	@Field(Optional.Of(String), { name: "foreground" })
	foreground: string | undefined;

	@Field(Optional.Of(String), { name: "background" })
	background: string | undefined;

	@Field(Optional.Of(String), { name: "fontStyle" })
	style: string | undefined;
}
//#endregion

//#region Theme
export interface ThemeRuleScheme {
	name: string | undefined;
	scope: string[] | undefined;
	settings: InkScheme;
}

export class ThemeRule extends Model {
	@Field(Optional.Of(String), { name: "name" })
	name: string | undefined;

	@Field(Optional.Of(Scopes), { name: "scope" })
	scopes: string[] | undefined;

	@Field(Ink, { name: "settings" })
	ink: Ink;
}

export interface ThemeScheme {
	colors: Record<string, string>;
	tokenColors: ThemeRuleScheme[];
}

export class Theme extends Model {
	@Field(Map.AsRecord(Paint), { name: "colors" })
	colors: Map<string, string>;

	@Field(Array.Of(ThemeRule), { name: "tokenColors" })
	rules: ThemeRule[];

	constructor() {
		super();
		this.colors = new Map();
		this.rules = [];
	}

	static parse(text: string): Theme {
		return Theme.import(JSON.parse(text), "theme");
	}
}
//#endregion
