---
name: web
description: Use when working on browser pages and their DOM, CSS, dialogs, rendering or service workers — HTML, CSS, page scripts, React components — in TypeScript sites built with Vite or similar.
---

# Web platform

> **Extends:** `code:ts`. This file holds only what is specific to pages in the browser.

## Dev server and service workers

- **`vite dev` serves real files at their real paths only — it has no built-in way to serve one file at a different URL.** A build that maps a `.ts` entry to a root-level `[name].js` (a service worker) works only at build time: in dev the request 404s until a dev-server plugin serves the file at its build-time URL (`configureServer` middleware plus `server.transformRequest()`).
- **A service worker's default scope is capped at the directory it is served from**, and cannot be widened without a `Service-Worker-Allowed` response header. Registering it at its source path gives a narrower scope that cannot cover the rest of the site and breaks `getRegistration()` lookups from the page.

## Rendering

- **Toggle, never remount.** Mode- or filter-dependent UI (edit mode, search matches, empty states) renders every element once and toggles visibility: first choice CSS driven by the state input (`header:has(input#editing:checked) ~ footer button#edit`), else the `hidden` attribute. Never early-return a different JSX tree or swap elements with `cond && <X/>`; remounting causes layout shift and churn. Sibling variants share one structure so their heights match.
- **Virtualized lists may remount.** Toggling yields only for a list too large to keep built, and only when measured drags are not slower than the alternative; the model keeps every edit, so unbuilding a row loses nothing.
- **Dynamic geometry goes through a CSS variable.** When a size must follow runtime measurements, the rule lives in the stylesheet (`block-size: var(--before, 0)`) and TS sets only the custom property (`style.setProperty("--before", …)`), never a whole inline style; a token TS has to read as pixels is registered with `@property` so `getComputedStyle` resolves it. In React, set it in `useInsertionEffect` when children may take focus on mount, so they mount at their final place. Size spacers as siblings, never through padding on an ancestor of the content: an ancestor's padding change switches off the browser's scroll anchoring.
- **Cooperative rendering.** Use `requestAnimationFrame` for deferred rendering loops — never block the main thread:

  ```typescript
  if (hasMore) return requestAnimationFrame(this.#render.bind(this, context));
  ```

## Dialogs and messages

- **Every `<dialog>` closes on a click outside it**, through the native `closedby="any"` (Chrome/Edge 134, Firefox 141, Safari 27.3), never a hand-made backdrop `onClick` handler (`event.target === event.currentTarget` also fires on the dialog's own padding). A confirm dialog then gets the outside click as Cancel, the same as Escape. A dialog that must stay open has a reason written next to it.
- **Every message to the user lives in the page.** Normal states (empty or invalid input, a finished task, a refused request, network trouble, "are you sure?") show in an in-page panel or the page's own `<dialog>` (a confirm is a `<form method="dialog">` with Cancel and the action; reset `returnValue` before `showModal()`, Escape keeps the old one). Browser pop-ups (`window.alert`, `confirm`, `prompt`) are for unexpected exceptions only: a controller's `catch` for an unhandled error, a failed storage save. Anything a user can cause is a normal state and shows in the page: a wrong uploaded file, a bad link, a refused share.
- **Feature detection uses the standard API only** (e.g. `navigator.canShare`). When a browser lies to it (Edge claims it can share `.json`, then throws `NotAllowedError`), that is a browser bug: disable the UI on the standard check with a pinned hint, and on a runtime refusal show the same workaround text in the page ("download and send it yourself"). No format fallbacks (sharing `.json` as `.txt`), no persisted capability flags, no disabling after the first failure, no UA sniffing.

## CSS

- **Composition, no inline styles.** Apply CSS classes through composition — utility-style. Start from what the project's stylesheets already offer; page CSS adds only placement.
- **Interactive colour says the risk**, in every theme: a neutral highlight for almost every control; a warning colour for a risky action that can be undone or redone (reset settings); an alert colour for an action whose loss cannot be restored (delete a document, remove a file the user may no longer have). Text that only reports (an error message, a warning line) keeps the colour of its meaning.
- **Every HTML class is styled.** Each class in HTML (page markup and `<template>`, `className` in `.tsx`) is selected by a CSS rule; utility classes count. A JS hook on a unique element is an `id`; a hook inside a repeated `<template>` is a distinct semantic tag found by tag (`li.row` > `header` / `p` / `footer`). Never an empty rule. State classes added from TS (`held`, `chosen`) have a rule too.
- **Both orientations.** Every UI change (HTML, CSS, a view builder, any text a controller writes into the page) is checked in portrait (~390×844 and a 480-wide panel) and landscape desktop before it is called done, on every panel, not only the one touched. Long or variable text wraps or breaks into lines; it never widens a column so far that its neighbour is squeezed.
- **Size tokens, never literals.** No hardcoded `em`/`px` sizes or pixel breakpoints: use the project's size, gap and time tokens and derive with `calc()`. Responsiveness comes from intrinsic layout (grid/flex wrapping), not breakpoints. Add a new token only when critical.
- **Themes change only tokens and theme-owned rules.** When a component looks wrong under a theme, fix it through the theme's tokens, never by redesigning the component.

## DOM and scripts

- **Never `forEach` to mutate a `#private` field** (`orders.forEach(order => this.#totals.set(order.id, order.total))`): the production minifier (esbuild/rolldown in Vite builds) eliminated such calls as dead code, silently breaking the mutation. Write a `for` loop.
- **No `innerHTML`**, not even `= ""` to clear: use `replaceChildren()` and DOM building. The only exception is genuine HTML from an external source. Fix any `innerHTML = ""` you touch nearby.
- **No inline `<script>` in HTML**, not even a tiny anti-flash one. Logic that must run before the page controller is a normal TS module loaded from `<head>` with `<script type="module" src="…">`. Before writing new TS, copy the shape of the nearest existing sibling in the same layer instead of inventing a leaner one.
