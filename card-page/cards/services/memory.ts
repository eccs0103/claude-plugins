"use strict";

import "adaptive-extender/web";
import { type ClaudeDatabase, type ClaudeQuery } from "../../environment/services/claude.js";
import { CardState } from "../models/card-state.js";
import { type CardView } from "../view/card-view.js";

//#region Memory
// Clicks made before the storage answers win over the stored state.
export class Memory extends EventTarget {
	static #collection: string = "answers";
	static #events: readonly string[] = Object.freeze(["pick", "answer", "input"]);
	#saved: boolean = true;

	get saved(): boolean {
		return this.#saved;
	}

	#tell(saved: boolean): void {
		this.#saved = saved;
		this.dispatchEvent(new Event("change"));
	}

	#follow(database: ClaudeDatabase, card: CardView, touched: boolean): void {
		const reference = database.doc(`${Memory.#collection}/${card.element.id}`);
		let changed = false;
		let busy = false;
		const save = async (): Promise<void> => {
			changed = true;
			if (busy) return;
			busy = true;
			try {
				while (changed) {
					changed = false;
					await reference.set(CardState.export(card.state));
				}
				this.#tell(true);
			} catch {
				this.#tell(false);
			} finally {
				busy = false;
			}
		};
		for (const name of Memory.#events) card.addEventListener(name, event => void save());
		if (touched) void save();
	}

	// Claude can mark the answers as read while the page is open.
	#confirm(cards: readonly CardView[], { docs }: ClaudeQuery): void {
		for (const snapshot of docs) {
			const { id } = snapshot;
			cards.find(card => card.element.id === id)?.confirm(CardState.import(snapshot.data(), id));
		}
	}

	async connect(cards: readonly CardView[]): Promise<void> {
		try {
			const database = await window.claude?.use("db") ?? null;
			if (database === null) return this.#tell(false);
			const collection = database.collection(Memory.#collection);
			const { docs } = await collection.get();
			const snapshots = new Map(docs.map(snapshot => [snapshot.id, snapshot]));
			for (const card of cards) {
				const { touched, element } = card;
				const { id } = element;
				const snapshot = snapshots.get(id);
				if (!touched && snapshot !== undefined) card.restore(CardState.import(snapshot.data(), id));
				this.#follow(database, card, touched);
			}
			collection.onSnapshot(query => this.#confirm(cards, query));
		} catch {
			this.#tell(false);
		}
	}
}
//#endregion
