"use strict";

import "adaptive-extender/web";
import { type ClaudeDocument } from "../../environment/services/claude.js";

//#region Settings store
export class SettingsStore {
	static #word: RegExp = /^[a-z]{1,20}$/;
	static #limit: number = 20;
	#reference: ClaudeDocument;
	#queue: Promise<void> = Promise.resolve();

	constructor(reference: ClaudeDocument) {
		this.#reference = reference;
	}

	static #check(input: unknown): Map<string, string> | null {
		if (typeof input !== "object" || input === null || Array.isArray(input)) return null;
		const word = SettingsStore.#word;
		const values = new Map<string, string>();
		for (const [name, value] of Object.entries(input)) {
			if (typeof value !== "string" || !word.test(name) || !word.test(value)) return null;
			values.set(name, value);
		}
		if (values.size === 0 || values.size > SettingsStore.#limit) return null;
		return values;
	}

	static #entries(data: unknown): [string, unknown][] {
		if (typeof data !== "object" || data === null) return [];
		return Object.entries(data);
	}

	async #write(input: unknown): Promise<void> {
		const values = SettingsStore.#check(input);
		if (values === null) return;
		const reference = this.#reference;
		const snapshot = await reference.get();
		const current = new Map(snapshot.exists ? SettingsStore.#entries(snapshot.data()) : []);
		if (values.entries().every(([name, value]) => current.get(name) === value)) return;
		await reference.set(Object.fromEntries([...current, ...values]));
	}

	// Two pages can send at once, so the writes stand in one line.
	async save(input: unknown): Promise<void> {
		const previous = this.#queue;
		const { promise, resolve } = Promise.withResolvers<void>();
		this.#queue = promise;
		await previous;
		try {
			await this.#write(input);
		} finally {
			resolve();
		}
	}
}
//#endregion
