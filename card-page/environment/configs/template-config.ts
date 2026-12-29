"use strict";

import "adaptive-extender/node";
import { type URI } from "adaptive-extender/node";
import { type BuildEnvironmentOptions, type OxcOptions, type Rolldown, type UserConfig } from "vite";
import { ViteConfig } from "./vite-config.js";
import { type VitePlugin } from "../plugins/vite-plugin.js";

//#region Template config
export class TemplateConfig extends ViteConfig {
	static #lock: boolean = true;
	#page: URI;

	constructor(page: URI, output: URI, plugins: readonly VitePlugin[]) {
		super(output, plugins, "es2025", "es2025");
		if (TemplateConfig.#lock) throw new TypeError("Illegal constructor");
		this.#page = page;
	}

	#buildEnvironment(): BuildEnvironmentOptions {
		const input: Rolldown.InputOption = this.#page.toPath();
		// Claude's artifact service refuses a page that holds a literal U+FFFD, which adaptive-extender's URI does.
		const charset = "ascii";
		const output: Rolldown.OutputOptions = { ...this.buildOutput({}), charset };
		const environment = this.buildEnvironment({ input, output });
		// The template is read and edited by its users, so it stays readable.
		const minify: boolean = false;
		return { ...environment, minify };
	}

	build(): UserConfig {
		const { oxc: transform, plugins } = super.build();
		// The page takes Monaco and Shiki from the CDN; without this an import of their types alone would bundle them.
		const oxc: OxcOptions = { ...transform, typescript: { onlyRemoveTypeImports: false } };
		const base: string = "./";
		const publicDir: false = false;
		const build: BuildEnvironmentOptions = this.#buildEnvironment();
		return { base, publicDir, build, oxc, plugins };
	}

	static async construct(page: URI, output: URI, plugins: readonly VitePlugin[] = []): Promise<TemplateConfig> {
		TemplateConfig.#lock = false;
		const config = new TemplateConfig(page, output, plugins);
		TemplateConfig.#lock = true;
		return config;
	}
}
//#endregion
