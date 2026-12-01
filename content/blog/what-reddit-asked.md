---
title: What 124 Reddit comments taught us about .gui
dek: In July we introduced .gui on r/SideProject. It reached 126,000 views and 124 comments, most of them hard questions. Four months later, here is what people asked and what we did about each one.
date: 2026-12-01
author: The dotgui team
tags: [ecosystem, decision]
changelog: [one-renderer, format-0-4-libraries, format-0-3-point-releases, rfcs-0-5-drafts]
description: The questions developers and designers asked when .gui launched on Reddit, from "so, XAML?" to conformance corpora and layout intent, and how the format, the renderer and gui.farm changed in response over the next four months.
draft: true
---

In late July we posted .gui to [r/SideProject](https://www.reddit.com/r/SideProject/comments/1v4x9gk/i_built_an_open_file_format_for_user_interfaces/) with a short pitch: an open file format for user interfaces, sitting between an image and HTML, easy for people to read and for AI to write. It reached about 126,000 views, 224 upvotes and 124 comments.

The kind comments were lovely, and there were plenty of them, about the idea, the name and the landing page. But the useful ones were the sceptical ones. They were specific, they came from people who had watched UI formats fail before, and almost every one of them changed something we built afterwards.

## "Intent or geometry?"

The most upvoted comment named the hardest decision in the format. Store absolute geometry and you have reinvented SVG. Store layout intent and you must commit to one layout model that iOS, Android and the web will each disagree with.

.gui stores intent: rows, columns, grids, spacing, sizing, tokens, styles and modes, the things modern UI frameworks actually need. The same commenter then made the point that shaped the next four months: **renderers decide what a format means, not the spec.** Formats that stayed at a single reference implementation ended up as export targets. Mapping onto someone else's layout model, like Figma's, is what forces a spec to be precise where it is still vague.

**What we did:** we wrote that trade-off down in [intent vs geometry](/guides/intent-vs-geometry), and a second renderer, written in Rust, became the [only renderer](/blog/one-renderer). Building it found every place the old spec was vague, and each answer went into an RFC.

## "So, XAML?"

Some version of this came up again and again: XAML, QML, GTK's `.ui`, and the xkcd comic about competing standards. The answer is that they sit at a different layer. Those are UI languages for running applications on one platform. .gui is an exchange format for an interface before it becomes any framework's code: something to preview, edit, version, diff and translate, the way SVG is for graphics.

**What we did:** the comparisons became guides, [.gui vs XAML and QML](/guides/vs-xaml), [vs CSS](/guides/vs-css) and [vs HTML](/guides/vs-html), and the line between describing and running became a rule of the format, [RFC-0045, describe, don't run](https://github.com/dotgui/core/blob/main/rfcs/0045-describe-dont-run.md).

## "What problem does this actually solve?"

Several people could not see why anyone would add a step between an idea and a product. One put it more usefully: we were offering a solution to a problem people do not know they have yet, so show real examples first.

That was fair. Today a developer explores ideas in code, a designer in a design tool, and AI hands back screenshots or a framework's code. .gui is a place in between where ideas are cheap: an agent writes a screen, a person looks at it, edits it, compares it with three alternatives, and only the good one moves on into Figma or a codebase.

**What we did:** [what problem .gui solves](/guides/what-problem) became a guide, and the example gallery grew into [gui.farm](https://gui.farm), a library of real screens across platforms.

## "The ecosystem question is the existential one"

> The technical design question is interesting but the ecosystem question is the existential one.

We agree, and it is the comment we think about most. A format is only as real as the tools that read and write it.

**What we did:** since July, the [CLI](/cli) learned to look at and edit a design one layer at a time, [@dotgui/kit](/kit) and [@dotgui/embed](/embed) moved to the native renderer, a Figma plugin is close, and gui.farm opened to contributions with an agent-facing upload flow.

## "Where is the conformance corpus?"

One comment carried the history lesson. SVG and HTML did not survive because of their syntax; they survived because the W3C shipped thousands of pass/fail tests alongside reference renderers. XAML, QML and GTK had no public test corpus, every platform drifted, and the formats faded. The advice: ship hard fixtures, nested grids, right-to-left text and intrinsic sizing, before any new feature.

**What we did:** every tool now draws with one renderer, so a fixture has exactly one meaning. That renderer runs pixel-exact golden tests and fixtures for features no example uses, gui.farm doubles as a set of real-world test cases, and the [roadmap](/guides/roadmap) says plainly that a larger corpus and a second independent renderer are the most important work before 1.0.

## "Keep the intent, not just the layout"

One commenter pointed out that a card grid is easy to generate; the hard part is carrying *why* it is a grid, what data it assumes and what the person is meant to compare. If the next tool only sees geometry, it rebuilds something that looks right and behaves differently.

**What we did:** .gui already had [semantic roles](/spec/roles) like navigation, tab bar and dialog. Since then, any component, token or style can carry a plain-language [description](/blog/libraries) of what it is for, written for the next person or agent who has to choose it.

## "Every team has its own component library"

A practical worry from engineers: if generated output does not map to their own components, developers will look at the preview and rebuild everything anyway.

**What we did:** that is exactly the 0.4 chapter. A package can carry a whole design system, split it into files, and [link a library](/blog/libraries) from another package, so a screen is built from your components, not generic ones.

## "What about interactivity?"

Hover states, toggles, expanding sections, conditional visibility. In July the answer was "later, once the visual format is stable."

**What we did:** the visual format got its components, slots, typed props and libraries first, and the next chapter, 0.5, starts on motion and connections between screens, described as a spec rather than run as code. The drafts are public ([motion](https://github.com/dotgui/core/blob/main/rfcs/0048-motion.md), [connections](https://github.com/dotgui/core/blob/main/rfcs/0049-connections.md)).

## Smaller answers

- **Does it need online AI?** No. AI is one way to write a file; reading, rendering, validating, editing and converting it make zero AI calls.
- **Is there a compiler?** Not yet. Models are already good at turning a .gui file into framework code, so the gap that mattered more was rendering the format the same way everywhere.
- **Why XML?** We stress-tested several structures with AI first. An XML-like syntax held up best: easy for people to read, and familiar to models from decades of HTML. Not everyone loves it, and that is a fair objection.

## Thank you

To everyone who took the time to push back: the format is better for it. If you asked a question we got wrong, or one that is still open, the [RFCs are public](https://github.com/dotgui/core/tree/main/rfcs) and every decision is argued there, including the rejected ones.
