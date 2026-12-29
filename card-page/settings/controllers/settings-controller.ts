"use strict";

import "adaptive-extender/web";
import { Controller } from "adaptive-extender/web";
import { FailureMessage, Settings, SettingsMessage } from "../../cards/models/settings.js";
import { type ClaudeDocument, type ClaudeEmbed, type ClaudeSnapshot } from "../../environment/services/claude.js";

const { body } = document;

//#region Settings controller
class SettingsController extends Controller {
	#show(settings: Settings, embed: ClaudeEmbed | null): void {
		body.getElement(HTMLPreElement, "pre#values").textContent = JSON.stringify(Settings.export(settings), null, 2);
		embed?.emit(SettingsMessage.export(new SettingsMessage(settings)));
	}

	#read(snapshot: ClaudeSnapshot): Settings {
		if (!snapshot.exists) return new Settings();
		try {
			return Settings.import(snapshot.data(), "settings");
		} catch {
			return new Settings();
		}
	}

	async #save(reference: ClaudeDocument, embed: ClaudeEmbed, input: any): Promise<void> {
		try {
			const settings = Settings.import(input, "settings");
			await reference.set(Settings.export(settings));
			this.#show(settings, embed);
		} catch (reason) {
			embed.emit(FailureMessage.export(new FailureMessage(String(Error.from(reason)))));
		}
	}

	async run(): Promise<void> {
		const { claude } = window;
		if (claude === undefined) return;
		const [database, embed] = await Promise.all([claude.use("db"), claude.use("embed")]);
		if (database === null) return;
		const reference = database.doc("settings/shared");
		reference.onSnapshot(snapshot => this.#show(this.#read(snapshot), embed));
		if (embed === null) return;
		embed.onInput(input => void this.#save(reference, embed, input));
	}

	async catch(error: Error): Promise<void> {
		console.error(error);
	}
}
//#endregion

await SettingsController.launch();
