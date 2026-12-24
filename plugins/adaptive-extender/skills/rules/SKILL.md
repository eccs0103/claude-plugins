---
name: rules
description: Use when writing, reviewing or planning code in any project that uses adaptive-extender (AE) — runtime imports, Models and @Field adapters, Controllers, augmented globals, persisted cells and stores, parsed JSON, environment variables, URIs, schema evolution.
---

# Adaptive Extender

> **Extends:** `code:ts`. This file holds only what is specific to the adaptive-extender library.

## Runtime Context Declaration (always first)

At the top of every `.ts` file, the **very first import** is the runtime side-effect that installs augmentations. Pick the most specific entry point for the file's environment — never import both `core` and `web` in the same file:

| Runtime       | Import                              |
| ------------- | ----------------------------------- |
| Universal     | `import "adaptive-extender/core"`   |
| Browser / DOM | `import "adaptive-extender/web"`    |
| Node.js       | `import "adaptive-extender/node"`   |
| Web Worker    | `import "adaptive-extender/worker"` |

```typescript
import "adaptive-extender/web";        // ← FIRST import, always

import { Timespan } from "adaptive-extender/web";
import { type Renderer } from "../services/renderer.js";
```

### The TS environment must match the AE import exactly
- **The entries nest:** core ⊂ worker ⊂ web. `worker` = core + promise / engine / database / stopwatch; `web` = worker + DOM helpers. `node` is core + Node.
- **Pick the entry by what the file uses:** the narrowest one whose environment covers every host API the file names, types included, and that exists in every runtime that loads it.
  - `core` = pure ECMAScript: no `URL`, `fetch`, `performance`, `console`, `crypto`, `Blob`, `Path2D`, `DOMMatrix`, `OffscreenCanvas`.
  - `worker` = the web platform shared by workers and the main thread. Use it for a file loaded by both, because everything a worker has, the window has too.
  - `web` = DOM / main thread only.
  - A platform with no AE entry (Cloudflare Workers) imports `core`, and its tsconfig adds that platform's types (`@cloudflare/workers-types`).
- **Enforce it with one tsconfig program per environment**, each with exactly that lib and an explicit file list:
  - `tsconfig.core.json`: `lib: ["ES2025", "ESNext.Array", "ESNext.Collection"]`, `types: []`;
  - `tsconfig.worker.json`: `WebWorker` + ES;
  - `tsconfig.web.json`: `DOM` + `DOM.Iterable` + ES;
  - `tsconfig.node.json`: `types: ["node"]`;
  - `tsconfig.cloudflare.json`: workers-types.
  - `tsconfig.json` references them all, and `typecheck` runs them all. No program may glob a whole page folder with a broader lib: that hides mismatches (a core model using `new URL` compiles fine under a DOM program).
- **A new file goes into the list of its environment.**
- **Keep host APIs out of shared code:** a model holds addresses as core `URI`, never `URL`; the runtime's service hands them to platform APIs (`uri.href`, `uri.toPath()`).

---

## Discover the Current API — Every Time

**Never rely on this skill (or memory) for exact symbol names or method signatures.** The library evolves; the installed copy is always authoritative.

| Step | What to read                                                             | Why                                                                   |
| ---- | ------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| 1    | `node_modules/adaptive-extender/package.json` — `version` + `exports`    | Confirms which entry points exist and what each maps to               |
| 2    | `node_modules/adaptive-extender/dist/<env>/index.d.ts`                   | **Authoritative typed surface** — exact names, signatures, decorators |
| 3    | `node_modules/adaptive-extender/README.md`                               | Usage examples; shows idiomatic call pattern for each class           |
| 4    | `node_modules/adaptive-extender/CHANGELOG.md`                            | What was renamed or removed; check when a form fails to type-check    |

---

## Stable Principles (version-independent)

### Nullability — `T | null`
The `T | null` rule itself is in `code:ts` → *`null` over `undefined`*.

`Nullable` itself is **not a type** — it is a static class (`Nullable.Of(type)`, `Nullable.map(value, callback)`) that adapts portable types to accept `null` during serialization. Do not use `Nullable<T>` as a type annotation; grep `dist/<env>/index.d.ts` for the exact `Nullable` signature when wiring a portable adapter.

### Chaining through absence — `Nullable.map` / `Optional.map`
When a value may be absent and the absence should simply flow through, chain with the library instead of hand-written checks or the banned `!` assertion:
- `Nullable.map(value, callback)` — returns `null` unchanged, otherwise the callback's result on the non-null value.
- `Optional.map(value, callback)` — the same for `undefined`.

