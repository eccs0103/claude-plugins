"use strict";

import "adaptive-extender/web";
import { Enum } from "adaptive-extender/web";
import { Look, Opening, Power, type Settings, Visibility } from "../models/settings.js";
import { type SettingsService } from "../services/settings-service.js";
import { HintView } from "./hint-view.js";

//#region Settings form
export class SettingsForm {
	#selectLook: HTMLSelectElement;
	#selectDescribe: HTMLSelectElement;
	#selectOpen: HTMLSelectElement;
	#inputWrap: HTMLInputElement;
	#inputFold: HTMLInputElement;

	constructor(form: HTMLFormElement, service: SettingsService) {
		const { content } = service;
		const selectLook = this.#selectLook = form.getElement(HTMLSelectElement, "select[name=\"look\"]");
		const selectDescribe = this.#selectDescribe = form.getElement(HTMLSelectElement, "select[name=\"describe\"]");
		const selectOpen = this.#selectOpen = form.getElement(HTMLSelectElement, "select[name=\"open\"]");
		const inputWrap = this.#inputWrap = form.getElement(HTMLInputElement, "input[name=\"wrap\"]");
		const inputFold = this.#inputFold = form.getElement(HTMLInputElement, "input[name=\"fold\"]");
		if (!HintView.supported) selectDescribe.getElement(HTMLOptionElement, `option[value="${Visibility.hover}"]`).remove();
		this.#fill(content);
		// Each control changes only its own setting: this browser may not offer every value of the others.
		selectLook.addEventListener("change", event => content.look = Enum.Of(Look).import(selectLook.value, "look"));
		selectDescribe.addEventListener("change", event => content.describe = Enum.Of(Visibility).import(selectDescribe.value, "describe"));
		selectOpen.addEventListener("change", event => content.open = Enum.Of(Opening).import(selectOpen.value, "open"));
		inputWrap.addEventListener("change", event => content.wrap = inputWrap.checked ? Power.on : Power.off);
		inputFold.addEventListener("change", event => content.fold = inputFold.checked ? Power.on : Power.off);
		form.addEventListener("change", event => service.save());
		service.addEventListener("change", event => this.#fill(content));
		document.addEventListener("keydown", event => this.#press(event), { capture: true });
	}

	#press(event: KeyboardEvent): void {
		if (!event.altKey || event.ctrlKey || event.code !== "KeyZ") return;
		event.preventDefault();
		this.#inputWrap.click();
	}

	#fill({ look, describe, open, wrap, fold }: Settings): void {
		if (!HintView.supported && describe === Visibility.hover) describe = Visibility.show;
		this.#selectLook.value = look;
		this.#selectDescribe.value = describe;
		this.#selectOpen.value = open;
		this.#inputWrap.checked = wrap === Power.on;
		this.#inputFold.checked = fold === Power.on;
		Object.assign(document.documentElement.dataset, { look, describe, fold, wrap });
	}
}
//#endregion
