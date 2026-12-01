---
title: What our first public launch on Reddit taught us
dek: .gui went public with one post on r/SideProject. It became the subreddit's trending post of the day, and the hundred-odd comments that followed taught us more than months of building alone.
date: 2026-08-01
updated: 2026-12-01
author: Jinson Johny
tags: [launch, ecosystem]
changelog: [one-renderer, format-0-4-libraries, gui-farm]
description: The story of .gui's first public launch on r/SideProject, from 126,000 views and 124 comments to the lessons it taught us. Explain the problem first, the ecosystem matters more than the syntax, renderers define a format, and real files beat promises.
---

For months, .gui was something I built in my own time, mostly out of sight. In late July I finally wrote a short post for [r/SideProject](https://www.reddit.com/r/SideProject/comments/1v4x9gk/i_built_an_open_file_format_for_user_interfaces/): an open file format for user interfaces, like SVG or PDF, sitting somewhere between an image and HTML. Easy to read, easy to generate, easy for AI to understand. I added a short video, a link to the website and the GitHub repo, and asked for feedback.

I expected a few polite comments. Instead it became the subreddit's trending post of the day, and it has since passed 126,000 views and 124 comments. Some were kind. Many were sceptical, and the sceptical ones were the most valuable thing that happened to the project that month.

## Lesson 1: explain the problem before the solution

The first wave of comments asked what .gui was *for*. Some asked why not just use HTML or CSS. Others could not see why anyone would add a step between an idea and a product. One person put it better than I had: I was offering a solution to a problem people did not know they had yet.

They were right. I had described the format, not the pain. Design work lives inside tools; AI is handed screenshots, code or a tool's private data; nothing in between is open, readable and easy to move. Without that story first, .gui just sounds like another framework.

**What changed:** within days we published [guides](/guides) that start from the problem: [what problem .gui solves](/guides/what-problem), [why it is not a runtime](/guides/not-a-runtime), and comparisons with [HTML](/guides/vs-html), [CSS](/guides/vs-css) and the rest.

## Lesson 2: "so, XAML?" means you need a better comparison

The single most repeated reply was some version of "isn't this just XAML?", with QML, GTK's `.ui` and the famous xkcd comic about competing standards close behind. Those are UI languages for running apps on one platform. .gui is meant to be the thing you exchange before an interface becomes any platform's code.

I had that distinction in my head but not on the page. **What changed:** a [.gui vs XAML and QML](/guides/vs-xaml) guide, and later a rule written into the format itself: [describe, don't run](https://github.com/dotgui/core/blob/main/rfcs/0045-describe-dont-run.md).

## Lesson 3: renderers, not syntax, decide what a format is

The most upvoted comment cut straight to the hardest decision in the project: does a .gui file store layout intent or absolute geometry? Store geometry and you have reinvented SVG. Store intent and iOS, Android and the web will each disagree with your layout model.

The same person followed up with the line I think about most: what decides this is renderers, not the spec. Formats that stayed at one reference implementation ended up as export targets. Another commenter went further. The syntax is the easy part; what kills every UI format is the lack of a *conformance corpus*, thousands of real cases that every implementation must handle the same way.

That reframed the whole project for me. A clean spec is not enough. The format is whatever its renderers agree on, tested against real files.

## Lesson 4: the ecosystem is the existential question

One short comment summed up the risk: the technical design is interesting, but the ecosystem question is the existential one. A format is only as real as the tools that read and write it. Nobody adopts a file nobody else can open.

So the work after Reddit was less about adding features and more about making the format *usable*: a CLI and an agent skill so AI tools can write .gui today, a browser embed, a Figma plugin in progress, and a growing library of real files.

## Lesson 5: a good landing page earns you the first read

A surprising number of comments were about the website. People liked the landing page, and some asked how it was made. (It started life as a .gui file, designed with AI, then turned into the site you are reading.) I have shipped side projects before that nobody looked at twice. This time the first impression bought the idea enough attention for people to argue with it, and that was the point.

## The kind ones mattered too

Between the hard questions were people who simply got it: comments about the name, about how rare an interesting post in that subreddit was, and one person who said they would follow along to see if it takes off. On a project built mostly alone, those carried a lot of weight.

## Update, December 2026

Four months on, almost every hard question from that thread turned into work:

- **Renderers:** a native renderer, written in Rust, became the [only renderer](/blog/one-renderer), so every tool draws a file the same way.
- **The conformance corpus:** [gui.farm](https://gui.farm) grew into a library of real screens across platforms that doubles as a test bed.
- **Intent over geometry:** semantic roles came first; since then, any component, token or style can carry a plain description of what it is for.
- **"Every team has its own components":** the 0.4 chapter added [libraries](/blog/libraries), so a design system travels with the file.
- **Interactivity:** in July the honest answer was "later". The next chapter of the format now starts on motion and connections between screens.

To everyone in that thread who pushed back: thank you. The format is better because you did.
