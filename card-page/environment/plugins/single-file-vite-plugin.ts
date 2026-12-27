"use strict";

import "adaptive-extender/node";
import { type PluginOption } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { VitePlugin } from "./vite-plugin.js";

//#region Single file Vite plugin
export class SingleFileVitePlugin extends VitePlugin {
	#name: string;

	constructor(name: string) {
		super("single-file");
		this.#name = name;
	}

	build(): PluginOption {
		return viteSingleFile({ outputFileName: this.#name });
	}
}
//#endregion
