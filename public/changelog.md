# .gui changelog

> What shipped in the .gui format and its tools, newest first. Page: https://dotgui.org/changelog/

## dotgui.org: examples move to gui.farm, one renderer, a Tools menu

2026-12-01 · Website, gui.farm

The website catches up with five months of format and tooling work.

- Examples now live on [gui.farm](https://gui.farm), a larger library of .gui screens. Every old /examples link redirects to the same design there.
- The playground and every embedded file draw with `@dotgui/render`, the native renderer, so they match the CLI and agent previews.
- The spec reference is current with 0.4.4: [multi-document packages and standalone .guix](https://dotgui.org/spec/package), [libraries](https://dotgui.org/spec/library), [slots](https://dotgui.org/spec/slot), [typed props](https://dotgui.org/spec/prop) and [instances](https://dotgui.org/spec/instance).
- The CLI page covers the 0.5 look and edit commands; the kit pages add [/edit](https://dotgui.org/kit/edit) and [/diff](https://dotgui.org/kit/diff).
- CLI, Kit, Embed and the Figma plugin are grouped under a Tools menu.

[gui.farm](https://gui.farm) · [Spec](https://dotgui.org/spec)

## CLI 0.5: look and edit in small steps

2026-11-29 · CLI, Kit · @dotgui/cli 0.5.0, @dotgui/kit 0.4.2

The CLI can now read and change one layer at a time, so an agent (or a person) edits a design without rewriting the whole file.

- **Look:** `gui outline`, `find`, `inspect`, `show`, `map` and `context` answer "what is here" with short handles like `2.1` instead of the full markup.
- **Edit:** `gui set`, `text`, `insert`, `replace`, `delete`, `duplicate`, `move`, `wrap` and `unwrap` change layers in place; `gui apply` runs several edits as one all-or-nothing batch.
- **Refactor:** `gui tokenize` turns a raw value into a token everywhere, `gui rename` renames a token, style or component with every use, and `gui componentize` turns layers into a component.
- **What changed:** `gui diff` summarises a change in a few lines ("Card: radius 8→12"), with `--raw` for the line diff; `gui undo` puts back the last edit on a folder.
- The separate `gx` tool is merged into `gui`, so there is one command to learn.
- `@dotgui/kit/edit` and `@dotgui/kit/diff` expose the same layer, token and diff operations as library calls.

[CLI docs](https://dotgui.org/cli)

## Renderer 0.4.2: faster text

2026-11-27 · Renderer · @dotgui/render 0.4.2

Text widths are measured once per layout instead of on every pass, which makes text-heavy screens noticeably faster to draw and to edit live.

- Text measurement is cached across layout passes.
- The renderer can report the lines a text layer wraps into, so tools can check for clipped or overflowing copy.

## One renderer everywhere

2026-11-23 · Renderer, Kit, CLI, Embed · @dotgui/render 0.4.0, @dotgui/kit 0.4.1, @dotgui/embed 0.4.0, @dotgui/cli 0.4.0

Every tool now draws .gui files with the same native renderer, so a file looks identical in the CLI, on a website and in an agent's preview.

- `@dotgui/render` is published: the native renderer, compiled to WebAssembly, with a `` element.
- The old HTML renderer is deleted from the kit. There is one implementation of how a .gui file looks, not two that drift apart.
- `` now draws through ``.
- `gui render` rasterises with the native renderer.
- `gui lint` reads spec 0.4.4 and checks a screen against its library, so tokens and components defined in `library.guix` count as defined.

[Embed docs](https://dotgui.org/embed) · [Kit docs](https://dotgui.org/kit)

## Format 0.4: libraries

2026-10-29 · Format, Kit, Renderer · spec 0.4.1 to 0.4.4, @dotgui/kit 0.4.0

The 0.4 chapter is about design systems: a .gui package can be a folder, carry a library directory, describe its components, and link to a library that lives in another package.

- **0.4.1, folder-form packages:** a `.gui` can be a plain folder as well as a zip, so it diffs and merges cleanly in git.
- **0.4.2, the library directory:** tokens, styles and components can be split across files in a `library/` folder.
- **0.4.3, description and template:** library items can say what they are for and offer a starting template, so an agent picks the right component.
- **0.4.4, linked libraries:** a screen can use a library from another package, the way a product file uses a shared design system.

[RFC-0054](https://github.com/dotgui/core/blob/main/rfcs/0054-folder-form-packages.md) · [RFC-0055](https://github.com/dotgui/core/blob/main/rfcs/0055-library-directory.md) · [RFC-0057](https://github.com/dotgui/core/blob/main/rfcs/0057-describing-library-items.md) · [RFC-0056](https://github.com/dotgui/core/blob/main/rfcs/0056-linked-libraries.md)

## Format 0.3.1 to 0.3.11: one decision per release

2026-10-28 · Format, Kit, Renderer · spec 0.3.1 to 0.3.11

The 0.3 chapter shipped as eleven point releases, one accepted RFC each, so what a file can contain is traceable to a single decision. A file declares its full point version and a reader that is too old refuses it honestly.

- **0.3.1** the complete paint model (RFC-0024).
- **0.3.2** multi-document packages: several screens sharing one `library.guix` (RFC-0042).
- **0.3.3** standalone `.guix` files as a distribution form; `data:` URIs are not allowed (RFC-0043).
- **0.3.4** slots: components that take content (RFC-0044).
- **0.3.5** typed component props, including props bound to `w`, `h`, `x` and `y` (RFC-0034).
- **0.3.6** `platform` and `source` on `` (RFC-0036).
- **0.3.7** `id` and opt-in `source-id` on any node, and path targets for props (RFC-0046).
- **0.3.8** `detached-from`, recording which component a detached layer came from (RFC-0035).
- **0.3.9** `rgb`, `rgba` and `oklch` colours, and dimension rules (RFC-0033).
- **0.3.10** `fill` colours text; borders can be outlines (RFC-0022).
- **0.3.11** `clip`, `clip-path` shapes and `mask-src` on containers (RFC-0028).

[RFC index](https://github.com/dotgui/core/tree/main/rfcs)

## Drafts for 0.5: describe, don't run

2026-10-19 · Format

A batch of draft RFCs sets the direction for 0.5: .gui describes how an interface looks, moves and connects, and stops short of becoming a runtime.

- RFC-0045 **describe, don't run**: what .gui is for, and where it stops.
- RFC-0048 **motion**: how a design moves, written as a spec rather than code.
- RFC-0049 **connections**: which element leads where.
- RFC-0050 **screen and scroll**: screen size, scrolling regions and pinned edges.
- RFC-0051 images with a source, RFC-0052 variant overrides, RFC-0053 a literal `$` for prices in text.
- RFC-0047, declared variant axes, was **rejected** and the reasoning is kept in the log.

[RFC-0045](https://github.com/dotgui/core/blob/main/rfcs/0045-describe-dont-run.md) · [RFC-0048](https://github.com/dotgui/core/blob/main/rfcs/0048-motion.md) · [RFC-0049](https://github.com/dotgui/core/blob/main/rfcs/0049-connections.md)

## A native renderer, written in Rust

2026-08-21 · Renderer

Work started on a native renderer with its own parser, layout and scene engines, built for pixel fidelity rather than approximating .gui through HTML and CSS.

- Outlines, corner smoothing and the shadow shorthand.
- Blend modes, isolation, filters, `z-index` and effect styles.
- `clip-path`, image masks, mask children and fill styles.
- Transforms, `aspect-ratio`, font axes, image placement and `href`.
- Line-breaking control, text spacing, list markers, vertical alignment and baseline shift.

## gui.farm: a library of real .gui files

2026-08-15 · gui.farm

[gui.farm](https://gui.farm) collects .gui screens by platform, colour and role, so people and agents can learn the format from real files.

- Browse by platform, colour taxonomy and UI role, with search.
- Every screen has a raw `design.guix` URL that returns plain-text markup, with CORS enabled for tools.
- A contributor workflow: submissions go to a human review queue before they are published.

[gui.farm](https://gui.farm)

## Examples library on dotgui.org

2026-07-23 · Website

dotgui.org gained a browsable examples gallery: every example renders live and shows its full source, with a raw URL agents can read directly.

- Each example page has a `/raw` route that returns the markup as plain text.
- The homepage shows a moving grid of real examples instead of static images.

[Now on gui.farm](https://gui.farm)

## Guides

2026-07-10 · Website

Comparisons and best practices for people evaluating .gui and for agents in the middle of a task.

- Comparisons with CSS, HTML, Figma, screenshots and SVG.
- Best practices for spacing, structure and prompting an agent to write a well-scored file.
- Every guide is also in [llms-full.txt](https://dotgui.org/llms-full.txt).

[Guides](https://dotgui.org/guides)

## New dotgui.org

2026-07-05 · Website

A rebuilt website with a new visual theme, a spec reference generated from the format repo, and machine-readable docs.

- The spec reference is generated from `core/spec/spec.json`, so it cannot drift from the format.
- [llms.txt](https://dotgui.org/llms.txt) and [llms-full.txt](https://dotgui.org/llms-full.txt) give agents the whole spec and toolchain docs in one fetch.
- FAQ moved to its own page.

## The toolchain on npm

2026-07-04 · Kit, CLI, Embed · @dotgui/kit 0.2.1, @dotgui/cli 0.2.1, @dotgui/embed 0.2.0

The first public packages: the reference engine, the command-line tool and the browser embed.

- `@dotgui/kit`: parser, validator, renderer and quality scorer in one deterministic, AI-free package.
- `@dotgui/cli`: read, write, lint, render and package .gui files; `gui setup` installs the dotgui skill into AI agents.
- `@dotgui/embed`: render .gui files on any website with one script tag.

[CLI](https://dotgui.org/cli) · [Kit](https://dotgui.org/kit) · [Embed](https://dotgui.org/embed)
