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

export enum Space {
	outside = "outside",
	inside = "inside",
}

export enum Power {
	on = "on",
	off = "off",
}

export interface SettingsScheme {
	look: string;
	space: string;
	describe: string;
	why: string;
	fold: string;
	wrap: string;
}

export class Settings extends Model {
	@Field(Enum.Of(Look), { name: "look" })
	look: Look;

	@Field(Enum.Of(Space), { name: "space" })
	space: Space;

	@Field(Enum.Of(Visibility), { name: "describe" })
	describe: Visibility;

	@Field(Enum.Of(Visibility), { name: "why" })
	why: Visibility;

	@Field(Enum.Of(Power), { name: "fold" })
	fold: Power;

	@Field(Enum.Of(Power), { name: "wrap" })
	wrap: Power;

	constructor() {
		super();
		this.look = Look.line;
		this.space = Space.outside;
		this.describe = Visibility.show;
		this.why = Visibility.show;
		this.fold = Power.on;
		this.wrap = Power.off;
	}
}
//#endregion
