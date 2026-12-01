---
title: "Are we designing with AI in the right format? Notes from World Usability Day Munich"
dek: World Usability Day asks whether what we design is usable. At Munich this year I asked the same question about the tools designers use, now that AI is in the loop, and showed .gui as an experiment toward an answer.
date: 2026-11-12
author: Jinson Johny
tags: [ecosystem]
changelog: [gui-farm]
description: Notes from the talk "Are We Designing with AI in the Right Format?" at World Usability Day München 2026. Three paradoxes in today's design tools, what designers can learn from how developers share languages, and the .gui experiment.
draft: true
---

<!-- DRAFT built from the talk deck. Still open: what the audience asked
     (a short section near the end), and a public link to the slides or a
     recording if you want one. Delete these comments before publishing. -->

On November 12, [World Usability Day München](https://www.gupamuc.de/programm/#wud26-ai-format) gathered at the Siemens Technology Center in Garching under the theme *designing a sustainable future with ethical AI*. World Usability Day is about making what we design usable and accessible for the people who use it. My talk asked the same question about designers: **are our own tools and workflows usable, now that AI has joined the loop?**


## Developers got AI first

GitHub Copilot arrived in June 2021, and AI moved into developers' editors almost overnight. Designers waited. AI features came to the big design tools years later, and a wave of new AI-first design tools followed.

The gap was not about talent or interest. It was about format. So the talk opened with three questions, asked of the room:

- If your subscription ended, could you still edit your designs?
- Can you open one design in more than one tool?
- Can an AI read and edit your design, with no setup?

For developers the answer to all three is yes: code is plain text in an open language, readable by any editor and any model. For designers, every answer is "it depends on the tool".

## Three paradoxes

**The file-link paradox.** Design files used to be hard to share. Cloud tools fixed that with a link, and it was a real improvement. But the design now lives inside one tool. It is easier to share and harder to move. Developers kept both: files on disk and the cloud on top, and AI reads files.

**The choice paradox.** One directory lists [104 design tools](https://designtools.fyi), and more arrive every month. Jonny Burch of Hatch described a Wise workshop that touched 60 tools in 90 minutes. More choice should be good, but every new tool is a new place for design to live, so choosing gets harder and moving gets harder still. A fast start is not always a good architecture, and before long companies and designers will build tools of their own.

**The connection paradox.** Every pair of tools that need to talk needs a connection, a plugin, an API, an export, and each one costs time and money. The more tools we add, the more connections we maintain, and the less connected we actually are.

## What developers got right

Developers use many editors too. Survey after survey shows a spread of IDEs, and nobody minds, because the editor is not where the work lives. The language is.

> Developers learn the language. Designers learn the software.

A developer's skill moves with them from editor to editor. A designer's skill stays inside the app they learned it in. In the spirit of the day's theme, that is the difference between plastic and something sustainable: work that outlives the tool it was made in.

So the question became: **what if a design were portable?** Nothing about that needs inventing from scratch. Programming languages already show the pattern; design only has to copy the good parts.

## A small experiment: .gui

.gui is not a product. It is a way to test that question: an open, plain-text file format for user interfaces that a designer can read, an agent can write, and any tool can open. In the talk I showed it working end to end, in short recordings:

- what a single .gui file holds, from layout and tokens to components and assets;
- light and dark modes switching from one file;
- importing a library's components into a new screen;
- an agent designing and editing a screen by writing .gui directly.

The format is public at [dotgui.org](/), the toolchain is on npm, and every decision is argued in the open as an [RFC](https://github.com/dotgui/core/tree/main/rfcs).

## What happened when people saw it

The experiment had found an audience before the talk. When I posted it to r/SideProject it became the subreddit's trending post of the day, with over 100,000 views and 120 comments, most of them hard questions. (We wrote up [what Reddit asked](/blog/what-reddit-asked), and what we changed because of it.) It also came up in the Penpot community, in a discussion about whether design tools are becoming irrelevant in the age of AI.

The most useful comment said that the syntax is the easy part. What kills every UI format is the lack of a conformance corpus: real files, including the hard cases, that every implementation must handle the same way.

That is what [gui.farm](https://gui.farm) became: a library of real .gui screens across iOS, Android and the web, in a range of visual styles, from flat to claymorphic. At the time of the talk it held 185 screens, and every page is also served as markdown, so agents can read the library as easily as people can.

## Guesses and experiments

I closed with Richard Feynman's test for any idea, however beautiful: if it disagrees with experiment, it's wrong.

.gui is a guess about what designing with AI should rest on: a shared, open format instead of another tool. The only way to find out whether the guess is right is to keep running the experiment, in public. If you want to run it with us, start with the [spec](/spec), the [guides](/guides) or [gui.farm](https://gui.farm).

<!-- TODO: "What the room asked": two or three questions or pushback from
     the audience, as its own section above "Guesses and experiments". -->

Thank you to the German UPA Munich team for having me, and to everyone who came to the talk.
