// \0rolldown/runtime.js
var __defProp = Object.defineProperty;
var __name = (target, value, onlyDefault, desc) => onlyDefault && (desc = __getOwnPropDesc(target, "name")) && typeof desc.value != "string" ? target : __defProp(target, "name", {
	value,
	configurable: true
});
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
__name(_numberMistakes$1, "_numberMistakes");
// node_modules/adaptive-extender/dist/core/global.js
globalThis.constructor = function(value) {
	return value.constructor;
};
globalThis.typename = function(value) {
	switch (value) {
		case void 0: return "Undefined";
		case null: return "Null";
		default: return constructor(value).name;
	}
};
// node_modules/adaptive-extender/dist/core/number.js
Number.import = function(source, name) {
	if (typeof source !== "number") throw new TypeError(`Unable to import number from ${name} due its ${typename(source)} type`);
	return source.valueOf();
};
Number.export = function(source) {
	return source.valueOf();
};
Number.prototype.insteadNaN = function(value) {
	const current = +this;
	if (Number.isNaN(current)) return value;
	return current;
};
Number.prototype.insteadInfinity = function(value) {
	const current = +this;
	if (!Number.isFinite(current)) return value;
	return current;
};
Number.prototype.insteadZero = function(value) {
	const current = +this;
	if (current === 0) return value;
	return current;
};
// node_modules/adaptive-extender/dist/core/casing.js
/**
* Converts a string between identifier casing styles via universal word tokenization.
* One instance = one formatting strategy. Use the static preset getters to obtain a casing.
*/
var Casing = class Casing {
	static #pattern = /[A-Z]?[a-z]+|(?:[A-Z](?![a-z]))+|\d+/g;
	static #camel = new Casing(Casing.#toLower, Casing.#toCapital, "");
	static #pascal = new Casing(Casing.#toCapital, Casing.#toCapital, "");
	static #snake = new Casing(Casing.#toLower, Casing.#toLower, "_");
	static #upperSnake = new Casing(Casing.#toUpper, Casing.#toUpper, "_");
	static #kebab = new Casing(Casing.#toLower, Casing.#toLower, "-");
	static #upperKebab = new Casing(Casing.#toUpper, Casing.#toUpper, "-");
	static #lower = new Casing(Casing.#toLower, Casing.#toLower, " ");
	static #upper = new Casing(Casing.#toUpper, Casing.#toUpper, " ");
	static #title = new Casing(Casing.#toCapital, Casing.#toCapital, " ");
	static #sentence = new Casing(Casing.#toCapital, Casing.#toLower, " ");
	#first;
	#rest;
	#separator;
	constructor(first, rest, separator) {
		this.#first = first;
		this.#rest = rest;
		this.#separator = separator;
	}
	/**
	* Splits any identifier or phrase into its constituent words.
	* Handles camelCase, PascalCase, UPPER_SNAKE, kebab-case, spaces, dots, and acronym runs.
	* @param text The source string to tokenize.
	*/
	static words(text) {
		const matches = text.match(Casing.#pattern);
		if (matches === null) return [];
		return matches;
	}
	/**
	* Formats pre-tokenized words using this casing's strategy.
	* @param words The array of words to format.
	*/
	format(words) {
		if (words.length === 0) return "";
		let result = this.#first(words[0]);
		for (let index = 1; index < words.length; index++) result += this.#separator + this.#rest(words[index]);
		return result;
	}
	/**
	* Converts a string from any recognized casing to this casing.
	* @param text The source string.
	*/
	convert(text) {
		return this.format(Casing.words(text));
	}
	static #toLower(word) {
		return word.toLowerCase();
	}
	static #toUpper(word) {
		return word.toUpperCase();
	}
	static #toCapital(word) {
		if (word.length === 0) return word;
		return word[0].toUpperCase() + word.slice(1).toLowerCase();
	}
	/**
	* lowerCamelCase — first word lowercase, subsequent words capitalized, no separator.
	* @example `"helloWorld"`
	*/
	static get camel() {
		return Casing.#camel;
	}
	/**
	* UpperCamelCase (PascalCase) — every word capitalized, no separator.
	* @example `"HelloWorld"`
	*/
	static get pascal() {
		return Casing.#pascal;
	}
	/**
	* lower_snake_case — all lowercase, underscore separator.
	* @example `"hello_world"`
	*/
	static get snake() {
		return Casing.#snake;
	}
	/**
	* UPPER_SNAKE_CASE (CONSTANT_CASE) — all uppercase, underscore separator.
	* @example `"HELLO_WORLD"`
	*/
	static get upperSnake() {
		return Casing.#upperSnake;
	}
	/**
	* lower-kebab-case — all lowercase, hyphen separator.
	* @example `"hello-world"`
	*/
	static get kebab() {
		return Casing.#kebab;
	}
	/**
	* UPPER-KEBAB-CASE (TRAIN-CASE) — all uppercase, hyphen separator.
	* @example `"HELLO-WORLD"`
	*/
	static get upperKebab() {
		return Casing.#upperKebab;
	}
	/**
	* lower case — all lowercase, space separator.
	* @example `"hello world"`
	*/
	static get lower() {
		return Casing.#lower;
	}
	/**
	* UPPER CASE — all uppercase, space separator.
	* @example `"HELLO WORLD"`
	*/
	static get upper() {
		return Casing.#upper;
	}
	/**
	* Title Case — every word capitalized, space separator.
	* @example `"Hello World"`
	*/
	static get title() {
		return Casing.#title;
	}
	/**
	* Sentence case — first word capitalized, remaining lowercase, space separator.
	* @example `"Hello world"`
	*/
	static get sentence() {
		return Casing.#sentence;
	}
};
// node_modules/adaptive-extender/dist/core/string.js
String.import = function(source, name) {
	if (typeof source !== "string") throw new TypeError(`Unable to import string from ${name} due its ${typename(source)} type`);
	return source.valueOf();
};
String.export = function(source) {
	return source.valueOf();
};
Object.defineProperty(String, "empty", {
	value: "",
	writable: false
});
String.isEmpty = function(text) {
	return text.length === 0;
};
String.isWhitespace = function(text) {
	return String.isEmpty(text.trimStart());
};
String.prototype.insteadEmpty = function(value) {
	const current = this.valueOf();
	if (String.isEmpty(current)) return value;
	return current;
};
String.prototype.insteadWhitespace = function(value) {
	const current = this.valueOf();
	if (String.isWhitespace(current)) return value;
	return current;
};
var patternWordsFirstLetter = /\b\w/g;
String.prototype.toTitleCase = function() {
	return this.toLowerCase().replace(patternWordsFirstLetter, (char) => char.toUpperCase());
};
String.prototype.toLocalTitleCase = function(locales) {
	return this.toLocaleLowerCase(locales).replace(patternWordsFirstLetter, (char) => char.toLocaleUpperCase(locales));
};
String.prototype.toCamelCase = function() {
	return Casing.camel.convert(this.valueOf());
};
String.prototype.toPascalCase = function() {
	return Casing.pascal.convert(this.valueOf());
};
String.prototype.toSnakeCase = function() {
	return Casing.snake.convert(this.valueOf());
};
String.prototype.toUpperSnakeCase = function() {
	return Casing.upperSnake.convert(this.valueOf());
};
String.prototype.toKebabCase = function() {
	return Casing.kebab.convert(this.valueOf());
};
String.prototype.toUpperKebabCase = function() {
	return Casing.upperKebab.convert(this.valueOf());
};
String.prototype.toSentenceCase = function() {
	return Casing.sentence.convert(this.valueOf());
};
// node_modules/adaptive-extender/dist/core/boolean.js
Boolean.import = function(source, name) {
	if (typeof source !== "boolean") throw new TypeError(`Unable to import boolean from ${name} due its ${typename(source)} type`);
	return source.valueOf();
};
Boolean.export = function(source) {
	return source.valueOf();
};
// node_modules/adaptive-extender/dist/core/bigint.js
BigInt.import = function(source, name) {
	if (typeof source !== "string") throw new TypeError(`Unable to import bigint from ${name} due its ${typename(source)} type`);
	return BigInt(source);
};
BigInt.export = function(source) {
	return source.toString();
};
// node_modules/adaptive-extender/dist/core/iterator.js
var { trunc: trunc$5 } = Math;
Iterator.range = function* (min, max) {
	min = trunc$5(min);
	max = trunc$5(max);
	for (let index = min; index < max; index++) yield index;
};
Iterator.zip = function* (...iterables) {
	const iterators = iterables.map((iterable) => iterable[Symbol.iterator]());
	while (true) {
		const values = [];
		for (const iterator of iterators) {
			const result = iterator.next();
			if (result.done) return;
			values.push(result.value);
		}
		yield values;
	}
};
// node_modules/adaptive-extender/dist/core/array.js
var { trunc: trunc$4 } = Math;
Array.import = function(source, name) {
	if (!Array.isArray(source)) throw new TypeError(`Unable to import array from ${name} due its ${typename(source)} type`);
	return source;
};
Array.export = function(source) {
	return source;
};
Array.Of = function(type) {
	return {
		[Symbol.hasInstance](instance) {
			return Array[Symbol.hasInstance](instance);
		},
		get name() {
			return `${type.name}[]`;
		},
		import(source, name) {
			return Array.import(source, name).map((item, index) => type.import(item, `${name}[${index}]`));
		},
		export(source) {
			return source.map((item) => type.export(item));
		}
	};
};
Array.range = function(min, max) {
	return Array.from(Iterator.range(min, max));
};
Array.prototype.swap = function(index1, index2) {
	index1 = trunc$4(index1);
	index2 = trunc$4(index2);
	const temporary = this[index1];
	this[index1] = this[index2];
	this[index2] = temporary;
};
Array.prototype.resize = function(length, $default) {
	const start = this.length;
	this.length = length;
	this.fill($default, start);
	return this;
};
Array.prototype.remove = function(value) {
	const index = this.indexOf(value);
	if (index < 0) return false;
	this.splice(index, 1);
	return true;
};
// node_modules/adaptive-extender/dist/core/object.js
Object.import = function(source, name) {
	if (typeof source !== "object" || source === null) throw new TypeError(`Unable to import object from ${name} due its ${typename(source)} type`);
	return source;
};
Object.export = function(source) {
	return source;
};
// node_modules/adaptive-extender/dist/core/map.js
Map.AsRecord = function(type) {
	return {
		[Symbol.hasInstance](instance) {
			return Map[Symbol.hasInstance](instance);
		},
		get name() {
			return `Map<string, ${type.name}>`;
		},
		import(source, name) {
			const record = Object.import(source, name);
			const map = /* @__PURE__ */ new Map();
			for (const key of Object.keys(record)) map.set(key, type.import(Reflect.get(record, key), `${name}[${JSON.stringify(key)}]`));
			return map;
		},
		export(source) {
			const record = {};
			for (const [key, value] of source) Reflect.set(record, key, type.export(value));
			return record;
		}
	};
};
Map.AsTuples = function(typeKey, typeValue) {
	return {
		[Symbol.hasInstance](instance) {
			return Map[Symbol.hasInstance](instance);
		},
		get name() {
			return `Map<${typeKey.name}, ${typeValue.name}>`;
		},
		import(source, name) {
			const array = Array.import(source, name);
			const map = /* @__PURE__ */ new Map();
			for (let index = 0; index < array.length; index++) {
				const tuple = Array.import(array[index], `${name}[${index}]`);
				const key = typeKey.import(tuple[0], `${name}[${index}][0]`);
				const value = typeValue.import(tuple[1], `${name}[${index}][1]`);
				map.set(key, value);
			}
			return map;
		},
		export(source) {
			return Array.from(source, ([key, value]) => [typeKey.export(key), typeValue.export(value)]);
		}
	};
};
Map.prototype.add = function(key, value) {
	if (this.has(key)) return false;
	this.set(key, value);
	return true;
};
// node_modules/adaptive-extender/dist/core/error.js
Error.from = function(reason) {
	if (reason instanceof Error) return reason;
	return new Error(reason ?? "Undefined reason");
};
Error.prototype.toString = function() {
	return this.stack ?? `${this.name}: ${this.message}`;
};
ReferenceError.suppress = function(value, message = "Expected a reference with not missing value") {
	if (value === void 0 || value === null) throw new ReferenceError(message);
	return value;
};
// node_modules/adaptive-extender/dist/core/portable.js
Reflect.set(Symbol, "metadata", Reflect.get(Symbol, "metadata") ?? Symbol.for("Symbol.metadata"));
var FieldDescriptor = class {
	#key;
	#association;
	#type;
	constructor(key, type, options = {}) {
		this.#key = key;
		this.#association = options.name ?? key;
		this.#type = type;
	}
	get key() {
		return this.#key;
	}
	get association() {
		return this.#association;
	}
	import(object, name) {
		const association = this.#association;
		return this.#type.import(Reflect.get(object, association), `${name}.${association}`);
	}
	export(source) {
		return this.#type.export(Reflect.get(source, this.#key));
	}
};
var ModelSchema = class ModelSchema {
	static #schemas = /* @__PURE__ */ new WeakMap();
	static #collect(object) {
		const fields = /* @__PURE__ */ new Map();
		let current = object;
		while (current !== null) {
			for (const [key, descriptor] of PortabilityMetadata.for(current).fields) fields.add(key, descriptor);
			current = Object.getPrototypeOf(current);
		}
		return fields;
	}
	static resolve(model) {
		const schemas = ModelSchema.#schemas;
		let schema = schemas.get(model);
		if (schema !== void 0) return schema;
		const object = ReferenceError.suppress(model[Symbol.metadata], `Required an implementation of Symbol.metadata in '${model.name}' to use portability`);
		const { discriminator, descendants } = Object.hasOwn(model, Symbol.metadata) ? PortabilityMetadata.for(object) : new PortabilityMetadata();
		schema = descendants.length > 0 ? new PolymorphicSchema(discriminator, descendants) : new ConcreteSchema(model, ModelSchema.#collect(object));
		schemas.set(model, schema);
		return schema;
	}
};
var ConcreteSchema = class extends ModelSchema {
	#model;
	#fields;
	constructor(model, fields) {
		super();
		this.#model = model;
		this.#fields = fields;
	}
	import(source, name) {
		const object = Object.import(source, name);
		const instance = Reflect.construct(this.#model, []);
		for (const descriptor of this.#fields.values()) {
			const key = descriptor.key;
			if (Reflect.get(object, descriptor.association) === void 0 && Reflect.get(instance, key) !== void 0) continue;
			Reflect.set(instance, key, descriptor.import(object, name));
		}
		return instance;
	}
	export(source) {
		const target = /* @__PURE__ */ new Object();
		for (const descriptor of this.#fields.values()) Reflect.set(target, descriptor.association, descriptor.export(source));
		return target;
	}
};
var PolymorphicSchema = class extends ModelSchema {
	#discriminator;
	#descendants;
	constructor(discriminator, descendants) {
		super();
		this.#discriminator = discriminator;
		this.#descendants = descendants;
	}
	import(source, name) {
		const key = this.#discriminator;
		const object = Object.import(source, name);
		const value = Reflect.get(object, key);
		if (value === void 0) throw new TypeError(`Missing '${key}' discriminator in ${name}`);
		const discriminator = String.import(value, `${name}.${key}`);
		const descriptor = this.#descendants.find((descendant) => descendant.accepts(discriminator));
		if (descriptor === void 0) throw new TypeError(`Unknown '${discriminator}' discriminator for ${name}`);
		return descriptor.import(source, name);
	}
	export(source) {
		const descriptor = this.#descendants.find((descendant) => descendant.owns(source));
		if (descriptor === void 0) throw new TypeError(`Invalid '${typename(source)}' type for source`);
		const exported = descriptor.export(source);
		Reflect.set(exported, this.#discriminator, descriptor.discriminator);
		return exported;
	}
};
var PortabilityMetadata = class PortabilityMetadata {
	static #registry = /* @__PURE__ */ new WeakMap();
	#fields = /* @__PURE__ */ new Map();
	#descendants = [];
	#discriminator = "$type";
	static for(metadata) {
		const registry = PortabilityMetadata.#registry;
		let entry = registry.get(metadata);
		if (entry !== void 0) return entry;
		entry = new PortabilityMetadata();
		registry.set(metadata, entry);
		return entry;
	}
	get fields() {
		return this.#fields;
	}
	get descendants() {
		return this.#descendants;
	}
	get discriminator() {
		return this.#discriminator;
	}
	set discriminator(value) {
		this.#discriminator = value;
	}
};
/**
* The abstract base class for all portable data models.
* Provides mechanism for type-safe import and export of data structures.
*/
var Model = class {
	/**
	* Creates an instance of the model from a raw source.
	* @param source The raw source object.
	* @param name The context path for error reporting.
	* @throws {TypeError} If validation fails or types do not match.
	*/
	static import(source, name) {
		return ModelSchema.resolve(this).import(source, name);
	}
	/**
	* Serializes the model instance to a raw object.
	* @param source The model instance to export.
	*/
	static export(source) {
		return ModelSchema.resolve(this).export(source);
	}
};
function Field(type, options = {}) {
	return function(target, context) {
		if (context.static) throw new TypeError("Portable fields cannot be static");
		const key = context.name;
		if (typeof key === "symbol") throw new TypeError("Symbols are not supported as portable keys");
		const { fields } = PortabilityMetadata.for(context.metadata);
		if (!fields.has(key)) fields.set(key, new FieldDescriptor(key, type, options));
	};
}
/**
* Portable adapter class for nullable (possibly-null) types.
* Use `Nullable.Of(type)` to wrap an adapter, and `Nullable.map` for conditional mapping.
*/
var Nullable = class Nullable {
	constructor() {
		throw new TypeError("Unable to create an instance of a static class");
	}
	/**
	* Creates a portable wrapper for nullable types.
	* @param type The inner portable type.
	*/
	static Of(type) {
		return {
			[Symbol.hasInstance](instance) {
				return type[Symbol.hasInstance](instance);
			},
			get name() {
				return `${type.name} | null`;
			},
			import(source, name) {
				return Nullable.map(source, (source) => type.import(source, name));
			},
			export(source) {
				return Nullable.map(source, (source) => type.export(source));
			}
		};
	}
	/**
	* Applies a callback to a non-null value, or passes through `null` unchanged.
	* @param value The value to map.
	* @param callback The function to apply if the value is not null.
	*/
	static map(value, callback) {
		if (value === null) return value;
		return callback(value);
	}
};
// node_modules/adaptive-extender/dist/core/date.js
Date.import = function(source, name) {
	if (typeof source !== "string") throw new TypeError(`Unable to import date from ${name} due its ${typename(source)} type`);
	return new Date(source);
};
Date.export = function(source) {
	return source.toISOString();
};
Date.isInvalid = function(date) {
	if (!(date instanceof Date)) return false;
	return Number.isNaN(date.getTime());
};
Date.AsTimestamp = {
	[Symbol.hasInstance](instance) {
		return Date[Symbol.hasInstance](instance);
	},
	get name() {
		return "Timestamp";
	},
	import(source, name) {
		if (typeof source !== "number") throw new TypeError(`Unable to import date from ${name} due its ${typename(source)} type`);
		return new Date(source);
	},
	export(source) {
		return source.getTime();
	}
};
Date.AsUnixSeconds = {
	[Symbol.hasInstance](instance) {
		return Date[Symbol.hasInstance](instance);
	},
	get name() {
		return "UnixSeconds";
	},
	import(source, name) {
		if (typeof source !== "number") throw new TypeError(`Unable to import date from ${name} due its ${typename(source)} type`);
		return /* @__PURE__ */ new Date(source * 1e3);
	},
	export(source) {
		return Math.trunc(source.getTime() / 1e3);
	}
};
Date.prototype.insteadInvalid = function(value) {
	if (Date.isInvalid(this)) return value;
	return this;
};
// node_modules/adaptive-extender/dist/core/math.js
var { PI, trunc: trunc$3, pow, round } = Math;
Number.prototype.clamp = function(min, max) {
	const result = +this;
	if (result < min) return min;
	if (result > max) return max;
	return result;
};
function normalize(value, min, max) {
	if (min === max) throw new Error("Minimum and maximum of the original range cant be equal");
	return (value - min) / (max - min);
}
function lerp(value, min1, max1, min2, max2) {
	if (min1 === max1) throw new Error("Minimum and maximum of the original range cant be equal");
	return min2 + (max2 - min2) * ((value - min1) / (max1 - min1));
}
Number.prototype.lerp = function(min1, max1, min2, max2) {
	if (min2 === void 0 || max2 === void 0) return normalize(+this, min1, max1);
	return lerp(+this, min1, max1, min2, max2);
};
function repeat(value, length) {
	if (length === 0) throw new RangeError("Length must not be zero");
	return (value % length + length) % length;
}
function wrap(value, start, length) {
	return repeat(value - start, length) + start;
}
Number.prototype.mod = function(arg1, arg2) {
	if (arg2 === void 0) return repeat(+this, arg1);
	return wrap(+this, arg1, arg2);
};
Number.prototype.snap = function(step) {
	return round(+this / step) * step;
};
Math.split = function(x) {
	const integer = trunc$3(x);
	return [integer, x - integer];
};
Math.sqpw = function(x) {
	return x * x;
};
Math.toDegrees = function(radians) {
	return radians * (180 / PI);
};
Math.toRadians = function(degrees) {
	return degrees * (PI / 180);
};
Math.meanArithmetic = function(...values) {
	let summary = 0;
	for (let index = 0; index < values.length; index++) summary += values[index];
	return summary / values.length;
};
Math.meanGeometric = function(...values) {
	let product = 1;
	for (let index = 0; index < values.length; index++) product *= values[index];
	return pow(product, 1 / values.length);
};
Math.meanHarmonic = function(...values) {
	let summary = 0;
	for (let index = 0; index < values.length; index++) {
		const value = values[index];
		if (value === 0) return NaN;
		summary += 1 / value;
	}
	return values.length / summary;
};
// node_modules/adaptive-extender/dist/core/set.js
Set.Of = function(type) {
	return {
		[Symbol.hasInstance](instance) {
			return Set[Symbol.hasInstance](instance);
		},
		get name() {
			return `Set<${type.name}>`;
		},
		import(source, name) {
			const array = Array.import(source, name);
			const set = /* @__PURE__ */ new Set();
			for (let index = 0; index < array.length; index++) set.add(type.import(array[index], `${name}[${index}]`));
			return set;
		},
		export(source) {
			return Array.from(source, (item) => type.export(item));
		}
	};
};
Set.prototype.toggle = function(value, force) {
	if (!(force ?? !this.has(value))) {
		this.delete(value);
		return false;
	}
	this.add(value);
	return true;
};
// node_modules/adaptive-extender/dist/core/promise.js
Object.defineProperty(Promise.prototype, "isSettled", { async get() {
	const symbol = Symbol();
	try {
		return await Promise.race([this, symbol]) !== symbol;
	} catch {
		return true;
	}
} });
Object.defineProperty(Promise.prototype, "isResolved", { async get() {
	try {
		await this;
		return true;
	} catch {
		return false;
	}
} });
Object.defineProperty(Promise.prototype, "isRejected", { async get() {
	try {
		await this;
		return false;
	} catch {
		return true;
	}
} });
Object.defineProperty(Promise.prototype, "value", { async get() {
	try {
		return await this;
	} catch {
		throw new Error("Unable to get value of rejected promise");
	}
} });
Object.defineProperty(Promise.prototype, "reason", { async get() {
	try {
		await this;
	} catch (reason) {
		return reason;
	}
	throw new Error("Unable to get reason of resolved promise");
} });
// node_modules/adaptive-extender/dist/core/random.js
var { random, floor, imul } = Math;
var Xoshiro128 = class Xoshiro128 {
	#state = /* @__PURE__ */ new Uint32Array(4);
	constructor(seed) {
		let value = seed;
		const state = this.#state;
		for (let index = 0; index < state.length; index++) {
			value = value + 0x9e3779b9 | 0;
			let mix = imul(value ^ value >>> 16, 569420461);
			mix = imul(mix ^ mix >>> 15, 0x735a2d97);
			state[index] = mix ^ mix >>> 15;
		}
	}
	next() {
		const state = this.#state;
		const result = imul(Xoshiro128.#rotl(imul(state[1], 5), 7), 9) >>> 0;
		const value = state[1] << 9;
		state[2] ^= state[0];
		state[3] ^= state[1];
		state[1] ^= state[2];
		state[0] ^= state[3];
		state[2] ^= value;
		state[3] = Xoshiro128.#rotl(state[3], 11);
		return result / 4294967296;
	}
	static #rotl(value, shift) {
		return value << shift | value >>> 32 - shift;
	}
};
(class Random {
	static #global = new Random();
	#engine = null;
	constructor(seed) {
		if (seed === void 0) return;
		if (!Number.isFinite(seed)) throw new Error(`The seed ${seed} must be a finite number`);
		this.#engine = new Xoshiro128(seed);
	}
	/**
	* Gets the global shared random generator instance.
	*/
	static get global() {
		return Random.#global;
	}
	#random() {
		const engine = this.#engine;
		if (engine === null) return random();
		return engine.next();
	}
	#number(min, max) {
		const ratio = this.#random();
		const range = max - min;
		if (Number.isFinite(range)) return ratio * range + min;
		return min + ratio * max - ratio * min;
	}
	#integer(min, max) {
		return floor(this.#number(min, max + 1));
	}
	boolean(factor = .5) {
		if (!Number.isFinite(factor)) throw new Error(`The factor ${factor} must be a finite number`);
		if (0 > factor || factor > 1) throw new RangeError(`The factor ${factor} is out of range [0 - 1]`);
		return this.#random() < factor;
	}
	number(arg1, arg2) {
		if (arg1 === void 0) return this.#number(-Number.MAX_VALUE, Number.MAX_VALUE);
		if (arg2 === void 0) return this.#number(0, arg1);
		return this.#number(arg1, arg2);
	}
	integer(arg1, arg2) {
		if (arg1 === void 0) return this.#integer(Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER);
		if (arg2 === void 0) return this.#integer(0, arg1);
		return this.#integer(arg1, arg2);
	}
	/**
	* Selects a random item from a non-empty array.
	* @param array The array to pick from.
	* @returns A random element from the array.
	* @throws {Error} If the array is empty.
	*/
	item(array) {
		if (array.length < 1) throw new Error(`Array must have at least 1 item`);
		return array[this.#integer(0, array.length - 1)];
	}
	/**
	* Creates a shuffled range of numbers between `min` and `max`.
	* @param min Minimum value (inclusive).
	* @param max Maximum value (inclusive).
	* @returns An array of shuffled numbers in the specified range.
	*/
	range(min, max) {
		const array = Array.range(min, max);
		this.shuffle(array);
		return array;
	}
	subarray(array, count = array.length) {
		if (!Number.isInteger(count)) throw new Error(`The count ${count} must be a finite integer number`);
		if (0 > count || count > array.length) throw new RangeError(`The count ${count} is out of range [0 - ${array.length}]`);
		const clone = Array.from(array);
		const subarray = [];
		for (let index = 0; index < count; index++) subarray.push(...clone.splice(this.#integer(0, clone.length - 1), 1));
		return subarray;
	}
	/**
	* Randomly shuffles the order of elements in an array in place.
	* @param array The array to shuffle.
	*/
	shuffle(array) {
		for (let index = 0; index < array.length - 1; index++) {
			const pair = this.#integer(index, array.length - 1);
			if (pair === index) continue;
			array.swap(index, pair);
		}
	}
	/**
	* Selects a random item from a weighted set of cases.
	* @param cases An iterable of item/weight pairs.
	* @returns A randomly selected item, with probability proportional to its weight.
	* @throws {Error} If the iterable yields no items.
	*/
	case(cases) {
		const array = Array.from(cases);
		let summary = 0;
		for (let index = 0; index < array.length; index++) summary += array[index][1];
		const random = this.#number(0, summary);
		let begin = 0;
		for (let index = 0; index < array.length; index++) {
			const [item, weight] = array[index];
			const end = begin + weight;
			if (begin <= random && random < end) return item;
			begin = end;
		}
		throw new Error(`The cases must have at least 1 item`);
	}
});
// node_modules/adaptive-extender/dist/core/color.js
var { min, max: max$1, trunc: trunc$2, abs: abs$1 } = Math;
/**
* Represents available color formats.
*/
var ColorFormats;
(function(ColorFormats) {
	ColorFormats["rgb"] = "RGB";
	ColorFormats["hsl"] = "HSL";
	ColorFormats["hex"] = "HEX";
})(ColorFormats || (ColorFormats = {}));
(class Color {
	#rgb = new Uint8ClampedArray([
		0,
		0,
		0
	]);
	/**
	* Gets the red color component.
	*/
	get red() {
		return this.#rgb[0];
	}
	/**
	* Sets the red color component.
	*/
	set red(value) {
		if (!Number.isFinite(value)) return;
		const rgb = this.#rgb;
		rgb[0] = value;
		Color.#RGBtoHSL(rgb, this.#hsl);
	}
	/**
	* Gets the green color component.
	*/
	get green() {
		return this.#rgb[1];
	}
	/**
	* Sets the green color component.
	*/
	set green(value) {
		if (!Number.isFinite(value)) return;
		const rgb = this.#rgb;
		rgb[1] = value;
		Color.#RGBtoHSL(rgb, this.#hsl);
	}
	/**
	* Gets the blue color component.
	*/
	get blue() {
		return this.#rgb[2];
	}
	/**
	* Sets the blue color component.
	*/
	set blue(value) {
		if (!Number.isFinite(value)) return;
		const rgb = this.#rgb;
		rgb[2] = value;
		Color.#RGBtoHSL(rgb, this.#hsl);
	}
	#hsl = new Uint16Array([
		0,
		0,
		0
	]);
	/**
	* Gets the hue color component.
	*/
	get hue() {
		return this.#hsl[0];
	}
	/**
	* Sets the hue color component.
	*/
	set hue(value) {
		if (!Number.isFinite(value)) return;
		const hsl = this.#hsl;
		hsl[0] = value.mod(360);
		Color.#HSLtoRGB(hsl, this.#rgb);
	}
	/**
	* Gets the saturation color component.
	*/
	get saturation() {
		return this.#hsl[1];
	}
	/**
	* Sets the saturation color component.
	*/
	set saturation(value) {
		if (!Number.isFinite(value)) return;
		const hsl = this.#hsl;
		hsl[1] = value.clamp(0, 100);
		Color.#HSLtoRGB(hsl, this.#rgb);
	}
	/**
	* Gets the lightness color component.
	*/
	get lightness() {
		return this.#hsl[2];
	}
	/**
	* Sets the lightness color component.
	*/
	set lightness(value) {
		if (!Number.isFinite(value)) return;
		const hsl = this.#hsl;
		hsl[2] = value.clamp(0, 100);
		Color.#HSLtoRGB(hsl, this.#rgb);
	}
	#alpha = 1;
	/**
	* Gets the alpha color component.
	*/
	get alpha() {
		return this.#alpha;
	}
	/**
	* Sets the alpha color component.
	*/
	set alpha(value) {
		if (!Number.isFinite(value)) return;
		this.#alpha = value.clamp(0, 1);
	}
	static #patternRGB = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i;
	static #patternRGBA = /^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\S+)\s*\)$/i;
	static #patternHSL = /^hsl\(\s*(\d+)(?:deg)?\s*,\s*(\d+)(?:%)?\s*,\s*(\d+)(?:%)?\s*\)$/i;
	static #patternHSLA = /^hsla\(\s*(\d+)(?:deg)?\s*,\s*(\d+)(?:%)?\s*,\s*(\d+)(?:%)?\s*,\s*(\S+)\s*\)$/i;
	static #patternHEX = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;
	static #patternHEXA = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;
	static #variations = Object.values(ColorFormats).flatMap((format) => [{
		format,
		deep: false
	}, {
		format,
		deep: true
	}]);
	constructor(source) {
		if (!(source instanceof Color)) return;
		this.#rgb = Uint8ClampedArray.from(source.#rgb);
		this.#hsl = Uint16Array.from(source.#hsl);
		this.#alpha = source.#alpha;
	}
	static fromRGB(red, green, blue, alpha = 1) {
		if (!Number.isFinite(red)) throw new Error(`The red ${red} must be a finite number`);
		if (!Number.isFinite(green)) throw new Error(`The green ${green} must be a finite number`);
		if (!Number.isFinite(blue)) throw new Error(`The blue ${blue} must be a finite number`);
		if (!Number.isFinite(alpha)) throw new Error(`The alpha ${alpha} must be a finite number`);
		const color = new Color();
		const rgb = color.#rgb;
		rgb[0] = red;
		rgb[1] = green;
		rgb[2] = blue;
		color.#alpha = alpha.clamp(0, 1);
		Color.#RGBtoHSL(rgb, color.#hsl);
		return color;
	}
	static fromHSL(hue, saturation, lightness, alpha = 1) {
		if (!Number.isFinite(hue)) throw new Error(`The hue ${hue} must be a finite number`);
		if (!Number.isFinite(saturation)) throw new Error(`The saturation ${saturation} must be a finite number`);
		if (!Number.isFinite(lightness)) throw new Error(`The lightness ${lightness} must be a finite number`);
		if (!Number.isFinite(alpha)) throw new Error(`The alpha ${alpha} must be a finite number`);
		const color = new Color();
		const hsl = color.#hsl;
		hsl[0] = hue.mod(360);
		hsl[1] = saturation.clamp(0, 100);
		hsl[2] = lightness.clamp(0, 100);
		color.#alpha = alpha.clamp(0, 1);
		Color.#HSLtoRGB(hsl, color.#rgb);
		return color;
	}
	static #parse(string, deep, format) {
		switch (format) {
			case ColorFormats.rgb: {
				const match = (deep ? Color.#patternRGBA : Color.#patternRGB).exec(string.trim());
				if (match === null) return null;
				const [, red, green, blue, alpha = 1] = match.map((part) => Number(part));
				if (![
					red,
					green,
					blue,
					alpha
				].every(Number.isFinite)) return null;
				return Color.fromRGB(red, green, blue, alpha);
			}
			case ColorFormats.hsl: {
				const match = (deep ? Color.#patternHSLA : Color.#patternHSL).exec(string.trim());
				if (match === null) return null;
				const [, hue, saturation, lightness, alpha = 1] = match.map((part) => Number(part));
				if (![
					hue,
					saturation,
					lightness,
					alpha
				].every(Number.isFinite)) return null;
				return Color.fromHSL(hue, saturation, lightness, alpha);
			}
			case ColorFormats.hex: {
				const match = (deep ? Color.#patternHEXA : Color.#patternHEX).exec(string.trim());
				if (match === null) return null;
				const [, red, green, blue, alpha] = match.map((part) => Number.parseInt(part, 16));
				return Color.fromRGB(red, green, blue, deep ? alpha / 255 : 1);
			}
			default: throw new Error(`Invalid '${format}' format for color`);
		}
	}
	static tryParse(string, options = {}) {
		let variations = Color.#variations;
		for (const key in options) {
			const value = Reflect.get(options, key);
			if (value === void 0) continue;
			variations = variations.filter((properties) => Reflect.get(properties, key) === value);
		}
		for (const { format, deep } of variations) {
			const color = Color.#parse(string, deep, format);
			if (color !== null) return color;
		}
		return null;
	}
	static parse(string, options = {}) {
		const color = Color.tryParse(string, options);
		if (color === null) throw new SyntaxError(`Unable to parse '${string}' of any selected variation`);
		return color;
	}
	static #toChannel(offset, hue, saturation, lightness) {
		const sector = (offset + hue) % 12;
		return lightness - saturation * min(lightness, 1 - lightness) * min(sector - 3, 9 - sector).clamp(-1, 1);
	}
	/**
	* @param hsl [0 - 360], [0 - 100], [0 - 100]
	* @param rgb [0 - 255], [0 - 255], [0 - 255]
	*/
	static #HSLtoRGB(hsl, rgb) {
		const hue = hsl[0] / 30;
		const saturation = hsl[1] / 100;
		const lightness = hsl[2] / 100;
		rgb[0] = Color.#toChannel(0, hue, saturation, lightness) * 255;
		rgb[1] = Color.#toChannel(8, hue, saturation, lightness) * 255;
		rgb[2] = Color.#toChannel(4, hue, saturation, lightness) * 255;
	}
	static #toHue(maximum, red, green, blue, difference) {
		switch (maximum) {
			case red: return (green - blue) / difference + 0;
			case green: return (blue - red) / difference + 2;
			case blue: return (red - green) / difference + 4;
			default: throw new Error(`Invalid '${maximum}' maximum for colors`);
		}
	}
	/**
	* @param rgb [0 - 255], [0 - 255], [0 - 255]
	* @param hsl [0 - 360], [0 - 100], [0 - 100]
	*/
	static #RGBtoHSL(rgb, hsl) {
		const red = rgb[0] / 255;
		const green = rgb[1] / 255;
		const blue = rgb[2] / 255;
		const minimum = min(red, green, blue);
		const maximum = max$1(red, green, blue);
		const difference = maximum - minimum;
		let hue = Color.#toHue(maximum, red, green, blue, difference);
		hue = difference && hue;
		if (hue < 0) hue += 6;
		hsl[0] = hue * 60;
		const median = 1 - abs$1(maximum + minimum - 1);
		hsl[1] = (median && difference / median) * 100;
		hsl[2] = (maximum + minimum) / 2 * 100;
	}
	static #toLinear(byte) {
		const channel = byte / 255;
		if (channel <= .04045) return channel / 12.92;
		return ((channel + .055) / 1.055) ** 2.4;
	}
	static #toLuminance(red, green, blue) {
		return Color.#toLinear(red) * .2126 + Color.#toLinear(green) * .7152 + Color.#toLinear(blue) * .0722;
	}
	static #toHEXString(byte) {
		return byte.toString(16).padStart(2, "0");
	}
	toString(options = {}) {
		let { format, deep } = options;
		format ??= ColorFormats.rgb;
		deep ??= true;
		switch (format) {
			case ColorFormats.rgb: return `rgb${deep ? "a" : String.empty}(${this.red}, ${this.green}, ${this.blue}${deep ? `, ${this.alpha}` : String.empty})`;
			case ColorFormats.hsl: return `hsl${deep ? "a" : String.empty}(${this.hue}deg, ${this.saturation}%, ${this.lightness}%${deep ? `, ${this.alpha}` : String.empty})`;
			case ColorFormats.hex: return `#${Color.#toHEXString(this.red)}${Color.#toHEXString(this.green)}${Color.#toHEXString(this.blue)}${deep ? Color.#toHEXString(trunc$2(this.alpha * 255)) : String.empty}`;
			default: throw new Error(`Invalid '${format}' format for color`);
		}
	}
	/**
	* Transparent color preset.
	*/
	static get newTransparent() {
		return Color.fromRGB(0, 0, 0, 0);
	}
	/**
	* Maroon color preset.
	*/
	static get newMaroon() {
		return Color.fromRGB(128, 0, 0);
	}
	/**
	* Red color preset.
	*/
	static get newRed() {
		return Color.fromRGB(255, 0, 0);
	}
	/**
	* Orange color preset.
	*/
	static get newOrange() {
		return Color.fromRGB(255, 165, 0);
	}
	/**
	* Yellow color preset.
	*/
	static get newYellow() {
		return Color.fromRGB(255, 255, 0);
	}
	/**
	* Olive color preset.
	*/
	static get newOlive() {
		return Color.fromRGB(128, 128, 0);
	}
	/**
	* Green color preset.
	*/
	static get newGreen() {
		return Color.fromRGB(0, 128, 0);
	}
	/**
	* Purple color preset.
	*/
	static get newPurple() {
		return Color.fromRGB(128, 0, 128);
	}
	/**
	* Fuchsia color preset.
	*/
	static get newFuchsia() {
		return Color.fromRGB(255, 0, 255);
	}
	/**
	* Lime color preset.
	*/
	static get newLime() {
		return Color.fromRGB(0, 255, 0);
	}
	/**
	* Teal color preset.
	*/
	static get newTeal() {
		return Color.fromRGB(0, 128, 128);
	}
	/**
	* Aqua color preset.
	*/
	static get newAqua() {
		return Color.fromRGB(0, 255, 255);
	}
	/**
	* Blue color preset.
	*/
	static get newBlue() {
		return Color.fromRGB(0, 0, 255);
	}
	/**
	* Navy color preset.
	*/
	static get newNavy() {
		return Color.fromRGB(0, 0, 128);
	}
	/**
	* Black color preset.
	*/
	static get newBlack() {
		return new Color();
	}
	/**
	* Gray color preset.
	*/
	static get newGray() {
		return Color.fromRGB(128, 128, 128);
	}
	/**
	* Silver color preset.
	*/
	static get newSilver() {
		return Color.fromRGB(192, 192, 192);
	}
	/**
	* White color preset.
	*/
	static get newWhite() {
		return Color.fromRGB(255, 255, 255);
	}
	static mix(first, second, ratio = .5) {
		if (!Number.isFinite(ratio)) throw new Error(`The ratio ${ratio} must be a finite number`);
		ratio = ratio.clamp(0, 1);
		const red = first.red + (second.red - first.red) * ratio;
		const green = first.green + (second.green - first.green) * ratio;
		const blue = first.blue + (second.blue - first.blue) * ratio;
		const alpha = first.alpha + (second.alpha - first.alpha) * ratio;
		return Color.fromRGB(red, green, blue, alpha);
	}
	/**
	* Calculates the WCAG contrast ratio of two colors, ignoring the alpha channel.
	* @param first The first color.
	* @param second The second color.
	* @returns The contrast ratio [1 - 21].
	*/
	static contrast(first, second) {
		const luminance = Color.#toLuminance(first.red, first.green, first.blue);
		const luminance2 = Color.#toLuminance(second.red, second.green, second.blue);
		return (max$1(luminance, luminance2) + .05) / (min(luminance, luminance2) + .05);
	}
	grayscale(scale = 1) {
		if (!Number.isFinite(scale)) throw new Error(`The scale ${scale} must be a finite number`);
		scale = scale.clamp(0, 1);
		const { red, green, blue } = this;
		const achromatic = (red + green + blue) / 3;
		const rgb = this.#rgb;
		rgb[0] = red + (achromatic - red) * scale;
		rgb[1] = green + (achromatic - green) * scale;
		rgb[2] = blue + (achromatic - blue) * scale;
		Color.#RGBtoHSL(rgb, this.#hsl);
		return this;
	}
	redEmphasis(scale = 1) {
		if (!Number.isFinite(scale)) throw new Error(`The scale ${scale} must be a finite number`);
		scale = scale.clamp(0, 1);
		const { green, blue } = this;
		const average = (green + blue) / 2;
		const rgb = this.#rgb;
		rgb[1] = green + (average - green) * scale;
		rgb[2] = blue + (average - blue) * scale;
		Color.#RGBtoHSL(rgb, this.#hsl);
		return this;
	}
	greenEmphasis(scale = 1) {
		if (!Number.isFinite(scale)) throw new Error(`The scale ${scale} must be a finite number`);
		scale = scale.clamp(0, 1);
		const { red, blue } = this;
		const average = (red + blue) / 2;
		const rgb = this.#rgb;
		rgb[0] = red + (average - red) * scale;
		rgb[2] = blue + (average - blue) * scale;
		Color.#RGBtoHSL(rgb, this.#hsl);
		return this;
	}
	blueEmphasis(scale = 1) {
		if (!Number.isFinite(scale)) throw new Error(`The scale ${scale} must be a finite number`);
		scale = scale.clamp(0, 1);
		const { red, green } = this;
		const average = (red + green) / 2;
		const rgb = this.#rgb;
		rgb[0] = red + (average - red) * scale;
		rgb[1] = green + (average - green) * scale;
		Color.#RGBtoHSL(rgb, this.#hsl);
		return this;
	}
	invert(scale = 1) {
		if (!Number.isFinite(scale)) throw new Error(`The scale ${scale} must be a finite number`);
		scale = scale.clamp(0, 1);
		const { red, green, blue } = this;
		const rgb = this.#rgb;
		rgb[0] = red + (255 - red - red) * scale;
		rgb[1] = green + (255 - green - green) * scale;
		rgb[2] = blue + (255 - blue - blue) * scale;
		Color.#RGBtoHSL(rgb, this.#hsl);
		return this;
	}
	sepia(scale = 1) {
		if (!Number.isFinite(scale)) throw new Error(`The scale ${scale} must be a finite number`);
		scale = scale.clamp(0, 1);
		const { red, green, blue } = this;
		const redness = red * .393 + green * .769 + blue * .189;
		const greenness = red * .349 + green * .686 + blue * .168;
		const blueness = red * .272 + green * .534 + blue * .131;
		const rgb = this.#rgb;
		rgb[0] = red + (redness - red) * scale;
		rgb[1] = green + (greenness - green) * scale;
		rgb[2] = blue + (blueness - blue) * scale;
		Color.#RGBtoHSL(rgb, this.#hsl);
		return this;
	}
	/**
	* Rotates the hue of the current color by the given angle in degrees.
	* @param angle Rotation angle in degrees.
	* @returns The modified current color.
	* @throws {Error} If `angle` is not a finite number.
	*/
	rotate(angle) {
		if (!Number.isFinite(angle)) throw new Error(`The angle ${angle} must be a finite number`);
		this.hue += angle;
		return this;
	}
	/**
	* Sets the saturation of the current color by scale.
	* @param scale Saturation scale [0 - 1].
	* @returns The modified current color.
	* @throws {Error} If `scale` is not a finite number.
	*/
	saturate(scale) {
		if (!Number.isFinite(scale)) throw new Error(`The scale ${scale} must be a finite number`);
		this.saturation = 100 * scale;
		return this;
	}
	/**
	* Sets the lightness of the current color by scale.
	* @param scale Lightness scale [0 - 1].
	* @returns The modified current color.
	* @throws {Error} If `scale` is not a finite number.
	*/
	illuminate(scale) {
		if (!Number.isFinite(scale)) throw new Error(`The scale ${scale} must be a finite number`);
		this.lightness = 100 * scale;
		return this;
	}
	/**
	* Sets the alpha of the current color.
	* @param scale Alpha value [0 - 1].
	* @returns The modified current color.
	* @throws {Error} If `scale` is not a finite number.
	*/
	pass(scale) {
		if (!Number.isFinite(scale)) throw new Error(`The scale ${scale} must be a finite number`);
		this.alpha = scale;
		return this;
	}
});
// node_modules/adaptive-extender/dist/core/timespan.js
var { trunc: trunc$1, abs, sign } = Math;
(class Timespan {
	#value = 0;
	#dm = /* @__PURE__ */ new Int32Array(2);
	#hms = /* @__PURE__ */ new Int8Array(3);
	/**
	* Gets the days component of the timespan.
	*/
	get days() {
		return this.#dm[0];
	}
	/**
	* Sets the days component of the timespan.
	*/
	set days(value) {
		if (!Number.isFinite(value)) return;
		const dm = this.#dm;
		const total = this.#value + Timespan.#toValue(value - dm[0], 0, 0, 0, 0);
		this.#value = total;
		Timespan.#toComponents(total, dm, this.#hms);
	}
	/**
	* Gets the hours component of the timespan.
	*/
	get hours() {
		return this.#hms[0];
	}
	/**
	* Sets the hours component of the timespan.
	*/
	set hours(value) {
		if (!Number.isFinite(value)) return;
		const hms = this.#hms;
		const total = this.#value + Timespan.#toValue(0, value - hms[0], 0, 0, 0);
		this.#value = total;
		Timespan.#toComponents(total, this.#dm, hms);
	}
	/**
	* Gets the minutes component of the timespan.
	*/
	get minutes() {
		return this.#hms[1];
	}
	/**
	* Sets the minutes component of the timespan.
	*/
	set minutes(value) {
		if (!Number.isFinite(value)) return;
		const hms = this.#hms;
		const total = this.#value + Timespan.#toValue(0, 0, value - hms[1], 0, 0);
		this.#value = total;
		Timespan.#toComponents(total, this.#dm, hms);
	}
	/**
	* Gets the seconds component of the timespan.
	*/
	get seconds() {
		return this.#hms[2];
	}
	/**
	* Sets the seconds component of the timespan.
	*/
	set seconds(value) {
		if (!Number.isFinite(value)) return;
		const hms = this.#hms;
		const total = this.#value + Timespan.#toValue(0, 0, 0, value - hms[2], 0);
		this.#value = total;
		Timespan.#toComponents(total, this.#dm, hms);
	}
	/**
	* Gets the milliseconds component of the timespan.
	*/
	get milliseconds() {
		return this.#dm[1];
	}
	/**
	* Sets the milliseconds component of the timespan.
	*/
	set milliseconds(value) {
		if (!Number.isFinite(value)) return;
		const dm = this.#dm;
		const total = this.#value + Timespan.#toValue(0, 0, 0, 0, value - dm[1]);
		this.#value = total;
		Timespan.#toComponents(total, dm, this.#hms);
	}
	static #patternTimespan = /^(-)?(?:(\d+)\.)?(\d{2}):(\d{2}):(\d{2})(?:\.(\d{3}))?$/i;
	constructor(source) {
		if (!(source instanceof Timespan)) return;
		this.#value = source.#value;
		this.#dm = Int32Array.from(source.#dm);
		this.#hms = Int8Array.from(source.#hms);
	}
	/** Creates a Timespan from a total millisecond value. */
	static fromValue(value) {
		if (!Number.isFinite(value)) throw new Error(`The value ${value} must be a finite number`);
		const timespan = new Timespan();
		const total = trunc$1(value);
		timespan.#value = total;
		Timespan.#toComponents(total, timespan.#dm, timespan.#hms);
		return timespan;
	}
	static #fromComponents(days, hours, minutes, seconds, milliseconds) {
		if (!Number.isFinite(days)) throw new Error(`The days ${days} must be a finite number`);
		if (!Number.isFinite(hours)) throw new Error(`The hours ${hours} must be a finite number`);
		if (!Number.isFinite(minutes)) throw new Error(`The minutes ${minutes} must be a finite number`);
		if (!Number.isFinite(seconds)) throw new Error(`The seconds ${seconds} must be a finite number`);
		if (!Number.isFinite(milliseconds)) throw new Error(`The milliseconds ${milliseconds} must be a finite number`);
		const timespan = new Timespan();
		const total = Timespan.#toValue(days, hours, minutes, seconds, milliseconds);
		timespan.#value = total;
		Timespan.#toComponents(total, timespan.#dm, timespan.#hms);
		return timespan;
	}
	static fromComponents(arg1, arg2, arg3, arg4, arg5) {
		if (arg4 === void 0) return Timespan.#fromComponents(0, arg1, arg2, arg3, 0);
		if (arg5 === void 0) return Timespan.#fromComponents(arg1, arg2, arg3, arg4, 0);
		return Timespan.#fromComponents(arg1, arg2, arg3, arg4, arg5);
	}
	/**
	* Attempts to parse a string into a timespan.
	* @returns The parsed timespan, or null if parsing failed.
	*/
	static tryParse(string) {
		const match = Timespan.#patternTimespan.exec(string.trim());
		if (match === null) return null;
		const direction = match[1] === void 0 ? 1 : -1;
		const [, , days, hours, minutes, seconds, milliseconds] = match.map((part) => Number(part ?? 0));
		return Timespan.fromComponents(direction * days, direction * hours, direction * minutes, direction * seconds, direction * milliseconds);
	}
	/**
	* Parses a string into a timespan.
	* @throws {SyntaxError} If the string cannot be parsed.
	*/
	static parse(string) {
		const timespan = Timespan.tryParse(string);
		if (timespan === null) throw new SyntaxError(`Unable to parse '${string}' as timespan`);
		return timespan;
	}
	static #toValue(days, hours, minutes, seconds, milliseconds) {
		let value = 0;
		value = (value + days) * 24;
		value = (value + hours) * 60;
		value = (value + minutes) * 60;
		value = (value + seconds) * 1e3;
		value = value + milliseconds;
		return trunc$1(value);
	}
	static #toComponents(value, dm, hms) {
		const multiplier = sign(value).insteadZero(1);
		value = abs(value);
		dm[1] = value % 1e3 * multiplier;
		value = trunc$1(value / 1e3);
		hms[2] = value % 60 * multiplier;
		value = trunc$1(value / 60);
		hms[1] = value % 60 * multiplier;
		value = trunc$1(value / 60);
		hms[0] = value % 24 * multiplier;
		value = trunc$1(value / 24);
		dm[0] = value * multiplier;
	}
	/**
	* Returns the total millisecond value of the timespan.
	*/
	valueOf() {
		return this.#value;
	}
	toString(options = {}) {
		let { full } = options;
		full ??= true;
		const [days, milliseconds] = this.#dm;
		const [hours, minutes, seconds] = this.#hms;
		let string = String.empty;
		if (this.#value < 0) string += "-";
		if (days !== 0 || full) string += `${days.toString()}.`;
		string += `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
		if (milliseconds !== 0 || full) string += `.${milliseconds.toString().padStart(3, "0")}`;
		return string;
	}
	[Symbol.toPrimitive](hint) {
		switch (hint) {
			case "number": return this.valueOf();
			case "boolean": return Boolean(this.#value);
			case "string": return this.toString();
			default: throw new Error(`Invalid '${hint}' hint for primitive`);
		}
	}
	static #MIN_VALUE = Object.freeze(Timespan.fromValue(Number.MIN_SAFE_INTEGER));
	/**
	* The minimum representable timespan.
	*/
	static get MIN_VALUE() {
		return Timespan.#MIN_VALUE;
	}
	static #MAX_VALUE = Object.freeze(Timespan.fromValue(Number.MAX_SAFE_INTEGER));
	/**
	* The maximum representable timespan.
	*/
	static get MAX_VALUE() {
		return Timespan.#MAX_VALUE;
	}
	/**
	* Creates a new zero timespan.
	*/
	static get newZero() {
		return new Timespan();
	}
	/**
	* Creates a new timespan representing one millisecond.
	*/
	static get newMillisecond() {
		return Timespan.fromComponents(0, 0, 0, 0, 1);
	}
	/**
	* Creates a new timespan representing one second.
	*/
	static get newSecond() {
		return Timespan.fromComponents(0, 0, 0, 1, 0);
	}
	/**
	* Creates a new timespan representing one minute.
	*/
	static get newMinute() {
		return Timespan.fromComponents(0, 0, 1, 0, 0);
	}
	/**
	* Creates a new timespan representing one hour.
	*/
	static get newHour() {
		return Timespan.fromComponents(0, 1, 0, 0, 0);
	}
	/**
	* Creates a new timespan representing one day.
	*/
	static get newDay() {
		return Timespan.fromComponents(1, 0, 0, 0, 0);
	}
	/**
	* Returns the absolute duration of this timespan.
	*/
	duration() {
		return Timespan.fromValue(abs(this.#value));
	}
	/**
	* Returns a new timespan with inverted sign.
	*/
	invert() {
		return Timespan.fromValue(-this.#value);
	}
});
// node_modules/adaptive-extender/dist/core/version.js
var { trunc } = Math;
// node_modules/adaptive-extender/dist/core/uri.js
var _a;
var { max } = Math;
var URISyntax = class URISyntax {
	static #ucschar = "\\u{A0}-\\u{D7FF}\\u{F900}-\\u{FDCF}\\u{FDF0}-\\u{FFEF}\\u{10000}-\\u{1FFFD}\\u{20000}-\\u{2FFFD}\\u{30000}-\\u{3FFFD}\\u{40000}-\\u{4FFFD}\\u{50000}-\\u{5FFFD}\\u{60000}-\\u{6FFFD}\\u{70000}-\\u{7FFFD}\\u{80000}-\\u{8FFFD}\\u{90000}-\\u{9FFFD}\\u{A0000}-\\u{AFFFD}\\u{B0000}-\\u{BFFFD}\\u{C0000}-\\u{CFFFD}\\u{D0000}-\\u{DFFFD}\\u{E1000}-\\u{EFFFD}";
	static #iprivate = "\\u{E000}-\\u{F8FF}\\u{F0000}-\\u{FFFFD}\\u{100000}-\\u{10FFFD}";
	static #unreserved = "A-Za-z0-9\\-._~";
	static #delimiters = "!$&'()*+,;=";
	static #scheme = /^[A-Za-z][A-Za-z0-9+\-.]*$/;
	static #port = /^[0-9]*$/;
	static #name = URISyntax.#compose("", "");
	static #username = URISyntax.#illegal("", "");
	static #userinfo = URISyntax.#illegal(":", "");
	static #path = URISyntax.#illegal(":@/", "");
	static #query = URISyntax.#illegal(":@/?", URISyntax.#iprivate);
	static #fragment = URISyntax.#illegal(":@/?", "");
	static #literal = /^\[(.*)\]$/su;
	static #future = /^[vV][0-9A-Fa-f]+\.[A-Za-z0-9\-._~!$&'()*+,;=:]+$/;
	static #ipv4 = /^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
	static #h16 = /^[0-9A-Fa-f]{1,4}$/;
	static #character = new RegExp(`^[${URISyntax.#unreserved}${URISyntax.#ucschar}]$`, "u");
	static #encoded = /(?:%[0-9A-Fa-f]{2})+/g;
	static #reserved = /[!'()~]/g;
	static #edges = /^[\u0000-\u0020]+|(?<![\u0000-\u0020])[\u0000-\u0020]+$/g;
	static #breaks = /[\t\n\r]/g;
	static #compose(extra, additional) {
		return new RegExp(`^(?:[${URISyntax.#unreserved}${URISyntax.#ucschar}${URISyntax.#delimiters}${extra}${additional}]|%[0-9A-Fa-f]{2})*$`, "u");
	}
	static #illegal(extra, additional) {
		return new RegExp(`%(?![0-9A-Fa-f]{2})|[^${URISyntax.#unreserved}${URISyntax.#ucschar}${URISyntax.#delimiters}${extra}${additional}%]`, "gu");
	}
	static clean(text) {
		return text.replace(URISyntax.#edges, "").replace(URISyntax.#breaks, "");
	}
	static isScheme(text) {
		return URISyntax.#scheme.test(text);
	}
	static isHost(text) {
		const literal = URISyntax.#literal.exec(text);
		if (literal === null) return URISyntax.#name.test(text);
		const [, address] = literal;
		return URISyntax.#future.test(address) || URISyntax.#isIPv6(address);
	}
	static isPort(text) {
		return URISyntax.#port.test(text);
	}
	static fixUsername(text) {
		return text.replace(URISyntax.#username, URISyntax.#percent);
	}
	static fixUserinfo(text) {
		return text.replace(URISyntax.#userinfo, URISyntax.#percent);
	}
	static fixPath(text) {
		return text.replace(URISyntax.#path, URISyntax.#percent);
	}
	static fixQuery(text) {
		return text.replace(URISyntax.#query, URISyntax.#percent);
	}
	static fixFragment(text) {
		return text.replace(URISyntax.#fragment, URISyntax.#percent);
	}
	static #isIPv6(text) {
		const halves = text.split("::");
		if (halves.length > 2) return false;
		let count = 0;
		for (let index = 0; index < halves.length; index++) {
			const half = halves[index];
			if (half === "") continue;
			const groups = half.split(":");
			for (let position = 0; position < groups.length; position++) {
				const group = groups[position];
				if (index === halves.length - 1 && position === groups.length - 1 && URISyntax.#ipv4.test(group)) {
					count += 2;
					continue;
				}
				if (!URISyntax.#h16.test(group)) return false;
				count++;
			}
		}
		if (halves.length === 2) return count <= 7;
		return count === 8;
	}
	static normalize(text) {
		return text.replace(URISyntax.#encoded, (run) => URISyntax.#utf8(URISyntax.#bytes(run), URISyntax.#keep, URISyntax.#hex));
	}
	static decode(text) {
		return text.replaceAll("+", " ").replace(URISyntax.#encoded, (run) => URISyntax.#utf8(URISyntax.#bytes(run), String.fromCodePoint, URISyntax.#replacement));
	}
	static encode(text) {
		return encodeURIComponent(text.toWellFormed()).replace(URISyntax.#reserved, URISyntax.#percent).replaceAll("%20", "+");
	}
	static #percent(character) {
		const point = character.codePointAt(0);
		if (point === void 0 || point >= 128) return encodeURIComponent(character.toWellFormed());
		return `%${point.toString(16).toUpperCase().padStart(2, "0")}`;
	}
	static #keep(point) {
		const character = String.fromCodePoint(point);
		if (URISyntax.#character.test(character)) return character;
		return URISyntax.#percent(character);
	}
	static #hex(bytes, begin, end) {
		let result = "";
		for (let index = begin; index < end; index++) result += `%${bytes[index].toString(16).toUpperCase().padStart(2, "0")}`;
		return result;
	}
	static #replacement() {
		return "�";
	}
	static #bytes(run) {
		const bytes = [];
		for (let index = 0; index < run.length; index += 3) bytes.push(Number.parseInt(run.slice(index + 1, index + 3), 16));
		return bytes;
	}
	static #utf8(bytes, valid, invalid) {
		let result = "";
		let needed = 0;
		let seen = 0;
		let point = 0;
		let lower = 128;
		let upper = 191;
		let begin = 0;
		for (let index = 0; index < bytes.length; index++) {
			const byte = bytes[index];
			if (needed === 0) {
				begin = index;
				if (byte <= 127) {
					result += valid(byte);
					continue;
				}
				if (byte >= 194 && byte <= 223) {
					needed = 1;
					point = byte & 31;
					continue;
				}
				if (byte >= 224 && byte <= 239) {
					if (byte === 224) lower = 160;
					if (byte === 237) upper = 159;
					needed = 2;
					point = byte & 15;
					continue;
				}
				if (byte >= 240 && byte <= 244) {
					if (byte === 240) lower = 144;
					if (byte === 244) upper = 143;
					needed = 3;
					point = byte & 7;
					continue;
				}
				result += invalid(bytes, index, index + 1);
				continue;
			}
			if (byte < lower || byte > upper) {
				result += invalid(bytes, begin, index);
				needed = 0;
				seen = 0;
				point = 0;
				lower = 128;
				upper = 191;
				index--;
				continue;
			}
			lower = 128;
			upper = 191;
			point = point << 6 | byte & 63;
			seen++;
			if (seen !== needed) continue;
			result += valid(point);
			needed = 0;
			seen = 0;
			point = 0;
		}
		if (needed !== 0) result += invalid(bytes, begin, bytes.length);
		return result;
	}
};
var URIReference = class {
	static #pattern = /^(?:([^:/?#]+):)?(?:\/\/([^/?#]*))?([^?#]*)(?:\?([^#]*))?(?:#(.*))?$/su;
	static #authority = /^(?:(.*)@)?(\[[^\]@]*\]|[^:@]*)(?::([^@]*))?$/su;
	static #ports = /* @__PURE__ */ new Map([
		["http", 80],
		["https", 443],
		["ws", 80],
		["wss", 443],
		["ftp", 21]
	]);
	scheme = null;
	userinfo = null;
	host = null;
	port = null;
	path = "";
	query = null;
	fragment = null;
	static parse(text) {
		const match = _a.#pattern.exec(URISyntax.clean(text));
		if (match === null) return null;
		const [, scheme, authority, path, query, fragment] = match;
		const reference = new _a();
		if (scheme !== void 0) {
			if (!URISyntax.isScheme(scheme)) return null;
			reference.scheme = scheme;
		}
		if (authority !== void 0 && !reference.#readAuthority(authority)) return null;
		reference.path = URISyntax.fixPath(path);
		if (query !== void 0) reference.query = URISyntax.fixQuery(query);
		if (fragment !== void 0) reference.fragment = URISyntax.fixFragment(fragment);
		return reference;
	}
	#readAuthority(authority) {
		const parts = _a.#authority.exec(authority);
		if (parts === null) return false;
		const [, userinfo, host, port] = parts;
		if (userinfo !== void 0) this.userinfo = URISyntax.fixUserinfo(userinfo);
		if (!URISyntax.isHost(host)) return false;
		this.host = host;
		if (port === void 0) return true;
		if (!URISyntax.isPort(port)) return false;
		this.port = port;
		return true;
	}
	static splitHost(text) {
		const parts = _a.#authority.exec(text);
		if (parts === null) return null;
		const [, userinfo, host, port] = parts;
		if (userinfo !== void 0) return null;
		return [host, port ?? null];
	}
	assign(source) {
		this.scheme = source.scheme;
		this.userinfo = source.userinfo;
		this.host = source.host;
		this.port = source.port;
		this.path = source.path;
		this.query = source.query;
		this.fragment = source.fragment;
	}
	copy() {
		const reference = new _a();
		reference.assign(this);
		return reference;
	}
	#adoptAuthority(source) {
		this.userinfo = source.userinfo;
		this.host = source.host;
		this.port = source.port;
	}
	resolve(base) {
		const target = new _a();
		target.fragment = this.fragment;
		if (this.scheme !== null) {
			target.scheme = this.scheme;
			target.#adoptAuthority(this);
			target.path = _a.#collapse(this.path);
			target.query = this.query;
			return target;
		}
		target.scheme = base.scheme;
		if (this.host !== null) {
			target.#adoptAuthority(this);
			target.path = _a.#collapse(this.path);
			target.query = this.query;
			return target;
		}
		target.#adoptAuthority(base);
		if (this.path === "") {
			target.path = base.path;
			target.query = this.query ?? base.query;
			return target;
		}
		target.query = this.query;
		if (this.path.startsWith("/")) {
			target.path = _a.#collapse(this.path);
			return target;
		}
		target.path = _a.#collapse(_a.#merge(base, this.path));
		return target;
	}
	static #merge(base, path) {
		if (base.host !== null && base.path === "") return `/${path}`;
		return base.path.slice(0, base.path.lastIndexOf("/") + 1) + path;
	}
	static #collapse(path) {
		let input = path;
		let output = "";
		while (input.length > 0) {
			if (input.startsWith("../")) {
				input = input.slice(3);
				continue;
			}
			if (input.startsWith("./")) {
				input = input.slice(2);
				continue;
			}
			if (input.startsWith("/./")) {
				input = input.slice(2);
				continue;
			}
			if (input === "/.") {
				input = "/";
				continue;
			}
			if (input.startsWith("/../") || input === "/..") {
				input = `/${input.slice(input === "/.." ? 3 : 4)}`;
				output = output.slice(0, max(output.lastIndexOf("/"), 0));
				continue;
			}
			if (input === "." || input === "..") {
				input = "";
				continue;
			}
			const slash = input.indexOf("/", 1);
			const segment = slash < 0 ? input : input.slice(0, slash);
			output += segment;
			input = input.slice(segment.length);
		}
		return output;
	}
	get origin() {
		const { scheme, host, port } = this;
		if (scheme === null || host === null || host === "") return "null";
		const name = scheme.toLowerCase();
		let result = `${name}://${host.toLowerCase()}`;
		if (port === null || port === "") return result;
		if (Number(port) === _a.#ports.get(name)) return result;
		result += `:${Number(port)}`;
		return result;
	}
	normalize() {
		const { scheme, userinfo, host, port } = this;
		if (scheme !== null) this.scheme = scheme.toLowerCase();
		if (userinfo !== null) this.userinfo = URISyntax.normalize(userinfo);
		if (host !== null) this.host = URISyntax.normalize(URISyntax.normalize(host).toLowerCase());
		const fallback = this.scheme === null ? void 0 : _a.#ports.get(this.scheme);
		if (port === "" || port !== null && Number(port) === fallback) this.port = null;
		this.path = _a.#collapse(URISyntax.normalize(this.path));
		if (this.host !== null && this.path === "" && fallback !== void 0) this.path = "/";
		const { query, fragment } = this;
		if (query !== null) this.query = URISyntax.normalize(query);
		if (fragment !== null) this.fragment = URISyntax.normalize(fragment);
	}
	toString() {
		const { scheme, userinfo, host, port, path, query, fragment } = this;
		let result = "";
		if (scheme !== null) result += `${scheme}:`;
		if (host !== null) {
			result += "//";
			if (userinfo !== null) result += `${userinfo}@`;
			result += host;
			if (port !== null) result += `:${port}`;
		}
		if (host === null && path.startsWith("//")) result += "/.";
		result += path;
		if (query !== null) result += `?${query}`;
		if (fragment !== null) result += `#${fragment}`;
		return result;
	}
};
_a = URIReference;
// node_modules/adaptive-extender/dist/core/function.js
Object.defineProperty(Function, "empty", {
	value: () => {},
	writable: false
});
// \0@oxc-project+runtime@0.164.0/helpers/esm/runInitializers.js
/**
* Run initializers stored in slot `flags >> 1` of the decorator context array.
* If `flags & 1`, these are extra initializers which are called for their side effects.
* Otherwise each initializer transforms `value`, which is returned.
*/
function _runInitializers(array, flags, self, value) {
	for (var i = 0, fns = array[flags >> 1], n = fns && fns.length; i < n; i++) flags & 1 ? fns[i].call(self) : value = fns[i].call(self, value);
	return value;
}
// \0@oxc-project+runtime@0.164.0/helpers/esm/typeof.js
function _typeof(o) {
	"@babel/helpers - typeof";
	return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o) {
		return typeof o;
	} : function(o) {
		return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o;
	}, _typeof(o);
}
// \0@oxc-project+runtime@0.164.0/helpers/esm/toPrimitive.js
function toPrimitive(t, e) {
	if ("object" != _typeof(t) || !t) return t;
	var r;
	if ("undefined" != typeof Symbol && void 0 !== (r = t[Symbol.toPrimitive])) {
		var i = r.call(t, e || "default");
		if ("object" != _typeof(i)) return i;
		throw new TypeError("@@toPrimitive must return a primitive value.");
	}
	return ("string" === e ? String : Number)(t);
}
// \0@oxc-project+runtime@0.164.0/helpers/esm/toPropertyKey.js
function toPropertyKey(t) {
	var i = toPrimitive(t, "string");
	return "symbol" == _typeof(i) ? i : i + "";
}
// \0@oxc-project+runtime@0.164.0/helpers/esm/defineProperty.js
function _defineProperty(e, r, t) {
	return (r = toPropertyKey(r)) in e ? Object.defineProperty(e, r, {
		value: t,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[r] = t, e;
}
// \0@oxc-project+runtime@0.164.0/helpers/esm/decoratorMetadata.js
function _decoratorMetadata(array, target) {
	var symbolMetadata = Symbol.metadata || Symbol["for"]("Symbol.metadata");
	var value = array[3];
	Object.defineProperty(target, symbolMetadata, {
		enumerable: true,
		configurable: true,
		writable: true,
		value
	});
	return target;
}
// \0@oxc-project+runtime@0.164.0/helpers/esm/setClassName.js
function _setClassName(target, name) {
	var desc = Object.getOwnPropertyDescriptor(target, "name");
	if (!desc || "value" in desc && !desc.writable) {
		name = typeof name === "symbol" ? name.description === void 0 ? "" : "[" + name.description + "]" : String(name);
		Object.defineProperty(target, "name", {
			value: name,
			configurable: true
		});
	}
	return target;
}
// \0@oxc-project+runtime@0.164.0/helpers/esm/decorateElement.js
var decoratorStrings = [
	"class",
	"method",
	"getter",
	"setter",
	"accessor",
	"field",
	"value",
	"get",
	"set"
];
function expectFn(fn, message) {
	if (fn !== void 0 && typeof fn !== "function") throw new TypeError(message);
	return fn;
}
function decoratorContext(kind, name, done, metadata, fns) {
	return {
		kind: decoratorStrings[kind],
		name,
		metadata,
		addInitializer: function(fn) {
			if (done._) throw new TypeError("attempted to call addInitializer after decoration was finished");
			fns.push(expectFn(fn || null, "An initializer must be a function"));
		}
	};
}
function expectObject(x) {
	if (Object(x) !== x) throw new TypeError("Decorator access receiver must be an object");
}
function privateHas(brand, x) {
	expectObject(x);
	return typeof brand === "function" ? x === brand : brand.has(x);
}
function privateAccess(kind, brand, desc) {
	function check(x) {
		if (!privateHas(brand, x)) throw new TypeError("Private element is not present on this object");
	}
	var access = { has: function(x) {
		return privateHas(brand, x);
	} };
	if (kind !== 3) access.get = function(x) {
		check(x);
		return kind === 5 ? brand.get(x) : kind === 1 ? desc.value : desc.get.call(x);
	};
	if (kind > 2) access.set = function(x, value) {
		check(x);
		if (kind === 5) brand.set(x, value);
		else desc.set.call(x, value);
	};
	return access;
}
/**
* Apply decorators to a class element or class.
*
* `flags`: kind in bits 0-2 (0 class, 1 method, 2 getter, 3 setter, 4 accessor, 5 field),
* 8 static, 16 private. Decorators are `[receiver, function]` pairs.
*
* Private `elementInfo` contains a brand and a method/accessor descriptor. Field
* brands are WeakMaps; method brands are WeakSets or the original static constructor.
* Public `elementInfo` is an optional per-element descriptor captured by decoratorStart.
*/
function _decorateElement(array, flags, name, decorators, target, elementInfo) {
	var k = flags & 7, s = !!(flags & 8), p = !!(flags & 16);
	if (k && !s && !p) target = target.prototype;
	if (!p && elementInfo && decorators.length === 0) {
		Object.defineProperty(target, name, elementInfo);
		return target;
	}
	var j = k > 3 ? array.length + 1 : k ? s ? 1 : 2 : 0, key = decoratorStrings[k + 5];
	var initializers = k > 3 && (array[j - 1] = []), extraInitializers = array[j] || (array[j] = []);
	var desc = p ? elementInfo[1] : elementInfo || k && k < 5 && Object.getOwnPropertyDescriptor(target, name);
	if (p && k < 5) {
		if (desc.value) Object.defineProperty(desc.value, "name", {
			value: name,
			configurable: true
		});
		if (desc.get) Object.defineProperty(desc.get, "name", {
			value: "get " + name,
			configurable: true
		});
		if (desc.set) Object.defineProperty(desc.set, "name", {
			value: "set " + name,
			configurable: true
		});
	}
	if (!k) {
		name = typeof name === "symbol" ? name.description === void 0 ? "" : "[" + name.description + "]" : String(name);
		_setClassName(target, name);
	}
	for (var i = decorators.length - 1; i >= 0; i--) {
		var done = {}, ctx = decoratorContext(k, name, done, array[3], extraInitializers), it, fn;
		if (k) {
			ctx["static"] = s;
			ctx["private"] = p;
			if (p) ctx.access = privateAccess(k, elementInfo[0], desc);
			else {
				var access = ctx.access = { has: function(x) {
					return name in x;
				} };
				if (k !== 3) access.get = function(x) {
					expectObject(x);
					return x[name];
				};
				if (k > 2) access.set = function(x, y) {
					expectObject(x);
					x[name] = y;
				};
			}
		}
		if (typeof decorators[i][1] !== "function") throw new TypeError("A decorator must be a function");
		it = Function.prototype.call.call(decorators[i][1], decorators[i][0], k ? k < 4 ? desc[key] : k > 4 ? void 0 : {
			get: desc.get,
			set: desc.set
		} : target, ctx);
		done._ = 1;
		if (k !== 4 || it === void 0) {
			if (expectFn(it, (k === 0 ? "class" : k === 5 ? "field" : "method") + " decorators must return a function or undefined")) k > 4 ? initializers.unshift(it) : k ? desc[key] = it : target = it;
		} else if (typeof it !== "object" || it === null) throw new TypeError("accessor decorators must return an object with get, set, or init properties or undefined");
		else {
			if (expectFn(fn = it.get, "accessor.get must be a function")) desc.get = fn;
			if (expectFn(fn = it.set, "accessor.set must be a function")) desc.set = fn;
			if (expectFn(fn = it.init, "accessor.init must be a function")) initializers.unshift(fn);
		}
	}
	if (!k) _decoratorMetadata(array, target);
	if (p) return k === 4 ? desc : k < 4 ? desc[key] : void 0;
	if (desc) Object.defineProperty(target, name, desc);
	return target;
}
// \0@oxc-project+runtime@0.164.0/helpers/esm/decoratorStart.js
/**
* Create the decorator context array for a class.
*
* Slots: 0 class extra initializers, 1 static method extra initializers,
* 2 instance method extra initializers, 3 metadata object, then
* `[initializers, extraInitializers]` pairs for each decorated field and accessor.
*/
function _decoratorStart(base, target, elements) {
	var symbolMetadata = Symbol.metadata || Symbol["for"]("Symbol.metadata");
	var parentMetadata = base == null ? null : base[symbolMetadata];
	var array = [
		,
		,
		,
		Object.create(parentMetadata == null ? null : parentMetadata)
	];
	if (elements) {
		array.p = elements.map(function(element) {
			var flags = element[0], name = element[1], key = element[2];
			var object = flags & 8 ? target : target.prototype;
			var desc = Object.getOwnPropertyDescriptor(object, key);
			delete object[key];
			if (desc.value) _setClassName(desc.value, name);
			if (desc.get) {
				_setClassName(desc.get, name);
				_setClassName(desc.get, "get " + desc.get.name);
			}
			if (desc.set) {
				_setClassName(desc.set, name);
				_setClassName(desc.set, "set " + desc.set.name);
			}
			if ((flags & 7) === 2) delete desc.set;
			if ((flags & 7) === 3) delete desc.get;
			return desc;
		});
		for (var i = 0; i < elements.length; i++) {
			var element = elements[i], first = true;
			for (var j = 0; j < i && first; j++) first = (elements[j][0] & 8) !== (element[0] & 8) || elements[j][1] !== element[1];
			if (first || (element[0] & 7) === 4) Object.defineProperty(element[0] & 8 ? target : target.prototype, element[1], array.p[i]);
		}
	}
	return array;
}
// cards/models/cell.ts
var _superclass$3, _old_dec, _fresh_dec;
var _init$3;
var Edit = class extends (_superclass$3 = Model, _old_dec = [[void 0, Field(String, { name: "old" })]], _fresh_dec = [[void 0, Field(String, { name: "new" })]], _superclass$3) {
	constructor(..._args) {
		super(..._args);
		_defineProperty(this, "old", _runInitializers(_init$3, 8, this));
		_runInitializers(_init$3, 11, this);
		_defineProperty(this, "fresh", _runInitializers(_init$3, 12, this));
		_runInitializers(_init$3, 15, this);
	}
	apply(text) {
		return text.replace(this.old, () => this.fresh);
	}
	count(text) {
		return text.split(this.old).length - 1;
	}
};
_init$3 = _decoratorStart(_superclass$3);
_decorateElement(_init$3, 5, "old", _old_dec, Edit);
_decorateElement(_init$3, 5, "fresh", _fresh_dec, Edit);
_decoratorMetadata(_init$3, Edit);
var Cell = class Cell {
	constructor() {
		if (new.target === Cell) throw new TypeError("Unable to create an instance of an abstract class");
	}
	static import(source, name) {
		if (Array.isArray(source)) return new EditsCell(Array.Of(Edit).import(source, name));
		if (typeof source === "number") return new NumberCell(source);
		return new TextCell(String.import(source, name));
	}
	get value() {
		return null;
	}
	text(now) {
		return now;
	}
	*mistakes(now) {}
};
var TextCell = class extends Cell {
	#text;
	constructor(text) {
		super();
		this.#text = text;
	}
	text(now) {
		return this.#text;
	}
};
var NumberCell = class extends Cell {
	#value;
	constructor(value) {
		super();
		this.#value = value;
	}
	get value() {
		return this.#value;
	}
	text(now) {
		return String(this.#value);
	}
};
var EditsCell = class extends Cell {
	#edits;
	constructor(edits) {
		super();
		this.#edits = edits;
	}
	text(now) {
		return this.#edits.reduce((text, edit) => edit.apply(text), now);
	}
	*mistakes(now) {
		let text = now;
		for (const edit of this.#edits) {
			const found = edit.count(text);
			if (found !== 1) yield `old text found ${found} times: ${edit.old}`;
			text = edit.apply(text);
		}
	}
};
// \0@oxc-project+runtime@0.164.0/helpers/esm/checkPrivateRedeclaration.js
function _checkPrivateRedeclaration(e, t) {
	if (t.has(e)) throw new TypeError("Cannot initialize the same private elements twice on an object");
}
// \0@oxc-project+runtime@0.164.0/helpers/esm/classPrivateMethodInitSpec.js
function _classPrivateMethodInitSpec(e, a) {
	_checkPrivateRedeclaration(e, a), a.add(e);
}
// \0@oxc-project+runtime@0.164.0/helpers/esm/classPrivateFieldInitSpec.js
function _classPrivateFieldInitSpec(e, t, a) {
	_checkPrivateRedeclaration(e, t), t.set(e, a);
}
// \0@oxc-project+runtime@0.164.0/helpers/esm/assertClassBrand.js
function _assertClassBrand(e, t, n) {
	if ("function" == typeof e ? e === t : e.has(t)) return arguments.length < 3 ? t : n;
	throw new TypeError("Private element is not present on this object");
}
// \0@oxc-project+runtime@0.164.0/helpers/esm/classPrivateFieldGet2.js
function _classPrivateFieldGet2(s, a) {
	return s.get(_assertClassBrand(s, a));
}
// \0@oxc-project+runtime@0.164.0/helpers/esm/classPrivateFieldSet2.js
function _classPrivateFieldSet2(s, a, r) {
	return s.set(_assertClassBrand(s, a), r), r;
}
// cards/models/row.ts
var _superclass$2, _kind_dec, _label_dec, _detail_dec, _language_dec, _measure_dec, _better_dec, _rank_dec, _comments_dec, _live_dec;
var _init$2, _staticBrand, _Row2;
var Kind = /* @__PURE__ */ function(Kind) {
	Kind["code"] = "code";
	Kind["output"] = "output";
	Kind["number"] = "number";
	Kind["result"] = "result";
	return Kind;
}({});
var Letter = /* @__PURE__ */ function(Letter) {
	Letter["now"] = "now";
	return Letter;
}({});
var _kinds = /* @__PURE__ */ new WeakMap();
var _code = /* @__PURE__ */ new WeakMap();
var _reaction = /* @__PURE__ */ new WeakMap();
var _extension = /* @__PURE__ */ new WeakMap();
var _letter$1 = /* @__PURE__ */ new WeakMap();
var _cells = /* @__PURE__ */ new WeakMap();
var _Row_brand = /* @__PURE__ */ new WeakSet();
var _Row = class Row extends (_superclass$2 = Model, _kind_dec = [[void 0, Field(Nullable.Of(String), { name: "kind" })]], _label_dec = [[void 0, Field(String, { name: "label" })]], _detail_dec = [[void 0, Field(Nullable.Of(String), { name: "detail" })]], _language_dec = [[void 0, Field(Nullable.Of(String), { name: "language" })]], _measure_dec = [[void 0, Field(Nullable.Of(String), { name: "unit" })]], _better_dec = [[void 0, Field(Nullable.Of(String), { name: "better" })]], _rank_dec = [[void 0, Field(Nullable.Of(Array.Of(Array.Of(String))), { name: "rank" })]], _comments_dec = [[void 0, Field(Map.AsRecord(String), { name: "say" })]], _live_dec = [[void 0, Field(Boolean, { name: "live" })]], _superclass$2) {
	constructor() {
		super();
		_classPrivateMethodInitSpec(this, _Row_brand);
		_classPrivateFieldInitSpec(this, _cells, /* @__PURE__ */ new Map());
		_defineProperty(this, "kind", _runInitializers(_init$2, 8, this));
		_runInitializers(_init$2, 11, this);
		_defineProperty(this, "label", _runInitializers(_init$2, 12, this));
		_runInitializers(_init$2, 15, this);
		_defineProperty(this, "detail", _runInitializers(_init$2, 16, this));
		_runInitializers(_init$2, 19, this);
		_defineProperty(this, "language", _runInitializers(_init$2, 20, this));
		_runInitializers(_init$2, 23, this);
		_defineProperty(this, "measure", _runInitializers(_init$2, 24, this));
		_runInitializers(_init$2, 27, this);
		_defineProperty(this, "better", _runInitializers(_init$2, 28, this));
		_runInitializers(_init$2, 31, this);
		_defineProperty(this, "rank", _runInitializers(_init$2, 32, this));
		_runInitializers(_init$2, 35, this);
		_defineProperty(this, "comments", _runInitializers(_init$2, 36, this));
		_runInitializers(_init$2, 39, this);
		_defineProperty(this, "live", _runInitializers(_init$2, 40, this));
		_runInitializers(_init$2, 43, this);
		this.kind = null;
		this.detail = null;
		this.language = null;
		this.measure = null;
		this.better = null;
		this.rank = null;
		this.comments = /* @__PURE__ */ new Map();
		this.live = false;
	}
	static import(source, name) {
		const row = super.import(source, name);
		if (!(row instanceof _Row)) return row;
		const cells = /* @__PURE__ */ new Map();
		for (const [letter, cell] of Object.entries(source)) if (_classPrivateFieldGet2(_letter$1, _Row).test(letter)) cells.set(letter, Cell.import(cell, `${name}.${letter}`));
		_classPrivateFieldSet2(_cells, row, cells);
		return row;
	}
	get unit() {
		const { measure } = this;
		return measure === null ? String.empty : ` ${measure}`;
	}
	get tangible() {
		const { kind } = this;
		return kind === "output" || kind === "result";
	}
	get written() {
		const { kind } = this;
		return kind !== "number" && kind !== "result";
	}
	say(letter) {
		return this.comments.get(letter) ?? String.empty;
	}
	value(letter) {
		return _classPrivateFieldGet2(_cells, this).get(letter)?.value ?? null;
	}
	text(letter) {
		return _classPrivateFieldGet2(_cells, this).get(letter)?.text(_get_now.call(_assertClassBrand(_Row_brand, this))) ?? String.empty;
	}
	level(letter) {
		const { kind, better, rank } = this;
		if (kind === "number") {
			const value = this.value(letter);
			if (value === null) return null;
			return better === "higher" ? -value : value;
		}
		const level = (rank ?? []).findIndex((tie) => tie.includes(letter));
		return level < 0 ? null : level;
	}
	beats(letter, letter2) {
		const level = this.level(letter);
		const level2 = this.level(letter2);
		return level !== null && level2 !== null && level < level2;
	}
	*mistakes(letters) {
		const { kind } = this;
		const kinds = _classPrivateFieldGet2(_kinds, _Row);
		yield* _assertClassBrand(_Row_brand, this, _titleMistakes).call(this);
		if (kind === null || !kinds.includes(kind)) return yield `kind is "${kind}", expected ${kinds.join(", ")}`;
		const missing = letters.filter((letter) => !_classPrivateFieldGet2(_cells, this).has(letter));
		if (missing.length > 0) return yield `no cell for ${missing.join(", ")}`;
		yield* _assertClassBrand(_Row_brand, this, _cellMistakes).call(this, letters);
		yield* _assertClassBrand(_Row_brand, this, _languageMistakes).call(this);
		yield* _assertClassBrand(_Row_brand, this, _liveMistakes).call(this, letters);
		if (kind === "number") yield* _assertClassBrand(_Row_brand, this, _numberMistakes$1).call(this, letters);
		else yield* _assertClassBrand(_Row_brand, this, _rankMistakes).call(this, letters);
		if (new Set(letters.map((letter) => this.text(letter))).size === 1) yield "every cell is equal, so it shows no diff";
		else if (kind !== "code" && new Set(letters.map((letter) => this.level(letter))).size === 1) yield "a result row ranks everything equal";
	}
};
_Row2 = _Row;
function _get_now() {
	return _classPrivateFieldGet2(_cells, this).get("now")?.text(String.empty) ?? String.empty;
}
function* _titleMistakes() {
	const { label } = this;
	if (_classPrivateFieldGet2(_code, _Row2).test(label)) yield "the title holds code: write what the row compares in plain words, and put the file or input in detail";
	if (label.split(" ").length > 4) yield "the title is longer than 4 words";
}
function* _cellMistakes(letters) {
	for (const letter of letters) {
		const mistakes = _classPrivateFieldGet2(_cells, this).get(letter)?.mistakes(_get_now.call(_assertClassBrand(_Row_brand, this))) ?? [];
		for (const mistake of mistakes) yield `${letter} ${mistake}`;
	}
}
function* _numberMistakes$1(letters) {
	const { better } = this;
	if (better !== "lower" && better !== "higher") yield `better is "${better}", expected lower or higher`;
	for (const letter of letters) if (this.value(letter) === null) yield `${letter} is not a number`;
}
function _named(extension) {
	switch (extension) {
		case "cs": return "csharp";
		case "css": return "css";
		case "go": return "go";
		case "html": return "html";
		case "js": return "javascript";
		case "json": return "json";
		case "md": return "markdown";
		case "mjs": return "javascript";
		case "ps1": return "powershell";
		case "py": return "python";
		case "qrz": return "qrz";
		case "sh": return "shellscript";
		case "sql": return "sql";
		case "ts": return "typescript";
		case "tsx": return "tsx";
		case "xml": return "xml";
		case "yml": return "yaml";
		case "yaml": return "yaml";
		default: return null;
	}
}
function _get_expected() {
	const [, extension] = this.detail?.match(_classPrivateFieldGet2(_extension, _Row2)) ?? [];
	if (extension === void 0) return null;
	return _assertClassBrand(_staticBrand, _Row2, _named).call(_Row2, extension.toLowerCase());
}
function* _languageMistakes() {
	const { written, language, kind, detail } = this;
	const expected = _get_expected.call(_assertClassBrand(_Row_brand, this));
	if (kind === "code" && language !== null && expected !== null && language !== expected) yield `language is "${language}", but ${detail} is ${expected}`;
	if (written && language === null) yield "no language: name the exact one, or plaintext for text without a language";
	if (!written && language !== null) yield "only a code or output row has a language";
}
function* _liveMistakes(letters) {
	const { kind, live } = this;
	if (live && kind !== "result") yield "only a result row can be live";
	if (!live && kind === "result" && letters.some((letter) => _classPrivateFieldGet2(_reaction, _Row2).test(this.text(letter)))) yield "a cell reacts to the reader, so the row needs live: true";
}
function* _rankMistakes(letters) {
	const { rank } = this;
	if (rank === null) return yield "no rank";
	const ranked = rank.flat();
	if (ranked.toSorted().join() !== letters.toSorted().join()) yield `rank holds ${ranked.join(", ")}, columns are ${letters.join(", ")}`;
	for (const [index, letter] of letters.entries()) for (const letter2 of letters.slice(index + 1)) if (this.text(letter) === this.text(letter2) && this.level(letter) !== this.level(letter2)) yield `${letter} and ${letter2} are equal but ranked differently`;
}
_init$2 = _decoratorStart(_superclass$2);
_staticBrand = /* @__PURE__ */ new WeakSet();
_staticBrand.add(_Row);
_decorateElement(_init$2, 5, "kind", _kind_dec, _Row);
_decorateElement(_init$2, 5, "label", _label_dec, _Row);
_decorateElement(_init$2, 5, "detail", _detail_dec, _Row);
_decorateElement(_init$2, 5, "language", _language_dec, _Row);
_decorateElement(_init$2, 5, "measure", _measure_dec, _Row);
_decorateElement(_init$2, 5, "better", _better_dec, _Row);
_decorateElement(_init$2, 5, "rank", _rank_dec, _Row);
_decorateElement(_init$2, 5, "comments", _comments_dec, _Row);
_decorateElement(_init$2, 5, "live", _live_dec, _Row);
_decoratorMetadata(_init$2, _Row);
_classPrivateFieldInitSpec(_Row, _kinds, Object.freeze(Object.values(Kind)));
_classPrivateFieldInitSpec(_Row, _code, /[·`(){}\[\]<>=;:_\\/|]|\.\w|[a-z][A-Z]/);
_classPrivateFieldInitSpec(_Row, _reaction, /\s(on[a-z]+|interestfor|commandfor|popovertarget|title)\s*=/i);
_classPrivateFieldInitSpec(_Row, _extension, /\.([a-z]+)$/i);
_classPrivateFieldInitSpec(_Row, _letter$1, /^(now|[a-z])$/i);
var Row = _Row;
// cards/models/wording.ts
var Wording = class Wording {
	static #title = new Wording(2, 8);
	static #question = new Wording(5, 12);
	static #description = new Wording(6, 16);
	#least;
	#most;
	constructor(least, most) {
		this.#least = least;
		this.#most = most;
	}
	static get title() {
		return Wording.#title;
	}
	static get question() {
		return Wording.#question;
	}
	static get description() {
		return Wording.#description;
	}
	static count(text) {
		return text?.match(/\S+/g)?.length ?? 0;
	}
	*mistakes(name, text) {
		const least = this.#least;
		const most = this.#most;
		const count = Wording.count(text);
		if (count < least) return yield `${name} has ${count} words: under ${least} it is only a label`;
		if (count > most) yield `${name} has ${count} words, at most ${most}: write each fact once`;
	}
};
// cards/models/card.ts
var _superclass$1, _title_dec, _idea_dec, _recommended_dec, _superclass2$1, _number_dec$1, _problem_dec$1, _about_dec, _solutions_dec, _rows_dec;
var _init$1, _init2$1;
var Solution = class extends (_superclass$1 = Model, _title_dec = [[void 0, Field(Nullable.Of(String), { name: "title" })]], _idea_dec = [[void 0, Field(Nullable.Of(String), { name: "idea" })]], _recommended_dec = [[void 0, Field(Nullable.Of(String), { name: "recommended" })]], _superclass$1) {
	constructor() {
		super();
		_defineProperty(this, "title", _runInitializers(_init$1, 8, this));
		_runInitializers(_init$1, 11, this);
		_defineProperty(this, "idea", _runInitializers(_init$1, 12, this));
		_runInitializers(_init$1, 15, this);
		_defineProperty(this, "recommended", _runInitializers(_init$1, 16, this));
		_runInitializers(_init$1, 19, this);
		this.title = null;
		this.idea = null;
		this.recommended = null;
	}
	*mistakes(letter) {
		yield* Wording.title.mistakes(`${letter}: the title`, this.title);
		yield* Wording.description.mistakes(`${letter}: the description`, this.idea);
	}
};
_init$1 = _decoratorStart(_superclass$1);
_decorateElement(_init$1, 5, "title", _title_dec, Solution);
_decorateElement(_init$1, 5, "idea", _idea_dec, Solution);
_decorateElement(_init$1, 5, "recommended", _recommended_dec, Solution);
_decoratorMetadata(_init$1, Solution);
var _Card_brand = /* @__PURE__ */ new WeakSet();
var Card = class extends (_superclass2$1 = Model, _number_dec$1 = [[void 0, Field(Number, { name: "number" })]], _problem_dec$1 = [[void 0, Field(Nullable.Of(String), { name: "problem" })]], _about_dec = [[void 0, Field(Nullable.Of(String), { name: "about" })]], _solutions_dec = [[void 0, Field(Map.AsRecord(Solution), { name: "solutions" })]], _rows_dec = [[void 0, Field(Array.Of(Row), { name: "rows" })]], _superclass2$1) {
	constructor() {
		super();
		_classPrivateMethodInitSpec(this, _Card_brand);
		_defineProperty(this, "number", _runInitializers(_init2$1, 8, this));
		_runInitializers(_init2$1, 11, this);
		_defineProperty(this, "problem", _runInitializers(_init2$1, 12, this));
		_runInitializers(_init2$1, 15, this);
		_defineProperty(this, "about", _runInitializers(_init2$1, 16, this));
		_runInitializers(_init2$1, 19, this);
		_defineProperty(this, "solutions", _runInitializers(_init2$1, 20, this));
		_runInitializers(_init2$1, 23, this);
		_defineProperty(this, "rows", _runInitializers(_init2$1, 24, this));
		_runInitializers(_init2$1, 27, this);
		this.problem = null;
		this.about = null;
	}
	get letters() {
		return Array.from(this.solutions.keys());
	}
	get recommended() {
		return this.letters.filter((letter) => this.solutions.get(letter)?.recommended !== null);
	}
	*mistakes() {
		const { number } = this;
		for (const mistakes of [
			_assertClassBrand(_Card_brand, this, _columnMistakes).call(this),
			_assertClassBrand(_Card_brand, this, _textMistakes).call(this),
			_assertClassBrand(_Card_brand, this, _rowMistakes).call(this),
			_assertClassBrand(_Card_brand, this, _balanceMistakes).call(this)
		]) for (const mistake of mistakes) yield `card ${number}: ${mistake}`;
	}
};
function* _columnMistakes() {
	const { letters, recommended } = this;
	const [first, ...others] = letters;
	if (first !== Letter.now || others.length === 0 || others.join() !== others.toSorted().join()) yield `columns are ${letters.join(", ")}, expected now first, then A, B…`;
	if (recommended.length !== 1) yield `${recommended.length} recommended columns, expected 1`;
}
function* _textMistakes() {
	yield* Wording.question.mistakes("the question", this.problem);
	yield* Wording.description.mistakes("its description", this.about);
	for (const [letter, solution] of this.solutions) yield* solution.mistakes(letter);
}
function* _rowMistakes() {
	const { letters, rows } = this;
	for (const row of rows) for (const mistake of row.mistakes(letters)) yield `row "${row.label}": ${mistake}`;
	if (!rows.some((row) => row.tangible)) yield "no output or result row: show what each solution gives";
}
function* _balanceMistakes() {
	const { letters, rows, recommended } = this;
	const best = recommended.at(0) ?? null;
	for (const letter of letters) {
		if (letter === Letter.now) continue;
		if (!rows.some((row) => row.beats(letter, Letter.now))) yield `${letter} never beats Now: drop it, or add the row with its win`;
		if (best === null || letter === best) continue;
		if (!rows.some((row) => row.beats(best, letter))) yield `${letter} never loses to the recommended ${best}: add the row with its cost`;
	}
}
_init2$1 = _decoratorStart(_superclass2$1);
_decorateElement(_init2$1, 5, "number", _number_dec$1, Card);
_decorateElement(_init2$1, 5, "problem", _problem_dec$1, Card);
_decorateElement(_init2$1, 5, "about", _about_dec, Card);
_decorateElement(_init2$1, 5, "solutions", _solutions_dec, Card);
_decorateElement(_init2$1, 5, "rows", _rows_dec, Card);
_decoratorMetadata(_init2$1, Card);
// cards/models/deck.ts
var _superclass, _name_dec, _cards_dec, _superclass2, _number_dec, _problem_dec, _letter_dec, _answer_dec, _superclass3, _topics_dec, _solved_dec;
var _init, _init2, _init3;
var Topic = class extends (_superclass = Model, _name_dec = [[void 0, Field(String, { name: "topic" })]], _cards_dec = [[void 0, Field(Array.Of(Card), { name: "cards" })]], _superclass) {
	constructor(..._args) {
		super(..._args);
		_defineProperty(this, "name", _runInitializers(_init, 8, this));
		_runInitializers(_init, 11, this);
		_defineProperty(this, "cards", _runInitializers(_init, 12, this));
		_runInitializers(_init, 15, this);
	}
};
_init = _decoratorStart(_superclass);
_decorateElement(_init, 5, "name", _name_dec, Topic);
_decorateElement(_init, 5, "cards", _cards_dec, Topic);
_decoratorMetadata(_init, Topic);
var _letter = /* @__PURE__ */ new WeakMap();
var _Decision = class Decision extends (_superclass2 = Model, _number_dec = [[void 0, Field(Number, { name: "number" })]], _problem_dec = [[void 0, Field(Nullable.Of(String), { name: "problem" })]], _letter_dec = [[void 0, Field(Nullable.Of(String), { name: "letter" })]], _answer_dec = [[void 0, Field(Nullable.Of(String), { name: "answer" })]], _superclass2) {
	constructor() {
		super();
		_defineProperty(this, "number", _runInitializers(_init2, 8, this));
		_runInitializers(_init2, 11, this);
		_defineProperty(this, "problem", _runInitializers(_init2, 12, this));
		_runInitializers(_init2, 15, this);
		_defineProperty(this, "letter", _runInitializers(_init2, 16, this));
		_runInitializers(_init2, 19, this);
		_defineProperty(this, "answer", _runInitializers(_init2, 20, this));
		_runInitializers(_init2, 23, this);
		this.problem = null;
		this.letter = null;
		this.answer = null;
	}
	*mistakes() {
		const { number, problem, letter, answer } = this;
		if (Wording.count(problem) >= 5 && Wording.count(answer) >= 2 && letter !== null && _classPrivateFieldGet2(_letter, _Decision).test(letter)) return;
		yield `solved ${number}: write the whole question in problem, the picked letter and its whole answer`;
	}
};
_init2 = _decoratorStart(_superclass2);
_decorateElement(_init2, 5, "number", _number_dec, _Decision);
_decorateElement(_init2, 5, "problem", _problem_dec, _Decision);
_decorateElement(_init2, 5, "letter", _letter_dec, _Decision);
_decorateElement(_init2, 5, "answer", _answer_dec, _Decision);
_decoratorMetadata(_init2, _Decision);
_classPrivateFieldInitSpec(_Decision, _letter, /^(Now|Note|[A-Z])$/);
var Decision = _Decision;
var _Deck_brand = /* @__PURE__ */ new WeakSet();
var _Deck = class Deck extends (_superclass3 = Model, _topics_dec = [[void 0, Field(Array.Of(Topic), { name: "groups" })]], _solved_dec = [[void 0, Field(Array.Of(Decision), { name: "solved" })]], _superclass3) {
	constructor() {
		super();
		_classPrivateMethodInitSpec(this, _Deck_brand);
		_defineProperty(this, "topics", _runInitializers(_init3, 8, this));
		_runInitializers(_init3, 11, this);
		_defineProperty(this, "solved", _runInitializers(_init3, 12, this));
		_runInitializers(_init3, 15, this);
		this.solved = [];
	}
	static parse(text) {
		return _Deck.import(JSON.parse(text), "cards");
	}
	get cards() {
		return this.topics.flatMap((topic) => topic.cards);
	}
	get languages() {
		return new Set(this.cards.flatMap((card) => card.rows).filter((row) => row.written).map((row) => row.language).filter((language) => language !== null));
	}
	*mistakes() {
		yield* _assertClassBrand(_Deck_brand, this, _numberMistakes).call(this);
		for (const decision of this.solved) yield* decision.mistakes();
		for (const card of this.cards) yield* card.mistakes();
	}
};
function* _numberMistakes() {
	const numbers = [...this.cards, ...this.solved].map((item) => item.number);
	const twice = new Set(numbers.filter((number, index) => numbers.indexOf(number) !== index));
	if (twice.size > 0) yield `numbers used twice: ${Array.from(twice).join(", ")}`;
}
_init3 = _decoratorStart(_superclass3);
_decorateElement(_init3, 5, "topics", _topics_dec, _Deck);
_decorateElement(_init3, 5, "solved", _solved_dec, _Deck);
_decoratorMetadata(_init3, _Deck);
var Deck = _Deck;
export { Deck };
