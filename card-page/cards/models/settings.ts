"use strict";

import "adaptive-extender/core";
import { Enum, Field, Model } from "adaptive-extender/core";

//#region Settings
export enum Look {
	line = "line",
	panel = "panel",
}

export enum Visibility {
	show = "show",
	hover = "hover",
	hide = "hide",
}

export enum Power {
	on = "on",
	off = "off",
}

export enum Opening {
	all = "all",
	one = "one",
	none = "none",
}

export interface SettingsScheme {
	look: string;
	describe: string;
	open: string;
	fold: string;
	wrap: string;
}

export class Settings extends Model {
	@Field(Enum.Of(Look), { name: "look" })
	look: Look;

	@Field(Enum.Of(Visibility), { name: "describe" })
	describe: Visibility;

	@Field(Enum.Of(Opening), { name: "open" })
	open: Opening;

	@Field(Enum.Of(Power), { name: "fold" })
	fold: Power;

	@Field(Enum.Of(Power), { name: "wrap" })
	wrap: Power;

	constructor() {
		super();
		this.look = Look.line;
		this.describe = Visibility.show;
		this.open = Opening.all;
		this.fold = Power.on;
		this.wrap = Power.off;
	}

	equals({ look, describe, open, fold, wrap }: Settings): boolean {
		return this.look === look && this.describe === describe && this.open === open && this.fold === fold && this.wrap === wrap;
	}
}
//#endregion

//#region Settings message
export interface SettingsMessageScheme {
	settings: SettingsScheme;
}

export class SettingsMessage extends Model {
	@Field(Settings, { name: "settings" })
	settings: Settings;

	constructor();
	constructor(settings: Settings);
	constructor(settings?: Settings) {
		super();
		if (settings === undefined) return;
		this.settings = settings;
	}
}
//#endregion

//#region Failure message
export interface FailureMessageScheme {
	error: string;
}

export class FailureMessage extends Model {
	@Field(String, { name: "error" })
	text: string;

	constructor();
	constructor(text: string);
	constructor(text?: string) {
		super();
		if (text === undefined) return;
		this.text = text;
	}
}
//#endregion
