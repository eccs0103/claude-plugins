---
name: core
description: Use when writing, reviewing or planning code in any language, before the first edit; the language skills extend it.
---

# Code core

The rules every language shares. A language skill extends this one and holds only its own syntax and forms.

## Design

**No anemic models — Tell, Don't Ask.**
Every class owns the behaviour over its own data. A type that is only fields + getters (a DTO) is a smell. Logic that operates primarily on a type's data belongs *on that type* as methods that manipulate it — not in external feature-envy code that reaches in from outside.

**SOLID.**
Single-responsibility first: small, single-purpose types. Open/closed: extend by composition, not by modifying existing code. Liskov, Interface segregation, Dependency inversion — apply consistently.

**Guard clauses over nested conditionals.**
Fail early, return early. The happy path runs at the bottom of the function, not inside nested `if` blocks.

**Split into very simple, reusable functions.**
Prefer many small, composed units over one large procedure. A function should do one thing and be reusable beyond the immediate context.

**Standard-over-custom. Framework-first.**
Exhaust the platform, runtime, and already-referenced libraries before writing a custom implementation. Only write custom logic when no existing mechanism covers the case — and confirm the gap first.

**No magic strings, no hacks.**
Prefer type-safe, positional, compiler-checked constructs over string keys, stringly-typed identifiers and sentinel values — even framework-sanctioned ones. AutoMapper `.ForCtorParam("begin", …)` breaks silently when the parameter is renamed; `ConvertUsing(src => new DefinitePeriod(...))` through the real constructor does not. When a "standard" approach still relies on a magic string, find the stronger-typed alternative before proposing it.

## Expressions and types

- **Simplify only hard expressions.** Null-coalescing, optional chaining and a single conditional expression are normal, readable code. Simplify an expression only when it is hard to read: a nested conditional, a conditional whose branches are themselves compound expressions, or a long chain mixing them. Break those into guard clauses or named locals.
- **Types come from narrowing, never casts.** A type comes from generic parameters and from narrowing the compiler can verify (type tests, pattern matching, type predicates). Otherwise restructure: overloads, a predicate, a different signature.
- **A tuple only to deconstruct by position.** A tuple is fine when every use takes it apart at once by position. A tuple read by index anywhere becomes a named type, because a reader has to decode it at every use.
- **No intermediate collections.** Do not build a collection the code does not need. Parameters that are only iterated take the language's iterable type; a collection is built only when the code looks values up by key, indexes it, counts it or keeps it. On hot paths, stream transformations instead of chaining copies.
- **The formatter is ground truth.** The project's formatter and its configuration (`.editorconfig`, `gofmt`, Prettier) decide layout; never fight them by hand.

## Absence

**Absence is never fabricated in running code.**
When executing logic fails or a value is missing, do not substitute the type's default (`""`, `0`, `false`, empty id, `null!`, language `default`) to hide it — **(1) throw** (a failure is an exception), **(2) produce a genuinely-correct domain value** (empty page `(0, [])`, a standard default port, an empty collection you will fill), **(3) return `null`** as a last resort so the caller must handle it. This governs *behavior*: data-holding types populated by a framework builder (ORM materialization, deserialization, value-type defaults) may keep the initializers the builder requires — the builder assigns the real value, so those are not fabrications. Language-specific forms (`!`, `?? string.Empty`, `= default!`, `return default;`) are covered in the language skill.

**This includes designed "off"/"not applicable" states, not just failures.** An empty string is not the same value as "this doesn't apply right now" — a toggled-off feature, a not-yet-available line, an unset optional field. When a piece of state can legitimately be absent as part of normal, intended control flow (not an error), model that with `T | null` end-to-end — the type itself, not a sentinel value of type `T` — so every consumer is forced to handle the absent case rather than silently rendering an empty/zero/false value as if it were real data.

## Editing

- Do not add type annotations to code you did not modify.
- Prefer editing an existing file over creating a new one.
- Preserve all existing folding markers (`#region`/`#endregion`) and file structure.
- Never add debug output (`console.log`, `fmt.Println`, `Console.WriteLine`) to production code paths.

## Build Verification

After any change, the project **must pass its success check** before declaring the task done. The success check is: **build, then run every test** (unit, e2e, any layer; a project with no tests passes on a clean build alone). A non-zero exit from any step is a blocker — diagnose and fix before reporting done.

**A found bug gets a test.** When the project has tests of any kind, every bug found there gets a test in that suite that fails without the fix and passes with it. A project with no tests gets none, and the report says so.

**Build-entrypoint resolution (most-global first):**
1. `docker-compose` / compose file — if one is present, use it.
2. Project-local launch config (`launch.json`, etc.).
3. The npm or dotnet script defined in the project config.

The exact success command lives in the language skill.
