"use strict";

const vscode = require("vscode");
const FileSystem = require("node:fs");
const Path = require("node:path");
const Timers = require("node:timers/promises");
const { check } = require("./check.js");

//#region Tools
class Tools {
	async open(content, language) {
		const document = await vscode.workspace.openTextDocument({ content, language });
		return await vscode.window.showTextDocument(document, { preview: false });
	}

	async close() {
		await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
	}

	async wait(time) {
		await Timers.setTimeout(time);
	}
}
//#endregion

//#region Runner
class Success {
	constructor(result) {
		this.result = result;
	}
}

class Failure {
	constructor(reason) {
		this.error = String(reason?.stack ?? reason);
	}
}

class Runner {
	static async #collect() {
		try {
			return new Success(await check(vscode, new Tools()));
		} catch (reason) {
			return new Failure(reason);
		}
	}

	static async #run() {
		const file = Path.join(__dirname, "result.json");
		const part = `${file}.part`;
		FileSystem.writeFileSync(part, JSON.stringify(await Runner.#collect(), null, "\t"));
		FileSystem.renameSync(part, file);
		await vscode.commands.executeCommand("workbench.action.closeWindow");
	}

	static activate(context) {
		if (context.extensionMode === vscode.ExtensionMode.Development) void Runner.#run();
	}
}
//#endregion

exports.activate = Runner.activate;
