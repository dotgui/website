---
title: "Design systems in a file: libraries in .gui 0.4"
dek: A screen is rarely alone. The 0.4 chapter lets a .gui package carry a design system, split it across files, explain what each part is for, and borrow one from another package.
date: 2026-10-30
author: The dotgui team
tags: [format]
changelog: [format-0-4-libraries, format-0-3-point-releases]
description: How .gui 0.4 handles design systems. Multi-document packages share a library.guix, packages can be folders, libraries can be split into a library/ directory, descriptions tell agents what each piece is for, and linked libraries copy a design system from another package.
---

A real product is not one screen. It is a dozen screens built from the same colours, type and components, and the interesting decisions live in that shared part. Until 0.3, a .gui file was one screen with its declarations inline. The last two chapters of the format were about the shared part.

## Many screens, one library

Since [0.3](/spec/package), a package can hold many documents, each exactly one screen, flat at its root and ordered by filename. A file named `library.guix` holds what they share. There is no import statement: a token, style or component a screen does not declare resolves to the library, and a name declared twice is an error rather than an override, so there is never a cascade to reason about ([RFC-0042](https://github.com/dotgui/core/blob/main/rfcs/0042-multi-document-packages.md)).

```txt title="onboarding.gui"
onboarding.gui
├── 01-welcome.guix
├── 02-signup.guix
├── 03-verify.guix
├── library.guix      shared tokens, styles, components
├── preview.webp
└── assets/
```

The library is an ordinary document. Whatever sits above its layout root is shared; its own layout root is local, which makes it the natural place for a style guide that uses the components it defines.

## Folders, for people and for git

A ZIP is the right shape for sending a design and the wrong shape for working on one. In 0.4.1 a package may also be a plain folder named `*.gui` with the same entries, so it diffs, merges and reviews like code ([RFC-0054](https://github.com/dotgui/core/blob/main/rfcs/0054-folder-form-packages.md)). In 0.4.2 the library may be a `library/` directory instead of one file, so a design system with eighty components is eighty small files, not one long one ([RFC-0055](https://github.com/dotgui/core/blob/main/rfcs/0055-library-directory.md)).

## Saying what a component is for

A token called `primary` tells you its value, not its intent. In 0.4.3 any component, variant, token or style can carry a `description`: one or two plain sentences, never drawn, there for the next person or agent who has to pick the right piece ([RFC-0057](https://github.com/dotgui/core/blob/main/rfcs/0057-describing-library-items.md)). This library draws two buttons; open the markup to see what an agent sees.

```gui height=220 caption="A small library and a screen using it, drawn live from the markup."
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

## Borrowing a design system

Most teams do not own the design system they build on. In 0.4.4 a screen can use a library that lives in another package through a `<library>` block: a copy of the declarations it needs, plus where they came from and which release ([RFC-0056](https://github.com/dotgui/core/blob/main/rfcs/0056-linked-libraries.md)). A renderer never fetches the source, so the file still opens offline, exactly as written. Updating to a new release is a tool's job, done in the open as a diff.

> [!DO] Declare `version="0.4.4"` when a file uses any of this. A reader that is too old refuses the file honestly instead of drawing it wrong.

Every point release in the chapter is one accepted RFC, listed in the [changelog](/changelog#format-0-4-libraries). Next is the 0.5 chapter: how a design moves and connects, described rather than run.
