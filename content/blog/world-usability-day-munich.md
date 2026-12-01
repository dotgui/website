---
title: Taking .gui to World Usability Day in Munich
dek: In November I flew from Dubai to Munich to talk about .gui at World Usability Day. Here is how the day went, what I argued, and the questions a room of seasoned designers asked.
date: 2026-11-12
author: Jinson Johny
tags: [ecosystem]
changelog: [gui-farm]
description: A first-person account of presenting .gui at World Usability Day München 2026 in Garching. The idea behind the talk, the demos, and the questions the audience asked about HTML, multiple screens, collaboration, plugins and design systems.
---

On November 12 I was in Garching, just outside Munich, for [World Usability Day München](https://www.gupamuc.de/programm/#wud26-ai-format). It was a long way from Dubai for a thirty-minute slot in the afternoon track, and worth every kilometre.

![Jinson presenting on stage at World Usability Day München, with the talk's slides on the screen behind](/blog/world-usability-day-munich/on-stage.webp "On stage in Garching. Photo: [World Usability Day München](https://www.gupamuc.de)")

World Usability Day is about making what we design usable for the people who use it. This year's theme was *designing a sustainable future with ethical AI*, and it gave me the angle for my talk. We spend our careers asking whether our products are usable. I wanted to ask the same question about the tools designers work in, now that AI has joined them.

## The one idea

I opened with three questions for the room. If your design tool subscription ended tomorrow, could you still edit your designs? Can you open one design in more than one tool? Can an AI read and change your design without any setup?

Developers can say yes to all three, because their work lives in plain text, in languages every editor and every model understands. That is why AI landed in their tools first and so smoothly. Designers mostly can't, because their work lives inside whichever app they made it in. Developers learn a language; designers learn software.

Everything else in the talk followed from that: if design had a portable format of its own, the next AI tool would not have to be another place where your work gets stuck.

## Showing the experiment

Then I showed .gui, as an experiment rather than a product: one file, opened and changed in front of the room. A screen switching between light and dark from the same file. Components imported from a library into a new screen. An agent designing a screen by writing .gui directly.

I also shared how the experiment had found its first audience: a Reddit post that turned into [over a hundred hard questions](/blog/what-reddit-asked), and the comment that pushed me to build [gui.farm](https://gui.farm), a growing library of real screens that doubles as a test bed for the format.

## What the room asked

What I did not expect was how many people in the audience had lived through earlier formats. Several had been in this industry long enough to watch file formats rise and fade, and they came with sharp questions.

![A full room of attendees at World Usability Day München, watching a talk on the screens at the front](/blog/world-usability-day-munich/audience.webp "The main room at the Siemens Technology Center, Garching. Photo: [World Usability Day München](https://www.gupamuc.de)")

The first, and the most common: **how is this different from HTML?** HTML builds the page you ship. .gui describes an interface before it becomes anyone's code, so it can be previewed, edited and handed between tools and people, much like SVG does for graphics. ([.gui vs HTML](/guides/vs-html) has the longer answer.)

Someone asked whether **one file can hold more than one artboard**. It can, and I enjoyed telling that story, because it came straight out of testing: one screen per file wasn't enough for real work, so a [.gui package](/spec/package) now holds many screens that share one library.

A few people wanted **multiplayer and editing together**. My answer was that this belongs to the apps, not the format. .gui sits underneath; a tool can build live collaboration on top of it, the way Sketch built its own on top of an open file format.

The most practical question was **how do I start using it today?** Right now it is through an AI agent and the [CLI](/cli). For designers who want a visual app, that is the other half of what I'm building, and a .gui design app is on its way.

There was a question about **extensibility**: could people add their own plugins? Not yet, and it is something we are actively thinking about as a team. Whatever we do will go through the same public [RFC process](https://github.com/dotgui/core/tree/main/rfcs) as the rest of the format.

And from the design systems people in the room: **how would design systems work?** As libraries: tokens, styles and components shared across screens, described for the next person or agent, and linkable from another package. I wrote about that in [Libraries in .gui 0.4](/blog/libraries).

![Attendees talking at standing tables in the foyer during a break](/blog/world-usability-day-munich/break.webp "Between talks, in the foyer. Photo: [World Usability Day München](https://www.gupamuc.de)")

## What I took home

People were curious and genuinely excited about where this goes, and the veterans in the room shared how earlier formats evolved and what they wished those formats had done differently. That kind of advice is hard to get anywhere else.

I closed the talk with Richard Feynman's test for any idea, however beautiful: if it disagrees with experiment, it's wrong. .gui is a guess about what designing with AI should rest on. Munich was one more round of the experiment, and the room made the guess better.

Thank you to the German UPA Munich team for having me, and to everyone who came to the talk. If you were there and want to keep going, the [spec](/spec), the [guides](/guides) and [gui.farm](https://gui.farm) are the best places to start.
