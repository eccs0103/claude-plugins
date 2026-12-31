"use strict";

import "adaptive-extender/web";
import { Controller } from "adaptive-extender/web";
import { Deck } from "../models/deck.js";
import { Theme } from "../models/theme.js";
import { Memory } from "../services/memory.js";
import { MonacoService } from "../services/monaco-service.js";
import { SettingsService } from "../services/settings-service.js";
import { SharedSettings } from "../services/shared-settings.js";
import { CopyButton } from "../view/copy-button.js";
import { DeckView } from "../view/deck-view.js";
import { HintView } from "../view/hint-view.js";
import { Progress } from "../view/progress.js";
import { Rail } from "../view/rail.js";
import { ReopenDialog } from "../view/reopen-dialog.js";
import { SettingsForm } from "../view/settings-form.js";

const { head, body, documentElement } = document;

//#region Cards controller
class CardsController extends Controller {
	#read(main: HTMLElement): Deck | null {
		try {
			return Deck.parse(body.getElement(HTMLScriptElement, "script#cards").text);
		} catch (reason) {
			DeckView.report(main, [`cards JSON: ${Error.from(reason).message}`]);
			return null;
		}
	}

	async #share(settings: SettingsService): Promise<void> {
		const { content } = head.getElement(HTMLMetaElement, "meta[name=\"settings-artifact\"]");
		try {
			await new SharedSettings(content).connect(settings, body.getElement(HTMLElement, "div#shared"));
		} catch (reason) {
			console.warn(`Shared settings are unavailable\n${Error.from(reason)}`);
		}
	}

	async #remember(deck: DeckView, memory: Memory, { content }: SettingsService): Promise<void> {
		await memory.connect(deck.cards);
		deck.settle(content);
		body.removeAttribute("data-waiting");
	}

	// The saved answers close most cards, and a closed card needs no editors, so the code waits for them, but never longer than the page itself does.
	async #prepare({ languages }: Deck, remembered: Promise<void>): Promise<MonacoService | null> {
		if (languages.size === 0) return null;
		const theme = Theme.parse(body.getElement(HTMLScriptElement, "script#theme").text);
		const patience = 1000 * parseFloat(getComputedStyle(documentElement).getPropertyValue("--time-waiting"));
		const [monaco] = await Promise.all([MonacoService.load(theme, languages), Promise.race([remembered, Promise.asTimeout(patience)])]);
		return monaco;
	}

	async #paint({ cards }: DeckView, settings: SettingsService, monaco: MonacoService): Promise<void> {
		for (const card of cards) {
			card.addEventListener("pick", event => card.paint(monaco, settings));
			card.addEventListener("present", event => card.paint(monaco, settings));
			settings.addEventListener("change", event => card.paint(monaco, settings));
			if (card.shown.length === 0) continue;
			card.paint(monaco, settings);
			await Promise.asTimeout(0);
		}
	}

	async run(): Promise<void> {
		const main = body.getElement(HTMLElement, "main");
		const settings = new SettingsService();
		const memory = new Memory();
		new SettingsForm(body.getElement(HTMLFormElement, "form[name=\"settings\"]"), settings);
		const deck = this.#read(main);
		if (deck === null) return;
		const view = new DeckView(main, deck, settings);
		DeckView.report(main, Array.from(deck.mistakes()));
		if (HintView.supported) new HintView(body.getElement(HTMLElement, "p#hint"), settings);
		new ReopenDialog(body.getElement(HTMLDialogElement, "dialog#reopen"), view.cards);
		new CopyButton(body.getElement(HTMLButtonElement, "button.answer"), view);
		new Progress(body.getElement(HTMLElement, "nav.rail"), view, memory);
		new Rail(body.getElement(HTMLElement, "nav.rail div.links"), view, settings);
		const remembered = this.#remember(view, memory, settings);
		const shared = this.#share(settings);
		const monaco = await this.#prepare(deck, remembered);
		if (monaco !== null) {
			DeckView.report(main, monaco.mistakes);
			await this.#paint(view, settings, monaco);
		}
		await Promise.all([shared, remembered]);
	}

	async catch(error: Error): Promise<void> {
		console.error(error);
	}
}
//#endregion

await CardsController.launch();
