"use strict";

import "adaptive-extender/node";
import { URI } from "adaptive-extender/node";
import { defineConfig } from "vite";
import { type ViteConfig } from "../environment/configs/vite-config.js";
import { NodeConfig } from "../environment/configs/node-config.js";
import { DeliveryVitePlugin } from "../environment/plugins/delivery-vite-plugin.js";
import { type VitePlugin } from "../environment/plugins/vite-plugin.js";

export default defineConfig(async (env) => {
	const root: URI = new URI(import.meta.url);
	const inputs: URI[] = [
		new URI("./index.ts", root),
	];
	const source: URI = new URI("./", root);
	const output: URI = new URI("../dist/check", root);
	const bundle: URI = new URI("../dist/check/index.js", root);
	const target: URI = new URI("../../plugins/tools/hooks/check.mjs", root);
	const externals: string[] = [];
	const plugins: VitePlugin[] = [new DeliveryVitePlugin(bundle, target)];
	const config: ViteConfig = await NodeConfig.construct(inputs, source, output, externals, plugins);
	return config.build();
});
