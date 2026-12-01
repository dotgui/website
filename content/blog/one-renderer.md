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

Then we measured what people actually feel: how long a preview takes, how fast an edit redraws, what you install, and what a web page downloads.

### Drawing a preview

Every `gui write` saves a `preview.webp`, every gui.farm upload gets one, and every time an agent looks at its own work it needs one. Before November that meant starting a headless Chrome for each image. We timed the old kit (0.2.1) against `@dotgui/render` 0.4.2 drawing the same example files:

![Bar chart: drawing a preview image took 2.1 to 5.7 seconds with headless Chrome and 0.15 to 1.6 seconds with the Rust renderer, 3.6 to 20 times faster](/blog/one-renderer/preview-time.svg "Median of 5 runs per file, PNG at 2×, network on, Apple M4 Pro. Chrome launches once per image, as kit 0.2 did.")

| File | Chrome (kit 0.2.1) | Rust (render 0.4.2) | Faster |
|---|---|---|---|
| Figma-style design tool | 2.5 s | 0.25 s | 10× |
| Event booking page | 5.7 s | 1.6 s | 3.6× |
| Music production DAW | 2.1 s | 0.48 s | 4.4× |
| Chat app (iOS) | 3.1 s | 0.15 s | 20× |

The event page gains least, most likely because it carries 2.8 MB of photos that both renderers have to decode.

### Redrawing an edit

An editor redraws on every keystroke and every frame of a drag, so we timed each step of an edit on three of the largest example files. Reading the whole file took under 1 ms, and working out what changed and repainting it took 1 to 2 ms. Layout was the problem, at 17 to 155 ms, and almost all of it was one thing:

![Meter: about 95 percent of layout time per edit went to measuring every text width again](/blog/one-renderer/layout-share.svg "Before render 0.4.2, per edit.")

Render 0.4.2 remembers each text width it has measured, so an edit only measures what is new:

![Bar chart: per keystroke, render 0.4.1 took 27, 252 and 43 ms; render 0.4.2 took 4, 7 and 5 ms, all under the 16 ms frame budget](/blog/one-renderer/keystroke.svg "Per keystroke in WebAssembly, bundled Inter only. One frame at 60 fps is 16 ms.")

| File | 0.4.1 | 0.4.2 |
|---|---|---|
| Figma-style design tool | 27 ms | 4 ms |
| Event booking page | 252 ms | 7 ms |
| Music production DAW | 43 ms | 5 ms |

Before the change, the largest file could not keep up with typing; now every one of them fits in a frame with room to spare. The drawing is identical, and every test still passes.

### Installing the toolchain

Dropping the HTML renderer also dropped what came with it: Puppeteer, a server-side DOM and a pan-and-zoom library. We installed each package fresh, old and new:

![Bar chart: install size fell from 57.1 to 6.8 MB for kit, 61.1 to 33.2 MB for the CLI, and 57.7 to 11.9 MB for embed](/blog/one-renderer/install-size.svg "node_modules after a fresh install with every dependency. Before, previews also needed Chrome: 2.2 GB more.")

| Package | Before | Now | Packages |
|---|---|---|---|
| `@dotgui/kit` | 57.1 MB | 6.8 MB | 45 → 8 |
| `@dotgui/cli` | 61.1 MB | 33.2 MB | 86 → 67 |
| `@dotgui/embed` | 57.7 MB | 11.9 MB | 46 → 9 |

And the biggest line is not in the chart: making a preview no longer needs Google Chrome installed at all, which on this machine is 2.2 GB.

### What a web page downloads

This is the one place where the new renderer costs more, so it is worth being plain about it. The old embed drew with HTML in the page itself. The new one is a small page script plus the renderer, compiled to WebAssembly, and a bundled font for text the page cannot load:

![Stacked bar chart: embed 0.2 downloads a 95 KB script; embed 0.4 downloads a 23 KB script, a 1.7 MB WebAssembly renderer and a 352 KB font, 2.1 MB in total](/blog/one-renderer/download.svg "Compressed sizes. The renderer loads once, in a background worker, and the browser caches it.")

| | Page script | Renderer | Font | Total |
|---|---|---|---|---|
| embed 0.2 | 95 KB | (HTML in the page) | | 95 KB |
| embed 0.4 | 23 KB | 1.7 MB | 352 KB | 2.1 MB |

The first .gui a visitor sees costs about 2 MB more. In exchange the page's own script is four times smaller, the drawing happens in a worker instead of on the page's main thread, every embed on the page shares that one worker, and the file looks exactly as it does everywhere else. Making that first download smaller is next on our list.

## Why this matters for the format

Formats that outlived their first tool did it with a conformance story: a shared set of fixtures that every implementation must draw the same way. One renderer is the first step. It gives the fixtures a single meaning today, and it is the reference a second, independent renderer will be checked against tomorrow. The [roadmap guide](/guides/roadmap) is honest about that: the corpus is growing, and it is the most important work left before 1.0.

If you draw .gui files anywhere today, upgrade to `@dotgui/embed` 0.4 or `@dotgui/render` 0.4.2. The [changelog](/changelog#one-renderer) lists every package version.
