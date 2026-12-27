"use strict";

import "adaptive-extender/web";
import { type PortableCell } from "adaptive-extender/web";
import { Settings, type SettingsScheme } from "../models/settings.js";

//#region Settings service
export class SettingsService extends EventTarget {
	static #key: string = "settings";
	#cell: PortableCell<typeof Settings> | null;
	#settings: Settings;

	constructor() {
		super();
		this.#cell = SettingsService.#open();
		this.#settings = this.#read();
	}

	// Storage can be blocked (private window, preview); the settings then last for this visit only.
	static #open(): PortableCell<typeof Settings> | null {
		try {
			return localStorage.openPortableCell(SettingsService.#key, Settings, new Settings());
		} catch {
			return null;
		}
	}

	#read(): Settings {
		const cell = this.#cell;
		if (cell === null) return new Settings();
		try {
			return cell.content;
		} catch {
			return new Settings();
		}
	}

	#write(settings: Settings): void {
		const cell = this.#cell;
		if (cell === null) return;
		try {
			cell.content = settings;
		} catch {
			this.#cell = null;
		}
	}

	get values(): SettingsScheme {
		return Settings.export<Settings, SettingsScheme>(this.#settings);
	}

	get settings(): Settings {
		return this.#settings;
	}

	adopt(values: object): void {
		const previous = this.values;
		const settings = Settings.import({ ...previous, ...values }, "settings");
		this.#settings = settings;
		if (JSON.stringify(previous) === JSON.stringify(this.values)) return;
		this.#write(settings);
		this.dispatchEvent(new Event("change"));
	}

	save(values: object): void {
		this.adopt(values);
		this.dispatchEvent(new Event("save"));
	}
}
//#endregion
