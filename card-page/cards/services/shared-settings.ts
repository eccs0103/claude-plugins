"use strict";

import "adaptive-extender/web";
import { type ClaudeView } from "../../environment/services/claude.js";
import { type SettingsScheme } from "../models/settings.js";
import { type SettingsService } from "./settings-service.js";

//#region Shared settings
// Every artifact has its own storage, so one settings artifact, embedded here, holds the settings of all pages; localStorage only gives the first paint.
export class SharedSettings {
	#slug: string;
	#sent: SettingsScheme | null = null;

	constructor(slug: string) {
		this.#slug = slug;
	}

	#call(): object {
		return { server: "Artifacts", tool: "render_artifact", input: { slug: this.#slug } };
	}

	#send(view: ClaudeView, input: SettingsScheme): void {
		view.update({ server: "Artifacts", tool: "render_artifact", input: { slug: this.#slug, input } });
	}

	#receive(service: SettingsService, message: unknown): void {
		if (typeof message !== "object" || message === null || !("settings" in message)) return;
		const { settings } = message;
		if (typeof settings !== "object" || settings === null) return;
		const sent = this.#sent;
		if (sent !== null) {
			const stored = new Map(Object.entries(settings));
			if (Object.entries(sent).some(([name, value]) => stored.get(name) !== value)) return;
		}
		this.#sent = null;
		service.adopt(settings);
	}

	async connect(service: SettingsService, host: HTMLElement): Promise<void> {
		if (this.#slug === String.empty) return;
		service.addEventListener("save", event => this.#sent = service.values);
		const embed = await window.claude?.use("embed") ?? null;
		if (embed === null) return;
		const view = await embed.render(host, this.#call());
		view.onMessage(message => this.#receive(service, message));
		service.addEventListener("save", event => this.#send(view, service.values));
		const sent = this.#sent;
		if (sent !== null) this.#send(view, sent);
	}
}
//#endregion
