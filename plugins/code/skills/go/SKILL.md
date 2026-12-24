---
name: go
description: Use when writing, reviewing or planning any Go code — services, libraries, consoles.
---

# Go

> **Extends:** `code:core`. This file holds only what is specific to Go.

`gofmt` is the machine-enforced ground truth for layout. Where this document adds detail or stricter rules, this document wins.

---

## Where Go differs from `code:core`

- **Guard clauses with braces.** Braces are mandatory and `gofmt` expands the block. Guard clauses stay: fail early, return early, happy path at the bottom, never `else` after a `return`.
- **Exceptions do not exist.** "Throw" in the absence rule means *return an error*. `panic` is reserved for programmer errors and startup wiring that cannot continue.

---

## Names

- Exported names are PascalCase.
- Package names are one lowercase word (`errors`, `entities`). A folder name that collides with the standard library keeps its name; alias the *standard* import (`standard "errors"`), never the project package.
- Files are `snake_case.go`, one main type per file, named after the type. Small groups of related message records (commands, queries) may share a file.

---

## Errors are values — and never fabricated

Every fallible function returns `(value, error)` or `error`. Callers handle it at once with a guard clause.

```go
template, err := store.SelectTemplate(ctx, id)
if err != nil {
	return nil, err
}
```

- Domain errors are typed (`NotFoundError`, `BadRequestError`, `ConflictError`, ...) and carry a status, a code and a public message. Guards return them; nothing returns a bare `errors.New` across a layer boundary.
- Wrap with `fmt.Errorf("...: %w", err)` only when adding context that helps; inspect with `errors.As` / `errors.Is`.
- Never discard an error with `_`. Never log-and-return the same error twice.

### Absence

- A value that can legitimately be missing is a **pointer or a two-value return**, end-to-end: `*time.Time`, `*string`, `*decimal.Decimal`. Never a sentinel (`""`, `0`, `time.Time{}`, `uuid.Nil`) standing in for "not applicable".
- Never `return zero, nil` to hide a failure; resolve it in the `code:core` → *Absence* order (an error is Go's "throw"). The builder exemption covers GORM materialisation, JSON decoding and protobuf zero values.

---

## Types — no anemic models

- A struct that is only fields plus getters is a smell. Behaviour over a type's data is a method on that type.
- Entities keep fields **unexported** and expose accessor methods plus behaviour methods that check invariants and return `(result, error)`. Construction goes through `NewXxx(...)` (enforces invariants for a new value) and `RestoreXxx(...)` (rehydrates persisted state without re-running creation rules).
- Persistence and wire shapes (GORM records, JSON schemes, protobuf messages) are separate types that map to and from entities. They are the only "bag of fields" structs allowed.
- Interfaces are small, defined where they are consumed, and named for the role (`OrdersStore`, `TemplatesManager`). No interface with a single implementation unless it is a layer seam (domain abstraction implemented in infrastructure) or a test seam.
- Polymorphism (`Template` kinds, `Period` kinds) is an interface plus concrete structs and a type switch at the single boundary that needs it — never reflection.
- Compose, do not inherit: embed a small base struct for shared fields, never to fake a class hierarchy.

---

## Design habits

- Standard library first (`net/http`, `log/slog`, `context`, `encoding/json`, `errors`, `sync`, `time`, `crypto/hmac`). Add a dependency only when the standard library has no equivalent, and confirm the gap.
- Dependencies are injected through constructors (`NewOrdersManager(store, provider, ...)`). No `init()` side effects, no service locators. A `const` block that defines a type's members (`iota` enums) is a declaration and stays.
- `context.Context` is the first parameter of anything that does I/O or can block, and is passed on — never stored in a struct.
- Goroutines have an owner that waits for them; every channel has a clear closer.

---

## Repository layout

The official Go module layout for a server (go.dev/doc/modules/layout):

```
<repo>/
├── cmd/<binary>/main.go                     ← entry point only
├── internal/
│   └── <layer>/<package>/                   ← all service code
├── docs/
├── Dockerfile                               ← builds ./cmd/<binary>
├── go.mod  go.sum
└── README.md
```

- Package folders are one lowercase word, never a dash or a capital.
- `cmd/<binary>/main.go` only loads configuration and runs the composition root that lives under `internal/`.
- The Go version a build uses is the `toolchain` line of `go.mod`; standard-library fixes arrive by raising it.

---

## Editing

- Prefer editing an existing file to creating one; do not add, rename or move folders that a layered layout has fixed.
- Never leave `fmt.Println` / `log.Println` debugging in production paths.

---

## Tests

- Standard `testing`, plus the project's assertion library when it has one (`testify/require`).
- Scenario bodies live in one shared place and are called by each tier's thin test file — never duplicate a test body into a tier.
- Test names read as `Subject_Condition_Expectation` inside `Test...` functions, or as subtests with the same phrasing.

---

## Build verification

```shell
go build ./...
go vet ./...
go test ./...
```

Must produce zero errors and zero failures. Entrypoint order: `code:core` → *Build Verification*.
