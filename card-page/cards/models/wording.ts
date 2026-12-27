"use strict";

import "adaptive-extender/core";

//#region Wording
export class Wording {
	static count(text: string | null): number {
		if (text === null) return 0;
		return text.trim().split(/\s+/).filter(word => word !== String.empty).length;
	}

	static *mistakes(name: string, text: string | null, least: number, most: number): Iterable<string> {
		const count = Wording.count(text);
		if (count < least) return yield `${name} has ${count} words: under ${least} it is only a label`;
		if (count > most) yield `${name} has ${count} words, at most ${most}: write each fact once`;
	}
}
//#endregion
