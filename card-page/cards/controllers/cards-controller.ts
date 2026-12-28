"use strict";

import "adaptive-extender/web";
import { Controller } from "adaptive-extender/web";
import { Deck } from "../models/deck.js";
import { Memory } from "../services/memory.js";
import { MonacoLoader } from "../services/monaco-loader.js";
import { SettingsService } from "../services/settings-service.js";
import { SharedSettings } from "../services/shared-settings.js";
import { Comparer } from "../view/comparer.js";
import { CopyButton } from "../view/copy-button.js";
import { DeckView } from "../view/deck-view.js";
import { HintView } from "../view/hint-view.js";
import { Rail } from "../view/rail.js";
import { ReopenDialog } from "../view/reopen-dialog.js";
import { SettingsForm } from "../view/settings-form.js";
import { Strip } from "../view/strip.js";

const { head, body } = document;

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

	#watch(rail: Rail, settings: SettingsService): void {
		rail.watch();
		matchMedia("(orientation: portrait)").addEventListener("change", event => rail.watch());
		settings.addEventListener("change", event => rail.watch());
	}

	async #share(settings: SettingsService): Promise<void> {
		const { content } = head.getElement(HTMLMetaElement, "meta[name=\"settings-artifact\"]");
		try {
			await new SharedSettings(content).connect(settings, body.getElement(HTMLElement, "div#shared"));
		} catch (reason) {
			console.warn(`Shared settings are unavailable\n${Error.from(reason)}`);
		}
	}

	async #remember(deck: DeckView): Promise<void> {
		const memory = new Memory();
		const divUnsaved = body.getElement(HTMLElement, "div#unsaved");
		memory.addEventListener("change", event => divUnsaved.hidden = memory.saved);
		await memory.connect(deck.cards);
		deck.settle();
		delete body.dataset["waiting"];
	}

	async #paint(deck: DeckView, settings: SettingsService): Promise<void> {
		const { cards } = deck;
		const rows = cards.flatMap(card => card.rows.filter(row => row.cells.some(cell => cell.editor !== null)));
		if (rows.length === 0) return;
		const theme = JSON.parse(body.getElement(HTMLScriptElement, "script#theme").text);
		const monaco = await MonacoLoader.load(theme, new Set(rows.map(row => row.language)));
		const comparer = new Comparer(monaco);
		for (const card of cards) {
			for (const row of card.rows) {
				if (!rows.includes(row)) continue;
				const strip = new Strip(monaco, row);
				card.addEventListener("pick", event => void strip.paint(monaco, comparer, card.shown));
				settings.addEventListener("change", (event) => {
					strip.wrap();
					void strip.paint(monaco, comparer, card.shown);
				});
				await strip.paint(monaco, comparer, card.shown);
			}
		}
	}

	async run(): Promise<void> {
		const main = body.getElement(HTMLElement, "main");
		const settings = new SettingsService();
		new SettingsForm(body.getElement(HTMLFormElement, "form[name=\"settings\"]"), settings);
		const deck = this.#read(main);
		if (deck === null) return;
		const view = new DeckView(deck);
		main.append(...view.sections.map(section => section.element));
		DeckView.report(main, Array.from(deck.mistakes()));
		if (HintView.supported) new HintView(body.getElement(HTMLElement, "p#hint"), settings);
		new ReopenDialog(body.getElement(HTMLDialogElement, "dialog#reopen"), view.cards);
		const copy = new CopyButton(body.getElement(HTMLButtonElement, "button.answer"), view);
		const rail = new Rail(body.getElement(HTMLElement, "nav.rail div.links"));
		rail.fill(view.sections);
		this.#watch(rail, settings);
		view.addEventListener("arrange", (event) => {
			main.append(...view.sections.map(section => section.element).filter(element => !element.isConnected));
			rail.fill(view.sections);
			rail.watch();
			copy.refresh();
		});
		await Promise.all([this.#share(settings), this.#remember(view), this.#paint(view, settings)]);
	}

	async catch(error: Error): Promise<void> {
		console.error(error);
	}
}
//#endregion

await CardsController.launch();
