"use strict";

import "adaptive-extender/node";
import { type URI } from "adaptive-extender/node";
import FileSystem from "node:fs/promises";
import { VitePlugin } from "./vite-plugin.js";

//#region Delivery Vite plugin
export class DeliveryVitePlugin extends VitePlugin {
	#source: URI;
	#target: URI;

	constructor(source: URI, target: URI) {
		super("delivery");
		this.#source = source;
		this.#target = target;
	}

	// The build empties its output folder, so it never writes into the plugin's folder itself.
	async writeBundle(): Promise<void> {
		await FileSystem.copyFile(this.#source.toPath(), this.#target.toPath());
	}
}
//#endregion
