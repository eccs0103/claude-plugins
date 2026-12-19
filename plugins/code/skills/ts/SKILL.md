---
name: ts
description: Use when writing, reviewing or planning any TypeScript or JavaScript code, in every project, scripts and hooks included.
---

# TypeScript

> **Extends:** `code:core`. This file holds only what is specific to TypeScript and JavaScript.

## File Structure

A file's imports, in order:
1. Runtime side-effect import (if applicable to this project).
2. Library/external imports.
3. Local imports (`.js` extension always).

```typescript
import { Timespan } from "some-library";
import { type Renderer } from "../services/renderer.js";
```

---

## Imports

- Type-only imports: `import { type X }` (required by `verbatimModuleSyntax`):
  ```typescript
  import { type AudioFeatures } from "../models/audio-features.js";
  ```
- **All local imports use `.js` extension** even though source files are `.ts`.

---

## Common Patterns

### No intermediate collections
Do not build a collection the code does not need. Parameters that are only iterated take `Iterable<T>`, and key-value input takes `Iterable<readonly [K, V]>`. Key-value output is an array of `readonly [K, V]` pairs. A collection is built only when the code looks values up by key, indexes it, counts it or keeps it. On hot paths, pair parallel arrays with an indexed loop and stream transformations through a generator instead of chaining `zip`/`map`/`Array.from` copies.
```typescript
// WRONG — two Maps and a zip iterator for a plain listing
return new Map(Iterator.zip(keys, values));

// RIGHT — one pass, one result array
const result: (readonly [string, unknown])[] = [];
for (let index = 0; index < keys.length; index++) result.push([keys[index], values[index]]);
return result;
```

### Immutable parameters
```typescript
constructor(gap: Readonly<Timespan>) { ... }
async read(path: Readonly<URL>): Promise<string | null> { ... }
```

### Optional config objects
```typescript
async render(..., options: Partial<RendererOptions> = {}): Promise<void> { ... }
```

### Typed constructor reference
```typescript
export type TypeOf<T> = abstract new (...args: any[]) => T;
```

### Semantic exception types
- `TypeError` — contract violations / API misuse
- `ReferenceError` — missing or null data
- `SyntaxError` — malformed input

### Abstract class runtime guard
```typescript
if (new.target === Activity) throw new TypeError("Unable to create an instance of an abstract class");
```

---

## Type Discipline

### A tuple only to deconstruct by position
A tuple is fine when every use takes it apart at once by position: `const [, text] = match;`, `for (const [key, value] of entries)`. A tuple read by index anywhere (`pair[1]`) becomes a named type, because a reader has to decode it at every use.

### `interface` over `type X = …`
A named type is an `interface`, including function shapes (`interface Painter { (host: Host): void; }`) and composition (`interface Bindings extends Base { … }`). A `type` alias only where an interface cannot express it: an intersection whose index signature conflicts with the added member (`type WorkerBindings = Environment & WorkerServices`, where `Environment` is `Record<string, string | undefined>`), mapped types, conditional types.

---

## Null & Control Flow

### Simplify only hard expressions
`x ?? y`, `a?.b` and a single `condition ? a : b` are normal, readable code — use them freely. Simplify an expression **only when it is hard to read**: a nested ternary, a ternary whose branches are themselves compound expressions, or a long chain mixing `?.`, `??` and `?:`. Break those into guard clauses or named locals.

```typescript
// FINE — simple, reads at a glance
const label = active ? "on" : "off";
const name = user?.name ?? "Anonymous";

// WRONG — too much in one expression
const size = compact ? width + gap : layout.grid.cell - (dense ? padding : margin);

// RIGHT — named steps
const spacing = dense ? padding : margin;
let size = layout.grid.cell - spacing;
if (compact) size = width + gap;
```

### Never the non-null assertion `!`
The TypeScript non-null assertion is **strictly banned** in every form: `x!`, `x!.y`, `x!()`, `x![0]`. Use a guard clause, `?.` where absence may flow through, or the project's own null-chaining utilities.

```typescript
// WRONG
const data = JSON.parse(script!.textContent!);

// RIGHT
if (script === null || script.textContent === null) throw new ReferenceError("Metadata script is missing");
const data = JSON.parse(script.textContent);
```

### No `as` casts
Type assertions are banned: `x as Y`, `x as unknown as Y`. A type comes from **generic parameters** and **narrowing** the compiler can verify: `instanceof`, `typeof`, `in`, `Array.isArray`, equality checks, and user-defined type predicates (`value is T`). Otherwise restructure (overloads, a predicate, a different signature). `as const` is allowed.

```typescript
// WRONG — the cast overrides the compiler
#rows(rows: Row | Iterable<Row>): Row[] {
    if (rows instanceof Row) return [rows];
    return Array.from(rows as Iterable<Row>);
}

// RIGHT — overloads are the public signatures; instanceof narrows inside the implementation
add(row: Row): void;
add(rows: Iterable<Row>): void;
add(rows: Row | Iterable<Row>): void {
    if (rows instanceof Row) return this.#insert([rows]);
    this.#insert(rows);
}

// RIGHT — typeof narrows a string out of the implementation's union
async delete(key: string): Promise<void>;
async delete(keys: Iterable<string>): Promise<void>;
async delete(keys: string | Iterable<string>): Promise<void> {
    if (typeof keys === "string") return await this.#remove([keys]);
    await this.#remove(keys);
}
```

### Resolve nullability at the boundary
Validate at the entry point, then work with non-null values. A nullable parameter belongs only at a genuine critical boundary.

```typescript
// WRONG — null propagated as a parameter, checked deep inside
render(canvas: HTMLCanvasElement | null): void {
    const context = canvas?.getContext("2d");
    if (context === null) return;
    // ...
}

// RIGHT — caller guards; function receives a resolved value
render(canvas: HTMLCanvasElement): void {
    const context = canvas.getContext("2d");
    if (context === null) throw new ReferenceError("Canvas context unavailable");
    // ...
}
```

### `null` over `undefined`
Absence is `null`, typed `T | null` with a field initializer, never an optional field:

```typescript
// PREFER — explicit null
draft: string | null = null;

// AVOID — optional field, yields undefined, not null
draft?: string;

---

## Async

- All I/O is `async/await`. **No `.then()` chains or callbacks.**
- Streaming data uses `async *` generators; consumed with `for await`.
- Concurrent tasks catch errors individually.

---

## Cloudflare Workers

- A Cloudflare Worker has no `location`, so a relative `fetch("/data/x.json")` throws `TypeError: Invalid URL` (a browser service worker resolves it against `self.location`; a Worker cannot). Its base is the request: `new URL(path, request.url)`. A run with no request (a cron `scheduled` handler) fetches the public URL of the site that serves the file. Fetching a Worker on a Custom Domain from another Worker on the same zone works without a service binding.
- **A `.wasm` file is the one non-JS import in a Worker.** Workers refuse to compile WebAssembly from bytes (`WebAssembly.compile(): Wasm code generation disallowed by embedder`), so a module import is the only way to load it.

---

## Build Verification

Run unconditionally after every change:
```
npm test
```
`test` builds, then runs every test; both exit `0`. No `test` script: `npm run build`. A compose file or launch config comes first when the project has one (`code:core` → *Build Verification*).
