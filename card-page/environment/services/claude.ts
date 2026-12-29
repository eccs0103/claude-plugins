"use strict";

import "adaptive-extender/web";

//#region Claude
export interface ClaudeSnapshot {
	id: string;
	exists: boolean;
	data(): any;
}

export interface ClaudeSnapshotListener {
	(snapshot: ClaudeSnapshot): void;
}

export interface ClaudeDocument {
	get(): Promise<ClaudeSnapshot>;
	set(value: any): Promise<void>;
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
	(message: any): void;
}

export interface ClaudeCall {
	server: string;
	tool: string;
	input: any;
}

export interface ClaudeView {
	onMessage(listener: ClaudeMessageListener): void;
	update(call: ClaudeCall): void;
}

export interface ClaudeEmbed {
	render(host: HTMLElement, call: ClaudeCall): Promise<ClaudeView>;
	input(): any;
	onInput(listener: ClaudeMessageListener): void;
	emit(message: any): void;
}

export interface Claude {
	use(name: "db"): Promise<ClaudeDatabase | null>;
	use(name: "embed"): Promise<ClaudeEmbed | null>;
}

declare global {
	export interface Window {
		claude: Claude | undefined;
	}
}
//#endregion
