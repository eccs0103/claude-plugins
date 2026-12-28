"use strict";

import "adaptive-extender/web";
import { Power, Visibility, type SettingsScheme } from "../models/settings.js";
import { type SettingsService } from "../services/settings-service.js";
import { HintView } from "./hint-view.js";

//#region Settings form
export class SettingsForm {
	#form: HTMLFormElement;

	constructor(form: HTMLFormElement, service: SettingsService) {
		this.#form = form;
		if (!HintView.supported) form.getElement(HTMLOptionElement, `option[value="${Visibility.hover}"]`).remove();
		this.#fill(service.values);
		form.addEventListener("change", event => service.save(this.#read(event.target)));
		service.addEventListener("change", event => this.#fill(service.values));
		document.addEventListener("keydown", event => this.#press(event, service));
	}

	#press(event: KeyboardEvent, service: SettingsService): void {
		if (!event.altKey || event.code !== "KeyZ") return;
		event.preventDefault();
		const wrap = service.settings.wrap === Power.on ? Power.off : Power.on;
		service.save({ wrap });
	}

	// Only the changed setting is saved: every browser shares the settings, and this one may not offer all their values.
	#read(control: EventTarget | null): object {
		if (control instanceof HTMLSelectElement) return { [control.name]: control.value };
		if (control instanceof HTMLInputElement) return { [control.name]: control.checked ? Power.on : Power.off };
		return {};
	}

	#fill(values: SettingsScheme): void {
		if (!HintView.supported && values.describe === Visibility.hover) values.describe = Visibility.show;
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