```typescript
// Absence flows through: null in, null out
const title = Nullable.map(document.querySelector("title"), element => element.textContent);
```

Use them alongside `??` and `?.`; a guard clause is still right when absence must stop the function. Grep `dist/core/index.d.ts` for the current signatures.

### Catch blocks — `Error.from`
```typescript
} catch (reason) {
    console.error(`Failed cause:\n${Error.from(reason)}`);
}
```

### Prefer library utilities over hand-rolled logic
`adaptive-extender` augments `Number`, `String`, `Array`, `Math`, `Set`, `Map`, `Date`, `Promise`, and `Error` with utilities (clamp, lerp, mod, snap, casing conversions, range iterators, weighted random, and more). Before writing equivalent logic by hand, grep `dist/core/index.d.ts` for a matching prototype extension or static method.

### Per-frame and engine code — `Math.max` / `Math.min`, not `clamp`
In code that runs every frame (engines, render loops) use `Math.max` / `Math.min` (destructured: `const { trunc, max } = Math;`) or plain comparisons; V8 inlines them. `Number.prototype.clamp` is a prototype method (`+this` plus two comparisons) and needs both bounds. When proposing engine code, state its per-frame cost against the code it replaces.

### Truncate fractions — `Math.trunc`, not `Math.floor`
`Math.floor(-1.5)` → `-2`; `Math.trunc(-1.5)` → `-1`. Use `Math.trunc` to drop the fraction.

---

## Model Layer — Three-Part Structure

Every model file follows a strict three-part structure per type:

### 1. Discriminator Interface
A flat registry mapping string literals to class types — used for polymorphic deserialization:
```typescript
export interface GitHubPushActivityDiscriminator {
    "GitHubPushActivity": GitHubPushActivity;
}
```
Composite discriminators merge narrower ones with `extends`.

### 2. Scheme Interface
Every `Model` subclass **exports** its `…Scheme` interface (and its discriminator when it is polymorphic): it is the model's wire shape.

Mirrors the raw JSON shape. Keys are snake_case matching the JSON source:
```typescript
export interface GitHubPushActivityScheme extends GitHubActivityScheme {
    $type: keyof GitHubPushActivityDiscriminator;
    sha: string;
}
```

### 3. Model Class
Extends `Model` from `adaptive-extender/core`. Uses `@Field` for each mapped property:
```typescript
export class GitHubPushActivity extends GitHubActivity {
    @Field(String, { name: "sha" })
    sha: string;

    constructor();
    constructor(platform: string, timestamp: Date, sha: string);
    constructor(platform?: string, timestamp?: Date, sha?: string) {
        if (platform === undefined || timestamp === undefined || sha === undefined) {
            super();
            return;
        }
        super(platform, timestamp);
        this.sha = sha;
    }
}
```

### A new model is `new X()`: its initial state lives in the no-arg constructor
`Model.import` builds every loaded instance with `Reflect.construct(X, [])` and keeps the value the constructor set for each key the stored data lacks (`ConcreteSchema.import`, `dist/core/portable.js`). So the no-arg constructor is the library's one definition of "a fresh X". Every model has one shape: fields declared without initializers, values set in the constructor; a class with nothing to set has no constructor. An initializer exists only for backward compatibility: the fallback value of a field that older stored data lacks. Two model kinds follow:

| Kind        | What it is                                                                                         | Shape                                                                                                                                         |
| ----------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| State model | has an initial state: settings, visit or changelog state, catalog, playlist, anything a cell or store starts from | the no-arg constructor sets every `@Field` to its default; a fresh one is `new X()`, always with parentheses; a full overload only if code builds it from real values |
| Data model  | identity data with no sensible default: `Track`, `ChangelogEntry`, activities, analytics events     | the dual constructor below; its no-arg call sets nothing                                                                                      |

