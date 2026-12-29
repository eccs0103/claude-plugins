"use strict";

import "adaptive-extender/web";
import { type BufferedCell } from "adaptive-extender/web";
import { Settings } from "../models/settings.js";
import { LegacyCell } from "./legacy-cell.js";

//#region Settings service
export class SettingsService extends EventTarget {
	static #legacy: string = "settings";
	static #key: string = "Card page\\Settings";
	#cell: BufferedCell<typeof Settings> | null = SettingsService.#open();
	#content: Settings = this.#cell?.content ?? new Settings();

	// Storage can be blocked (private window, preview); the settings then last for this visit only.
	static #open(): BufferedCell<typeof Settings> | null {
		try {
			const key = SettingsService.#key;
			LegacyCell.migrate(SettingsService.#legacy, key);
			return localStorage.openBufferedCell(key, Settings, new Settings(), { recover: true });
		} catch {
			return null;
		}
	}

	get content(): Settings {
		return this.#content;
	}

	async #store(): Promise<void> {
		try {
			await this.#cell?.save();
		} catch {
			this.#cell = null;
		}
	}

	adopt(settings: Settings): void {
		Object.assign(this.#content, settings);
		this.dispatchEvent(new Event("change"));
		void this.#store();
	}

	save(): void {
		this.dispatchEvent(new Event("change"));
		this.dispatchEvent(new Event("save"));
		void this.#store();
	}
}
//#endregion
