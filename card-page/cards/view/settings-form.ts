"use strict";

import "adaptive-extender/web";
import { Power, type SettingsScheme } from "../models/settings.js";
import { type SettingsService } from "../services/settings-service.js";

//#region Settings form
export class SettingsForm {
	#form: HTMLFormElement;

	constructor(form: HTMLFormElement, service: SettingsService) {
		this.#form = form;
		this.#fill(service.values);
		form.addEventListener("change", event => service.save(this.#values));
		service.addEventListener("change", event => this.#fill(service.values));
		document.addEventListener("keydown", event => this.#press(event, service));
	}

	#press(event: KeyboardEvent, service: SettingsService): void {
		if (!event.altKey || event.code !== "KeyZ") return;
		event.preventDefault();
		const wrap = service.settings.wrap === Power.on ? Power.off : Power.on;
		service.save({ wrap });
	}

	get #values(): object {
		const values = new Map<string, string>();
		for (const control of this.#form.elements) {
			if (control instanceof HTMLSelectElement) values.set(control.name, control.value);
			if (control instanceof HTMLInputElement) values.set(control.name, control.checked ? Power.on : Power.off);
		}
		return Object.fromEntries(values);
	}

	#fill(values: SettingsScheme): void {
		const { elements } = this.#form;
		for (const [name, value] of Object.entries(values)) {
			const control = elements.namedItem(name);
			if (control instanceof HTMLSelectElement) control.value = value;
			if (control instanceof HTMLInputElement) control.checked = value === Power.on;
		}
		Object.assign(document.documentElement.dataset, values);
	}
}
//#endregion
