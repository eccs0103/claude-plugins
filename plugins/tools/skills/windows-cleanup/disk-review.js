"use strict";

//#region Markup
class Markup {
	static cell(text, name = null) {
		const td = document.createElement("td");
		td.textContent = text;
		if (name !== null) td.className = name;
		return td;
	}

	static row(cells) {
		const tr = document.createElement("tr");
		tr.append(...cells);
		return tr;
	}

	static size(count) {
		return Markup.cell(`${count.toFixed(1)} GB`, "num");
	}
}
//#endregion

//#region Item
class Item extends EventTarget {
	#id;
	#drive;
	#gigabytes;
	#suggested;
	#inputPick = document.createElement("input");

	constructor(id, drive, gigabytes, suggested) {
		super();
		if (new.target === Item) throw new TypeError("Unable to create an instance of an abstract class");
		this.#id = id;
		this.#drive = drive;
		this.#gigabytes = gigabytes;
		this.#suggested = suggested;
		const inputPick = this.#inputPick;
		inputPick.type = "checkbox";
		inputPick.id = `input-${id}`;
		inputPick.checked = suggested;
		inputPick.addEventListener("change", event => this.dispatchEvent(new Event("pick")));
	}

	get id() {
		return this.#id;
	}

	get drive() {
		return this.#drive;
	}

	get gigabytes() {
		return this.#gigabytes;
	}

	get suggested() {
		return this.#suggested;
	}

	get picked() {
		return this.#inputPick.checked;
	}

	set picked(value) {
		this.#inputPick.checked = value;
	}

	get cells() {
		return [];
	}

	get element() {
		const tdPick = document.createElement("td");
		tdPick.append(this.#inputPick);
		return Markup.row([tdPick, ...this.cells]);
	}
}

class Folder extends Item {
	static #recent = 92 * 86_400_000;
	#source;

	constructor(source, index) {
		super(`f${index}`, source.folder.slice(0, 2), source.mb / 1024, source.pick);
		this.#source = source;
	}

	get kind() {
		return this.#source.kind;
	}

	get path() {
		return this.#source.folder;
	}

	get megabytes() {
		return this.#source.mb;
	}

