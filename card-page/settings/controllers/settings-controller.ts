"use strict";

import "adaptive-extender/web";
import { Controller } from "adaptive-extender/web";
import { type ClaudeEmbed, type ClaudeSnapshot } from "../../environment/services/claude.js";
import { SettingsStore } from "../services/settings-store.js";

const { body } = document;

//#region Settings controller
class SettingsController extends Controller {
	async #save(store: SettingsStore, embed: ClaudeEmbed | null, input: unknown): Promise<void> {
		try {
			await store.save(input);
		} catch (reason) {
			embed?.emit({ error: String(Error.from(reason)) });
		}
	}

	#show(snapshot: ClaudeSnapshot, embed: ClaudeEmbed | null): void {
		const settings = snapshot.exists ? snapshot.data() : {};
		body.getElement(HTMLPreElement, "pre#values").textContent = JSON.stringify(settings, null, 2);
		embed?.emit({ settings });
	}

	async run(): Promise<void> {
		const { claude } = window;
		if (claude === undefined) return;
		const [database, embed] = await Promise.all([claude.use("db"), claude.use("embed")]);
		if (database === null) return;
		const reference = database.doc("settings/shared");
		const store = new SettingsStore(reference);
		reference.onSnapshot(snapshot => this.#show(snapshot, embed));
		if (embed === null) return;
		embed.onInput(input => void this.#save(store, embed, input));
		await this.#save(store, embed, embed.input());
	}

	async catch(error: Error): Promise<void> {
		console.error(error);
	}
}
//#endregion

await SettingsController.launch();
