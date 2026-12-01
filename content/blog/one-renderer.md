---
title: One renderer
dek: Until November, a .gui file could look slightly different depending on which tool drew it. Now every tool draws with the same Rust renderer, and we deleted the other one.
date: 2026-11-24
updated: 2026-12-01
author: The dotgui team
tags: [tools, decision]
changelog: [one-renderer, render-0-4-2-text, native-renderer]
description: Why .gui now has exactly one renderer. @dotgui/render, written in Rust and compiled to WebAssembly, draws every .gui file in the CLI, the browser embed and agent previews. Edits now redraw in 4 to 7 milliseconds, and the old HTML renderer is gone.
---

A file format is only as good as its agreement about what a file looks like. SVG works because a circle drawn in one browser is the same circle in another. For most of this year, .gui had two answers to that question, and they did not always agree.

## Two renderers, slowly drifting

The first renderer turned .gui into HTML and CSS and let the browser do the drawing. It was quick to build and it got the format off the ground: the playground, the embed and every preview on this site ran on it. But a browser is an interpretation layer. Text wrapped where CSS decided, not where the format said; a shadow or a mask came out however the browser approximated it. To make a `preview.webp` outside a browser, the toolchain had to launch a headless Chromium.

In August we started a second renderer, written in Rust, with its own parser, layout and paint engines. It was built to draw exactly what the format describes: outlines and corner smoothing, blend modes, masks, font axes, list markers, baseline shift. For a while both renderers lived side by side, the HTML one as the reference and the Rust one catching up.

> Two renderers means two definitions of the format. Every difference between them is a bug, and nobody can tell which side is wrong.

## What changed

On November 23 the Rust renderer became the only one. It ships on npm as `@dotgui/render`, compiled to WebAssembly, and everything draws through it:

- **The CLI.** `gui render` and the preview `gui write` saves are drawn by it, with no browser to install. The same file gives the same pixels on every machine.
- **The web.** [@dotgui/embed](/embed) is now a thin player over `<gui-canvas>`, which draws in a worker and lays the file's text, image `alt`s and roles over the canvas, so screen readers, find-in-page and search engines still read the design.
- **Agents.** When an agent looks at what it just wrote, it sees exactly what a person will see.
- **This site.** The [playground](/playground) and every embedded file run on it too.

The HTML renderer was frozen first, then deleted from `@dotgui/kit` once nothing imported it. Its tests moved into the Rust renderer, so nothing it promised was lost.

## By the numbers

Switching renderers is only worth it if nothing gets worse. Before the switch, the Rust renderer had to agree with the HTML one on page height for the test documents: it matched 44 of 47, and each of the three differences had a known cause. It now runs 464 unit tests and 18 pixel-exact golden images on every change.

Speed came next. An editor redraws on every keystroke and every frame of a drag, so we timed each step of an edit on three of the largest example files:

| Step | Time per edit |
|---|---|
| Reading the whole file | under 1 ms |
| Working out what changed and repainting it | 1 to 2 ms |
| Layout | 17 to 155 ms |

Almost all of the layout time, about 95%, was measuring the width of every piece of text again, even text that had not changed. Render 0.4.2 remembers each width it has measured, so an edit only measures what is new. Per keystroke, in WebAssembly:

| File | Before | After |
|---|---|---|
| Figma-style design tool | 27 ms | 4 ms |
| Event booking page | 252 ms | 7 ms |
| Music production DAW | 43 ms | 5 ms |

At 60 frames a second a frame has about 16 ms. Before the change, the largest file could not keep up with typing; now every one of them fits in a frame with room to spare. The drawing is identical, and every test still passes.

The cost is size: the WebAssembly module is 4.4 MB, or 1.6 MB compressed, and it loads once per page in a worker shared by every drawing on it. In exchange, nobody installs a browser to make a preview, and `@dotgui/kit` dropped Puppeteer entirely.

## Why this matters for the format

Formats that outlived their first tool did it with a conformance story: a shared set of fixtures that every implementation must draw the same way. One renderer is the first step. It gives the fixtures a single meaning today, and it is the reference a second, independent renderer will be checked against tomorrow. The [roadmap guide](/guides/roadmap) is honest about that: the corpus is growing, and it is the most important work left before 1.0.

If you draw .gui files anywhere today, upgrade to `@dotgui/embed` 0.4 or `@dotgui/render` 0.4.2. The [changelog](/changelog#one-renderer) lists every package version.
