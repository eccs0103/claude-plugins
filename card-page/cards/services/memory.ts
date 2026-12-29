"use strict";

import "adaptive-extender/web";
import { type ClaudeDatabase, type ClaudeDocument, type ClaudeQuery, type ClaudeSnapshot } from "../../environment/services/claude.js";
import { CardState } from "../models/card-state.js";
import { type CardView } from "../view/card-view.js";

//#region Memory
// Clicks made before the storage answers win over the stored state.
export class Memory extends EventTarget {
	static #collection: string = "answers";
	static #events: readonly string[] = Object.freeze(["pick", "answer", "input"]);
	#saved: boolean = true;
	#changed: Set<CardView> = new Set();
	#busy: Set<CardView> = new Set();
	#refused: Set<CardView> = new Set();

	get saved(): boolean {
		return this.#saved;
	}

	#tell(saved: boolean): void {
		this.#saved = saved;
		this.dispatchEvent(new Event("change"));
	}

	async #save(reference: ClaudeDocument, card: CardView): Promise<void> {
		const changed = this.#changed;
		const busy = this.#busy;
		const refused = this.#refused;
		changed.add(card);
		if (busy.has(card)) return;
		busy.add(card);
		while (changed.delete(card)) {
			try {
				await reference.set(CardState.export(card.state));
				refused.delete(card);
			} catch {
				refused.add(card);
			}
			this.#tell(refused.size === 0);
		}
		busy.delete(card);
	}

	#follow(database: ClaudeDatabase, card: CardView, touched: boolean): void {
		const reference = database.doc(`${Memory.#collection}/${card.element.id}`);
		for (const name of Memory.#events) card.addEventListener(name, event => void this.#save(reference, card));
		if (touched) void this.#save(reference, card);
	}

	#read(snapshot: ClaudeSnapshot): CardState | null {
		const { id } = snapshot;
		try {
			return CardState.import(snapshot.data(), id);
		} catch (reason) {
			console.warn(`The saved answer '${id}' is unreadable\n${Error.from(reason)}`);
			return null;
		}
	}

	#confirm(cards: readonly CardView[], { docs }: ClaudeQuery): void {
		for (const snapshot of docs) {
			const state = this.#read(snapshot);
			if (state !== null) cards.find(card => card.element.id === snapshot.id)?.confirm(state);
		}
	}

	async connect(cards: readonly CardView[]): Promise<void> {
		try {
			const database = await window.claude?.use("db") ?? null;
			if (database === null) return this.#tell(false);
			const collection = database.collection(Memory.#collection);
			const { docs } = await collection.get();
			for (const card of cards) {
				const { touched, element } = card;
				const snapshot = docs.find(({ id }) => id === element.id);
				const state = snapshot === undefined ? null : this.#read(snapshot);
				if (!touched && state !== null) card.restore(state);
				this.#follow(database, card, touched);
			}
			collection.onSnapshot(query => this.#confirm(cards, query));
		} catch {
			this.#tell(false);
		}
	}
}
//#endregion
