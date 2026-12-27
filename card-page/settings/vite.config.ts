"use strict";

import "adaptive-extender/node";
import { URI } from "adaptive-extender/node";
import { defineConfig } from "vite";
import { type ViteConfig } from "../environment/configs/vite-config.js";
import { TemplateConfig } from "../environment/configs/template-config.js";
import { DeliveryVitePlugin } from "../environment/plugins/delivery-vite-plugin.js";
import { SingleFileVitePlugin } from "../environment/plugins/single-file-vite-plugin.js";
import { type VitePlugin } from "../environment/plugins/vite-plugin.js";

export default defineConfig(async (env) => {
	const root: URI = new URI(import.meta.url);
	const page: URI = new URI("./index.html", root);
	const output: URI = new URI("../dist/settings", root);
	const name: string = "settings-page.html";
	const source: URI = new URI(`../dist/settings/${name}`, root);
	const target: URI = new URI(`../../plugins/tools/skills/showing-examples/${name}`, root);
	const plugins: VitePlugin[] = [new SingleFileVitePlugin(name), new DeliveryVitePlugin(source, target)];
	const config: ViteConfig = await TemplateConfig.construct(page, output, plugins);
	return config.build();
});
