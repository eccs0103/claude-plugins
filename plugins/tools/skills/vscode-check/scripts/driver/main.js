"use strict";

const vscode = require("vscode");
const FileSystem = require("node:fs");
const Path = require("node:path");
const { check } = require("./check.js");

class Tools {
	async open(content, language) {
		const document = await vscode.workspace.openTextDocument({ content, language });
		return await vscode.window.showTextDocument(document, { preview: false });
	}

	async close() {
		await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
	}

	async wait(time) {
		await new Promise(resolve => setTimeout(resolve, time));
	}
}

class Runner {
	static async #collect() {
		try {
			return { result: await check(vscode, new Tools()) };
		} catch (reason) {
			return { error: String(reason?.stack ?? reason) };
		}
	}

	static async run() {
		const file = Path.join(__dirname, "result.json");
		const text = JSON.stringify(await Runner.#collect(), null, "\t");
		FileSystem.writeFileSync(`${file}.part`, text);
		FileSystem.renameSync(`${file}.part`, file);
		await vscode.commands.executeCommand("workbench.action.closeWindow");
	}
}

exports.activate = (context) => {
	if (context.extensionMode === vscode.ExtensionMode.Development) void Runner.run();
};
