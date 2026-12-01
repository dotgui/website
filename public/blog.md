# .gui blog

> The story behind the .gui format, newest first. Page: https://dotgui.org/blog/ · What shipped: https://dotgui.org/changelog.md

## One renderer

2026-11-24 · The dotgui team · Tools, Decision · https://dotgui.org/blog/one-renderer/

*Until November, a .gui file could look slightly different depending on which tool drew it. Now every tool draws with the same Rust renderer, and we deleted the other one.*

A file format is only as good as its agreement about what a file looks like. SVG works because a circle drawn in one browser is the same circle in another. For most of this year, .gui had two answers to that question, and they did not always agree.

### Two renderers, slowly drifting

The first renderer turned .gui into HTML and CSS and let the browser do the drawing. It was quick to build and it got the format off the ground: the playground, the embed and every preview on this site ran on it. But a browser is an interpretation layer. Text wrapped where CSS decided, not where the format said; a shadow or a mask came out however the browser approximated it. To make a `preview.webp` outside a browser, the toolchain had to launch a headless Chromium.

In August we started a second renderer, written in Rust, with its own parser, layout and paint engines. It was built to draw exactly what the format describes: outlines and corner smoothing, blend modes, masks, font axes, list markers, baseline shift. For a while both renderers lived side by side, the HTML one as the reference and the Rust one catching up.

> Two renderers means two definitions of the format. Every difference between them is a bug, and nobody can tell which side is wrong.

### What changed

On November 23 the Rust renderer became the only one. It ships on npm as `@dotgui/render`, compiled to WebAssembly, and everything draws through it:

- **The CLI.** `gui render` and the preview `gui write` saves are drawn by it, with no browser to install. The same file gives the same pixels on every machine.
- **The web.** [@dotgui/embed](https://dotgui.org/embed) is now a thin player over `<gui-canvas>`, which draws in a worker and lays the file's text, image `alt`s and roles over the canvas, so screen readers, find-in-page and search engines still read the design.
- **Agents.** When an agent looks at what it just wrote, it sees exactly what a person will see.
- **This site.** The [playground](https://dotgui.org/playground) and every embedded file run on it too.

The HTML renderer was frozen first, then deleted from `@dotgui/kit` once nothing imported it. Its tests moved into the Rust renderer, so nothing it promised was lost.

### By the numbers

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

### Why this matters for the format

Formats that outlived their first tool did it with a conformance story: a shared set of fixtures that every implementation must draw the same way. One renderer is the first step. It gives the fixtures a single meaning today, and it is the reference a second, independent renderer will be checked against tomorrow. The [roadmap guide](https://dotgui.org/guides/roadmap) is honest about that: the corpus is growing, and it is the most important work left before 1.0.

If you draw .gui files anywhere today, upgrade to `@dotgui/embed` 0.4 or `@dotgui/render` 0.4.2. The [changelog](https://dotgui.org/changelog#one-renderer) lists every package version.

---

## Design systems in a file: libraries in .gui 0.4

2026-10-30 · The dotgui team · Format · https://dotgui.org/blog/libraries/

*A screen is rarely alone. The 0.4 chapter lets a .gui package carry a design system, split it across files, explain what each part is for, and borrow one from another package.*

A real product is not one screen. It is a dozen screens built from the same colours, type and components, and the interesting decisions live in that shared part. Until 0.3, a .gui file was one screen with its declarations inline. The last two chapters of the format were about the shared part.

### Many screens, one library

Since [0.3](https://dotgui.org/spec/package), a package can hold many documents, each exactly one screen, flat at its root and ordered by filename. A file named `library.guix` holds what they share. There is no import statement: a token, style or component a screen does not declare resolves to the library, and a name declared twice is an error rather than an override, so there is never a cascade to reason about ([RFC-0042](https://github.com/dotgui/core/blob/main/rfcs/0042-multi-document-packages.md)).

```txt
onboarding.gui
├── 01-welcome.guix
├── 02-signup.guix
├── 03-verify.guix
├── library.guix      shared tokens, styles, components
├── preview.webp
└── assets/
```

The library is an ordinary document. Whatever sits above its layout root is shared; its own layout root is local, which makes it the natural place for a style guide that uses the components it defines.

### Folders, for people and for git

A ZIP is the right shape for sending a design and the wrong shape for working on one. In 0.4.1 a package may also be a plain folder named `*.gui` with the same entries, so it diffs, merges and reviews like code ([RFC-0054](https://github.com/dotgui/core/blob/main/rfcs/0054-folder-form-packages.md)). In 0.4.2 the library may be a `library/` directory instead of one file, so a design system with eighty components is eighty small files, not one long one ([RFC-0055](https://github.com/dotgui/core/blob/main/rfcs/0055-library-directory.md)).

### Saying what a component is for

A token called `primary` tells you its value, not its intent. In 0.4.3 any component, variant, token or style can carry a `description`: one or two plain sentences, never drawn, there for the next person or agent who has to pick the right piece ([RFC-0057](https://github.com/dotgui/core/blob/main/rfcs/0057-describing-library-items.md)). This library draws two buttons; open the markup to see what an agent sees.

A small library and a screen using it, drawn live from the markup.

```xml
<gui version="0.4.4" name="Library">
  <tokens>
    <color name="primary" value="#3B5BFD"
           description="Brand colour for the one main action on a screen." />
    <color name="on-primary" value="#FFFFFF" />
    <color name="canvas" value="#F4F4F6" />
  </tokens>
  <components>
    <component name="Button" id="button"
               description="The main action. One per screen; use a link for the rest.">
      <props>
        <prop name="label" type="string" target="label" />
      </props>
      <row fill="$primary" radius="10" p="14" w="280" align="middle-center">
        <text id="label" value="Continue" fill="$on-primary"
              font-family="Inter" font-size="15" font-weight="600" />
      </row>
    </component>
  </components>

  <col w="360" p="32" gap="12" fill="$canvas" align="top-center">
    <instance component="button" label="Create account" />
    <instance component="button" label="Continue with email" />
  </col>
</gui>
```

### Borrowing a design system

Most teams do not own the design system they build on. In 0.4.4 a screen can use a library that lives in another package through a `<library>` block: a copy of the declarations it needs, plus where they came from and which release ([RFC-0056](https://github.com/dotgui/core/blob/main/rfcs/0056-linked-libraries.md)). A renderer never fetches the source, so the file still opens offline, exactly as written. Updating to a new release is a tool's job, done in the open as a diff.

> **Do:** Declare `version="0.4.4"` when a file uses any of this. A reader that is too old refuses the file honestly instead of drawing it wrong.

Every point release in the chapter is one accepted RFC, listed in the [changelog](https://dotgui.org/changelog#format-0-4-libraries). Next is the 0.5 chapter: how a design moves and connects, described rather than run.
