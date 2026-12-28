"use strict";

import "adaptive-extender/web";

//#region Claude
export interface ClaudeSnapshot {
	id: string;
	exists: boolean;
	data(): unknown;
}

export interface ClaudeSnapshotListener {
	(snapshot: ClaudeSnapshot): void;
}

export interface ClaudeDocument {
	get(): Promise<ClaudeSnapshot>;
	set(value: object): Promise<void>;
	onSnapshot(listener: ClaudeSnapshotListener): void;
}

export interface ClaudeQuery {
	docs: ClaudeSnapshot[];
}

export interface ClaudeQueryListener {
	(query: ClaudeQuery): void;
}

export interface ClaudeCollection {
	get(): Promise<ClaudeQuery>;
	onSnapshot(listener: ClaudeQueryListener): void;
}

export interface ClaudeDatabase {
	doc(path: string): ClaudeDocument;
	collection(path: string): ClaudeCollection;
}

export interface ClaudeMessageListener {
	(message: unknown): void;
}

export interface ClaudeView {
	onMessage(listener: ClaudeMessageListener): void;
	update(call: object): void;
}

export interface ClaudeEmbed {
	render(host: HTMLElement, call: object): Promise<ClaudeView>;
	input(): unknown;
	onInput(listener: ClaudeMessageListener): void;
	emit(message: object): void;
}

export interface Claude {
	use(name: "db"): Promise<ClaudeDatabase | null>;
	use(name: "embed"): Promise<ClaudeEmbed | null>;
}

declare global {
	interface Window {
		claude?: Claude;
	}
}
//#endregion
