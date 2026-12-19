---
name: uniform-basis
description: Use in every task — code, languages, APIs, files, folders, sites, documents, texts, ideas — before designing, adding, naming, splitting or arranging anything that has siblings.
---

# Uniform basis

Every solution is a **basis**: the fewest primitives that together reach every case of the problem, each doing a job no other can do, with every family of similar things shaped alike.

## 1. Uniform

Similar things are one family, and a family has one shape: same structure, naming, syntax, place, order and approach. No member stands apart.

- A change to one member is a change to the family: all members, or none.
- A new member copies the family's shape; a new shape is a new family and needs its own reason.
- The only exception: a measured cost (speed, a language limit). It stays local, keeps the outside shape, and is marked; it is never copied.

## 2. Basis

The word is from math (a vector basis); in programming terms it is the smallest set of building blocks.

- **Covers**: every case of the space is a composition of the primitives. No case needs a special path.
- **Independent**: no primitive can be built from the others. Each does one job; two things doing the same job is one too many.
- **Minimal**: covering + independent means fewest. Removing any primitive leaves some case unreachable; if nothing breaks, it was redundant and goes.

Example: `reduce` alone can build `map`, `filter`, `some`, `find`. In a basis, `reduce` is the primitive; the others are compositions, never peer features.

It applies to every layer: language features, API members, classes, CSS tokens, files and folders, document sections, steps, and these rules themselves.

## 3. Proof

Every design answer carries its proof. Sized to the change:

**Small change** — one line: `Basis: adds X for case Y; no other primitive reaches Y; overlaps none. Family Z: n/n uniform.`

**Design** — four parts:

1. **Space**: every case the solution must reach, rare ones included (rows).
2. **Coverage table**: case → primitives that compose it. Every row filled = covers.
3. **Independence table**: primitive → the case that breaks without it, and why the others cannot rebuild it. A primitive with no such case is deleted.
4. **Families**: each family and its shape, `covered / total`.

A gap in 2 or an empty cell in 3 means the design is not done.

## With standard-first

A ready thing is a primitive already in the basis: reuse it before adding one (`standard-first`).

**Severity:** a solution with a redundant primitive, an uncovered case, a member outside its family's shape, or a design without its proof is a failed task.