	#date() {
		const { newest } = this.#source;
		if (newest < new Date(Date.now() - Folder.#recent).toISOString().slice(0, 10)) return Markup.cell(newest);
		const tdDate = document.createElement("td");
		const spanRecent = document.createElement("span");
		spanRecent.className = "chip recent";
		spanRecent.textContent = `${newest} recent`;
		tdDate.append(spanRecent);
		return tdDate;
	}

	get cells() {
		const { path } = this;
		const [name] = path.split("\\").slice(-1);
		return [Markup.cell(name, "name"), Markup.cell(this.megabytes.toFixed(1), "num"), this.#date(), Markup.cell(String(this.#source.references), "num"), Markup.cell(path, "path")];
	}

	kept(label) {
		return Markup.row([Markup.cell(label), Markup.cell(this.path, "path"), Markup.cell(this.megabytes.toFixed(1), "num"), Markup.cell(this.#source.newest)]);
	}
}

class Task extends Item {
	#source;

	constructor(source, suggested) {
		super(source.id, source.drive, source.gb, suggested);
		this.#source = source;
	}

	get cells() {
		const { name, gb, how, cost, estimate } = this.#source;
		const sign = estimate ? "~" : "";
		return [Markup.cell(name, "name"), Markup.cell(`${sign}${gb.toFixed(1)}`, "num"), Markup.cell(how), Markup.cell(cost, "cost")];
	}
}

class Game extends Item {
	#source;

	constructor(source) {
		super(source.name, source.drive, source.gb, false);
		this.#source = source;
	}

	get cells() {
		const { name, gb, played, library } = this.#source;
		return [Markup.cell(name, "name"), Markup.cell(gb.toFixed(1), "num"), Markup.cell(played), Markup.cell(library)];
	}
}
//#endregion

//#region Group
class Group extends EventTarget {
	#name;
	#items;

	constructor(name, items) {
		super();
		this.#name = name;
		this.#items = items;
		for (const item of items) item.addEventListener("pick", event => this.dispatchEvent(new Event("pick")));
		document.querySelector(`tbody[data-kind="${name}"]`).append(...items.map(item => item.element));
		for (const button of document.querySelectorAll(`button[data-all="${name}"]`)) button.addEventListener("click", event => this.#fill(button.value === "tick"));
	}

	#fill(picked) {
		for (const item of this.#items) item.picked = picked;
		this.dispatchEvent(new Event("pick"));
	}

	get picked() {
		return this.#items.filter(item => item.picked);
	}

	get gigabytes() {
		return this.picked.reduce((sum, item) => sum + item.gigabytes, 0);
	}

	total() {
		document.querySelector(`[data-total="${this.#name}"]`).textContent = `${this.picked.length} of ${this.#items.length} ticked · ${this.gigabytes.toFixed(1)} GB`;
	}

	get text() {
		return this.picked.map(item => item.id).join(", ") || "none";
	}

	get line() {
		return `${this.#name}: ${this.text}`;
	}
}

class FolderGroup extends Group {
	#folders;

	constructor(name, folders) {
		const members = folders.filter(folder => folder.kind === name);
		super(name, members.toSorted((folder, folder2) => folder2.megabytes - folder.megabytes));
		this.#folders = members;
	}

	static #changes(sign, folders) {
		if (folders.length === 0) return "";
		return ` ${sign}[${folders.map(folder => folder.path).join("; ")}]`;
	}

	get text() {
		const changed = this.#folders.filter(folder => folder.picked !== folder.suggested);
		return `defaults${FolderGroup.#changes("+", changed.filter(folder => folder.picked))}${FolderGroup.#changes("-", changed.filter(folder => folder.suggested))}`;
	}
}
//#endregion

//#region Review
class Review {
	static #ticked = Object.freeze(["leftover", "cache"]);
	#groups;

	constructor(folders, { free, system, games, big }) {
		const groups = [
			...Review.#ticked.map(name => new FolderGroup(name, folders)),
			new Group("system", system.map(source => new Task(source, true))),
			new Group("game", games.map(source => new Game(source))),
			new Group("big", big.map(source => new Task(source, false))),
		];
		this.#groups = groups;
		const drives = new Map(Object.entries(free));
		for (const group of groups) group.addEventListener("pick", event => this.#update(drives));
		document.getElementById("buttonCopy").addEventListener("click", event => void Review.#copy());
		Review.#keep(folders);
		this.#update(drives);
	}

	static #label(kind) {
		switch (kind) {
		case "saves": return "game save";
		case "windows": return "Windows";
		case "live": return "in use";
		default: return kind;
		}
	}

	static #keep(folders) {
		const groups = Review.#ticked;
		const kept = folders.filter(folder => !groups.includes(folder.kind)).sort((folder, folder2) => folder.kind.localeCompare(folder2.kind) || folder2.megabytes - folder.megabytes);
		document.getElementById("tbodyKept").append(...kept.map(folder => folder.kept(Review.#label(folder.kind))));
		const megabytes = kept.reduce((sum, folder) => sum + folder.megabytes, 0);
		document.getElementById("spanKept").textContent = `${kept.length} folders, ${(megabytes / 1024).toFixed(2)} GB`;
	}

	static async #copy() {
		const textarea = document.getElementById("textareaPicks");
		try {
			await navigator.clipboard.writeText(textarea.value);
		} catch {
			textarea.select();
		}
	}

	#drive(name, free) {
		const picked = this.#groups.flatMap(group => group.picked).filter(item => item.drive === name);
		const change = picked.reduce((sum, item) => sum + item.gigabytes, 0);
		const tdChange = Markup.cell(`+${change.toFixed(1)} GB`, "num");
		tdChange.classList.add("win");
		return Markup.row([Markup.cell(name, "name"), Markup.size(free), Markup.size(free + change), tdChange]);
	}

	#update(drives) {
		const groups = this.#groups;
		for (const group of groups) group.total();
		const sum = groups.reduce((sum, group) => sum + group.gigabytes, 0);
		document.getElementById("spanSum").textContent = `${sum.toFixed(1)} GB`;
		document.querySelector("#tableResult tbody").replaceChildren(...Array.from(drives, ([name, free]) => this.#drive(name, free)));
		document.getElementById("textareaPicks").value = groups.map(group => group.line).join("\n");
	}

	static async #read(file) {
		const response = await fetch(file);
		if (!response.ok) throw new ReferenceError(`'${file}' answered ${response.status}`);
		return await response.json();
	}

	static async launch() {
		const [folders, data] = await Promise.all([Review.#read("folders.json"), Review.#read("review.json")]);
		new Review(folders.map((source, index) => new Folder(source, index)), data);
	}
}
//#endregion

await Review.launch();
