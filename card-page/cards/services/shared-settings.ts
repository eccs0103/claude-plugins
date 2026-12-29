"use strict";

import "adaptive-extender/web";
import { type ClaudeView } from "../../environment/services/claude.js";
import { Settings, SettingsMessage } from "../models/settings.js";
import { type SettingsService } from "./settings-service.js";

//#region Shared settings
// Every artifact has its own storage, so one settings artifact, embedded here, holds the settings of all pages; localStorage only gives the first paint.
export class SharedSettings {
	static #server: string = "Artifacts";
	static #tool: string = "render_artifact";
	#slug: string;
	#heard: boolean = false;
	#waiting: boolean = false;

	constructor(slug: string) {
		this.#slug = slug;
	}

	#send(view: ClaudeView, { content }: SettingsService): void {
		if (!this.#heard) return;
		this.#waiting = true;
		view.update({ server: SharedSettings.#server, tool: SharedSettings.#tool, input: { slug: this.#slug, input: Settings.export(content) } });
	}

	#receive(service: SettingsService, message: any): void {
		try {
			const { settings } = SettingsMessage.import(message, "message");
			// An older answer must not undo the change that is still on its way.
			if (this.#waiting && !settings.equals(service.content)) return;
			this.#heard = true;
			service.adopt(settings);
		} catch (reason) {
			console.warn(`The shared settings are not saved or not readable\n${Error.from(reason)}`);
		}
		this.#waiting = false;
	}

	async connect(service: SettingsService, host: HTMLElement): Promise<void> {
		const slug = this.#slug;
		if (String.isEmpty(slug)) return;
		const embed = await window.claude?.use("embed") ?? null;
		if (embed === null) return;
		const view = await embed.render(host, { server: SharedSettings.#server, tool: SharedSettings.#tool, input: { slug } });
		view.onMessage(message => this.#receive(service, message));
		service.addEventListener("save", event => this.#send(view, service));
	}
}
//#endregion
