"use strict";

import "adaptive-extender/core";
import { Deferred, Field, Model, Optional } from "adaptive-extender/core";

//#region Grammar rule
// A note such as "comment": "…" can stand between the captures; it is not a rule.
export class RuleRecord {
	static import(source: any, name: string): Map<string, GrammarRule> {
		const rules = Object.entries(Object.import(source, name)).filter(([, rule]) => rule instanceof Object);
		return Map.AsRecord<GrammarRule, GrammarRuleScheme>(GrammarRule).import(Object.fromEntries(rules), name);
	}

	static export(rules: Map<string, GrammarRule>): Record<string, GrammarRuleScheme> {
		return Map.AsRecord<GrammarRule, GrammarRuleScheme>(GrammarRule).export(rules);
	}
}

// Grammars write this one as true or as 1.
export class Flag {
	static import(source: any, name: string): boolean {
		return typeof source === "number" ? source !== 0 : Boolean.import(source, name);
	}

	static export(flag: boolean): boolean {
		return flag;
	}
}

export interface GrammarRuleScheme {
	name: string | undefined;
	contentName: string | undefined;
	include: string | undefined;
	match: string | undefined;
	begin: string | undefined;
	end: string | undefined;
	while: string | undefined;
	applyEndPatternLast: boolean | undefined;
	captures: Record<string, GrammarRuleScheme> | undefined;
	beginCaptures: Record<string, GrammarRuleScheme> | undefined;
	endCaptures: Record<string, GrammarRuleScheme> | undefined;
	whileCaptures: Record<string, GrammarRuleScheme> | undefined;
	patterns: GrammarRuleScheme[] | undefined;
	repository: Record<string, GrammarRuleScheme> | undefined;
}

export class GrammarRule extends Model {
	@Field(Optional.Of(String), { name: "name" })
	name: string | undefined;

	@Field(Optional.Of(String), { name: "contentName" })
	content: string | undefined;

	@Field(Optional.Of(String), { name: "include" })
	include: string | undefined;

	@Field(Optional.Of(String), { name: "match" })
	match: string | undefined;

	@Field(Optional.Of(String), { name: "begin" })
	begin: string | undefined;

	@Field(Optional.Of(String), { name: "end" })
	end: string | undefined;

	@Field(Optional.Of(String), { name: "while" })
	while: string | undefined;

	@Field(Optional.Of(Flag), { name: "applyEndPatternLast" })
	late: boolean | undefined;

	@Field(Optional.Of(RuleRecord), { name: "captures" })
	captures: Map<string, GrammarRule> | undefined;

	@Field(Optional.Of(RuleRecord), { name: "beginCaptures" })
	beginCaptures: Map<string, GrammarRule> | undefined;

	@Field(Optional.Of(RuleRecord), { name: "endCaptures" })
	endCaptures: Map<string, GrammarRule> | undefined;

	@Field(Optional.Of(RuleRecord), { name: "whileCaptures" })
	whileCaptures: Map<string, GrammarRule> | undefined;

	@Field(Optional.Of(Array.Of(Deferred<GrammarRule, GrammarRuleScheme>(_ => GrammarRule))), { name: "patterns" })
	patterns: GrammarRule[] | undefined;

	@Field(Optional.Of(RuleRecord), { name: "repository" })
	repository: Map<string, GrammarRule> | undefined;
}
//#endregion

//#region Grammar
export interface GrammarScheme extends GrammarRuleScheme {
	scopeName: string;
	injectionSelector: string | undefined;
	injections: Record<string, GrammarRuleScheme> | undefined;
	embeddedLangs: string[];
}

export class Grammar extends GrammarRule {
	@Field(String, { name: "scopeName" })
	scope: string;

	@Field(Optional.Of(String), { name: "injectionSelector" })
	selector: string | undefined;

	@Field(Optional.Of(RuleRecord), { name: "injections" })
	injections: Map<string, GrammarRule> | undefined;

	@Field(Array.Of(String), { name: "embeddedLangs" })
	languages: string[];

	constructor() {
		super();
		this.languages = [];
	}
}
//#endregion