- **Never a second default.** No input-less static factory (`static get default()`, `newDefault()`), and no default values passed in by the caller (`new Appearance(Theme.material)`). `Model.import` never calls either, so the default exists twice. A field added without a constructor default then makes every old stored value throw, and a service that resets on that error wipes the user's data.
- **Named factories from real input stay:** `Summary.of(entry)`, `LayerSettings.fromLayer(layer)`, `Track.pending(name)`.
- **A state model that extends a data model** sets the inherited defaults in its no-arg `super(…)` call (`constructor() { super("Background", 1, Blend.normal); }`).
- **A default that depends on runtime data** (a feed's platform list, a registry) starts empty in the constructor and is filled by the reconcile step after load (see the reconcile rule below).
- Why: one source of truth shared with `Model.import`; one shape for every model; a new field is backward-compatible (see "Schema evolution" below); `new X()` is never a half-built object; every value is named next to its field instead of standing in a positional argument list (`new Settings(Scheme.system, true, false, true, false, true, false)`).

### Dual Constructor Pattern (data models)
A value that only becomes known later (after an async catalog load) is built later through the dual constructor with the real values, never held as a nullable placeholder (`model: string | null = null` that means "the first one" lies about absence). `T | null` stays for designed absence (AI off).

A data model has exactly two overloads:
1. **No-arg** — for the serialization framework (`Model.import`).
2. **Full** — for programmatic instantiation.

The guard is a single `=== undefined` check on every required parameter simultaneously.

---

## Controller (async lifecycle)

`Controller` is the abstract base class for async tasks. Implements `run()`, `catch()`, and `finally()` lifecycle hooks. `static launch(...args)` creates an instance and runs it. The exact signatures must be read from the current `.d.ts`.

---

## Environment variables are a Model
Every environment variable is read through a `Model` resolved by `EnvironmentProvider.resolve(environment, Model)`, in every runtime: a Cloudflare Worker's `environment`, Node's `process.env`.
- One `@Field(Type, { name: "VAR_NAME" })` per variable, a light camelCase property (`secret`, `hostnames`, `token`). The model lives in `models/` and imports `core`.
- `resolve` JSON-parses each value first, so a list is written as a JSON array (`"VAR": ["a", "b"]` in `wrangler.jsonc` vars, `VAR=["a","b"]` in `.dev.vars`) and read as `Array.Of(String)`; never a comma string split by hand. An all-digit string arrives as a number.
- A missing variable throws on resolve. An empty one (GitHub Actions turns a missing secret into `""`) passes, so a model whose variables must be non-empty owns a check (`get complete(): boolean`) that its consumer guards on.
- Bindings that are objects (D1, KV, `Fetcher`) stay on the typed `Environment & Services` interface, not in the model.
- `wrangler dev` reads `.dev.vars` over `--var`; `--env-file <path>` replaces it, which lets a check run without touching the user's secrets file.

## A Node entry that needs decorators is bundled
A Node script that imports models (decorators) can't run as `node file.ts` (Node 26: `SyntaxError` at `@Field`). Build it with Vite, with `"adaptive-extender"` in the externals so the library loads once, and run the output. Loading the library beside a second, bundled copy throws `Cannot redefine property: isSettled`; editing a `tsconfig*.json` under a running Vite server with the Cloudflare runner does the same (every page answers 500: restart the server). Never wrangler for a Node entry: an entry without `export default` becomes an iife (no top-level `await`), and `adaptive-extender/node`'s `node:url` import is rejected.

## Parsed JSON goes through a Model, never a cast
Every object from outside (fetch/API JSON, parsed files) is imported through a portable structure: a `Model` subclass with `@Field` decorators, via `Model.import(json, "name")` or `Array.Of(Model).import(json, "name")`. Never `const x: SomeInterface[] = await response.json();`. A cast validates nothing; malformed data must throw at the boundary instead of leaking into logic. Behaviour over that data lives on the Model (Tell, Don't Ask). Check for such casts during reviews.

## An absolute address is a `URI`
Since adaptive-extender 1.3.0, every absolute address is a core `URI` (RFC 3986/3987), in models and in code, in every environment: it is universal and part of core; `URL` is not.

- **Models:** `@Field(URI, { name: "url" }) url: URI;`, `Nullable.Of(URI)`, `Optional.Of(URI)`. The `…Scheme` interface keeps `string`: it describes the stored JSON, and `URI.export` writes the same string. A relative path stays `String` (a `URI` is always absolute), and so does a string that is not always an address (`ErrorEvent.filename`, a Steam icon hash).
- **Code:** build it with `new URI(text)` or `new URI(reference, base)`. Platform strings (`request.url`, `location.href`, `anchor.href`, `document.referrer`) always parse, because parsing percent-encodes what a component cannot hold. Hand it to a platform API as `uri.href` (`fetch`, `new Request`, `new Worker`, `location.assign`, `Response.redirect`, the Cache API), to Node file APIs as `uri.toPath()`, and read a query through `new URI(location.href).searchParams`.
- **A string key stays a string:** when an address is a storage key, keep the stored form (a linked id stored as `address.toURL().href` keeps that WHATWG form; KV key names stay strings and become a `URI` where they are used).
- **Write the trailing `/` of a bare origin** where output must not change: `new URL("https://example.com")` normalizes to `https://example.com/`, `URI` keeps what is written.
- **Crossing postMessage or IndexedDB:** only through `Model.export` (a string). A raw `URI` has only `#private` fields, so structured clone silently turns it into `{}` (no `DataCloneError` like `URL`). Never `Any.ByReference(URI)`.

`URL` stays only where it does the job better:

| Kept                                                        | Why                                                                                              |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `new URL(literal, import.meta.url)` in client code Vite builds | Vite rewrites only this exact form to emit and hash the asset or worker |
| `URL.createObjectURL` / `URL.revokeObjectURL`                | platform statics with no `URI` counterpart                                                       |
| `body: new URLSearchParams(...)` in `fetch`                  | `BodyInit` sets `Content-Type: application/x-www-form-urlencoded` itself                        |

## Adapter naming — `As…` converts, `By…` hands over
`X.As<Form>` hands over a converted value: `Date.AsTimestamp` gives a number, `Map.AsRecord` a plain object. `Any.By<How>` hands over the same instance: `Any.ByReference(Blob)` passes the value through `import` and `export` untouched and checks it only with `instanceof`. It is for fields whose target carries the instance natively (postMessage, IndexedDB): `Blob`, `File`, `OffscreenCanvas`, `SharedArrayBuffer`. Never write a per-type pass-through class like `BlobPortable`.

## Derived state is never a `@Field`
`@Field` is for identity data only. If a value can be recomputed from the model's other fields, it is a transient `#private` field rebuilt on demand, not serialized. Persisting it bloats the archive and creates a second source of truth that drifts. Accept the behaviour trade (e.g. a reload starts a fresh shuffle pass).

## Schema evolution — an initializer is enough
**Migrations go forward only** (old → new, the `Legacy*` classes). A deploy replaces the site for every device, so no older build ever reads newer data: never list "one-way" as a risk and never build a reverse migration unless asked. Spend the effort proving the forward path for every storage shape any shipped version wrote.

`ConcreteSchema.import` (`dist/core/portable.js`) builds a default instance via `Reflect.construct(Ctor, [])`, then skips importing a `@Field` whenever the stored source lacks that key **and** the default instance already has a defined value. So a new `@Field(Type, { name: "x" }) x: Y = defaultValue;` is backward-compatible with old stored data — no `Optional.Of`, no migration code. Use `Optional.Of`/`Nullable.Of` only for a field with no sensible default. The skip covers *absent* keys only: a stored value overwrites the default wholesale, stale or not (see the reconcile rule below).

## `Nullable.Of` vs `Optional.Of` — pick by meaning
Both are first-class `@Field` adapters:
- `Optional.Of(type)` → `T | undefined`: "may never have been set/serialized" — schema evolution, a setting that predates a feature.
- `Nullable.Of(type)` → `T | null`: domain-meaningful absence — a lyric line that doesn't exist at this moment, lyrics turned off.

In the dual-constructor pattern, `undefined` stays reserved as the "called with zero args" sentinel for the import path; it never leaks into a `Nullable.Of` field, whose values are only `T` or `null`.

## Reconcile registry-keyed persisted maps after load
A persisted `Map`/`Record` keyed by names from a runtime registry (visualizations, plugins…) goes stale when the registry changes between saves: a new name has no key (`get` → `undefined` → crash), a removed name leaves a stale key. Give the owning model a `reconcile()` that prunes stale keys, backfills defaults for missing ones, and resets any selection that names an unregistered entry; call it right after load, before anything reads the map. The values may well deserve persisting — the defect is skipping reconciliation.

## Model vs service — decided by reachability
Logic whose inputs are only the model's own fields belongs on the model, no exception. Logic that needs a collaborator the model can't hold (DOM element, IndexedDB, network, clock) belongs in a service that holds a **reference** to the model and mutates it in place — never copies of its fields (a "shadow model"). A model may *receive* a collaborator as a call parameter without storing it (e.g. consuming `Random.global.shuffle`). A model that grows too large is split along data seams into smaller composed models — never by moving logic out into a service. Two legitimate shapes for two classes about one thing:
1. Rich model + thin service holding a reference (a playlist model owns ordering, selection and modes; its player service owns the audio element, the store, blob URLs and debounced persistence, reaching the model through a getter).
2. Snapshot model + engine with a genuinely different runtime representation (Memento), bridged by `getWeights()`/`loadWeights()` — e.g. archived weights (`number[]`) vs a live agent (`Float32Array` + optimizer moments). Legitimate only because the shapes truly differ, never because the logic is complex.
