"use strict";

import "adaptive-extender/web";

//#region Choice
export interface Choice {
	name: string;
	title: string;
	text: string;
	set chosen(value: boolean);
}
//#endregion
