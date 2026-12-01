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

Then we measured what people actually feel: how long a preview takes, how fast an edit redraws, what you install, and what a web page downloads.

#### Drawing a preview

Every `gui write` saves a `preview.webp`, every gui.farm upload gets one, and every time an agent looks at its own work it needs one. Before November that meant starting a headless Chrome for each image. We timed the old kit (0.2.1) against `@dotgui/render` 0.4.2 drawing the same example files:

![Bar chart: drawing a preview image took 2.1 to 5.7 seconds with headless Chrome and 0.15 to 1.6 seconds with the Rust renderer, 3.6 to 20 times faster](https://dotgui.org/blog/one-renderer/preview-time.svg)
*Median of 5 runs per file, PNG at 2×, network on, Apple M4 Pro. Chrome launches once per image, as kit 0.2 did.*

| File | Chrome (kit 0.2.1) | Rust (render 0.4.2) | Faster |
|---|---|---|---|
| Figma-style design tool | 2.5 s | 0.25 s | 10× |
| Event booking page | 5.7 s | 1.6 s | 3.6× |
| Music production DAW | 2.1 s | 0.48 s | 4.4× |
| Chat app (iOS) | 3.1 s | 0.15 s | 20× |

The event page gains least, most likely because it carries 2.8 MB of photos that both renderers have to decode.

#### Redrawing an edit

An editor redraws on every keystroke and every frame of a drag, so we timed each step of an edit on three of the largest example files. Reading the whole file took under 1 ms, and working out what changed and repainting it took 1 to 2 ms. Layout was the problem, at 17 to 155 ms, and almost all of it was one thing:

![Meter: about 95 percent of layout time per edit went to measuring every text width again](https://dotgui.org/blog/one-renderer/layout-share.svg)
*Before render 0.4.2, per edit.*

Render 0.4.2 remembers each text width it has measured, so an edit only measures what is new:

![Bar chart: per keystroke, render 0.4.1 took 27, 252 and 43 ms; render 0.4.2 took 4, 7 and 5 ms, all under the 16 ms frame budget](https://dotgui.org/blog/one-renderer/keystroke.svg)
*Per keystroke in WebAssembly, bundled Inter only. One frame at 60 fps is 16 ms.*

| File | 0.4.1 | 0.4.2 |
|---|---|---|
| Figma-style design tool | 27 ms | 4 ms |
| Event booking page | 252 ms | 7 ms |
| Music production DAW | 43 ms | 5 ms |

Before the change, the largest file could not keep up with typing; now every one of them fits in a frame with room to spare. The drawing is identical, and every test still passes.

#### Installing the toolchain

Dropping the HTML renderer also dropped what came with it: Puppeteer, a server-side DOM and a pan-and-zoom library. We installed each package fresh, old and new:

![Bar chart: install size fell from 57.1 to 6.8 MB for kit, 61.1 to 33.2 MB for the CLI, and 57.7 to 11.9 MB for embed](https://dotgui.org/blog/one-renderer/install-size.svg)
*node_modules after a fresh install with every dependency. Before, previews also needed Chrome: 2.2 GB more.*

| Package | Before | Now | Packages |
|---|---|---|---|
| `@dotgui/kit` | 57.1 MB | 6.8 MB | 45 → 8 |
| `@dotgui/cli` | 61.1 MB | 33.2 MB | 86 → 67 |
| `@dotgui/embed` | 57.7 MB | 11.9 MB | 46 → 9 |

And the biggest line is not in the chart: making a preview no longer needs Google Chrome installed at all, which on this machine is 2.2 GB.

#### What a web page downloads

This is the one place where the new renderer costs more, so it is worth being plain about it. The old embed drew with HTML in the page itself. The new one is a small page script plus the renderer, compiled to WebAssembly, and a bundled font for text the page cannot load:

![Stacked bar chart: embed 0.2 downloads a 95 KB script; embed 0.4 downloads a 23 KB script, a 1.7 MB WebAssembly renderer and a 352 KB font, 2.1 MB in total](https://dotgui.org/blog/one-renderer/download.svg)
*Compressed sizes. The renderer loads once, in a background worker, and the browser caches it.*

|  | Page script | Renderer | Font | Total |
|---|---|---|---|---|
| embed 0.2 | 95 KB | (HTML in the page) |  | 95 KB |
| embed 0.4 | 23 KB | 1.7 MB | 352 KB | 2.1 MB |

The first .gui a visitor sees costs about 2 MB more. In exchange the page's own script is four times smaller, the drawing happens in a worker instead of on the page's main thread, every embed on the page shares that one worker, and the file looks exactly as it does everywhere else. Making that first download smaller is next on our list.

### Why this matters for the format

Formats that outlived their first tool did it with a conformance story: a shared set of fixtures that every implementation must draw the same way. One renderer is the first step. It gives the fixtures a single meaning today, and it is the reference a second, independent renderer will be checked against tomorrow. The [roadmap guide](https://dotgui.org/guides/roadmap) is honest about that: the corpus is growing, and it is the most important work left before 1.0.

If you draw .gui files anywhere today, upgrade to `@dotgui/embed` 0.4 or `@dotgui/render` 0.4.2. The [changelog](https://dotgui.org/changelog#one-renderer) lists every package version.

---

## Taking .gui to World Usability Day in Munich

2026-11-12 · Jinson Johny · Ecosystem · https://dotgui.org/blog/world-usability-day-munich/

*In November I flew from Dubai to Munich to talk about .gui at World Usability Day. Here is how the day went, what I argued, and the questions a room of seasoned designers asked.*

On November 12 I was in Garching, just outside Munich, for [World Usability Day München](https://www.gupamuc.de/programm/#wud26-ai-format). It was a long way from Dubai for a thirty-minute slot in the afternoon track, and worth every kilometre.

![Jinson presenting on stage at World Usability Day München, with the talk's slides on the screen behind](https://dotgui.org/blog/world-usability-day-munich/on-stage.webp)
*On stage in Garching. Photo: [World Usability Day München](https://www.gupamuc.de)*

World Usability Day is about making what we design usable for the people who use it. This year's theme was *designing a sustainable future with ethical AI*, and it gave me the angle for my talk. We spend our careers asking whether our products are usable. I wanted to ask the same question about the tools designers work in, now that AI has joined them.

### The one idea

I opened with three questions for the room. If your design tool subscription ended tomorrow, could you still edit your designs? Can you open one design in more than one tool? Can an AI read and change your design without any setup?

Developers can say yes to all three, because their work lives in plain text, in languages every editor and every model understands. That is why AI landed in their tools first and so smoothly. Designers mostly can't, because their work lives inside whichever app they made it in. Developers learn a language; designers learn software.

Everything else in the talk followed from that: if design had a portable format of its own, the next AI tool would not have to be another place where your work gets stuck.

### Showing the experiment

Then I showed .gui, as an experiment rather than a product: one file, opened and changed in front of the room. A screen switching between light and dark from the same file. Components imported from a library into a new screen. An agent designing a screen by writing .gui directly.

I also shared how the experiment had found its first audience: a Reddit post that turned into [over a hundred hard questions](https://dotgui.org/blog/what-reddit-asked), and the comment that pushed me to build [gui.farm](https://gui.farm), a growing library of real screens that doubles as a test bed for the format.

### What the room asked

What I did not expect was how many people in the audience had lived through earlier formats. Several had been in this industry long enough to watch file formats rise and fade, and they came with sharp questions.

![A full room of attendees at World Usability Day München, watching a talk on the screens at the front](https://dotgui.org/blog/world-usability-day-munich/audience.webp)
*The main room at the Siemens Technology Center, Garching. Photo: [World Usability Day München](https://www.gupamuc.de)*

The first, and the most common: **how is this different from HTML?** HTML builds the page you ship. .gui describes an interface before it becomes anyone's code, so it can be previewed, edited and handed between tools and people, much like SVG does for graphics. ([.gui vs HTML](https://dotgui.org/guides/vs-html) has the longer answer.)

Someone asked whether **one file can hold more than one artboard**. It can, and I enjoyed telling that story, because it came straight out of testing: one screen per file wasn't enough for real work, so a [.gui package](https://dotgui.org/spec/package) now holds many screens that share one library.

A few people wanted **multiplayer and editing together**. My answer was that this belongs to the apps, not the format. .gui sits underneath; a tool can build live collaboration on top of it, the way Sketch built its own on top of an open file format.

The most practical question was **how do I start using it today?** Right now it is through an AI agent and the [CLI](https://dotgui.org/cli). For designers who want a visual app, that is the other half of what I'm building, and a .gui design app is on its way.

There was a question about **extensibility**: could people add their own plugins? Not yet, and it is something we are actively thinking about as a team. Whatever we do will go through the same public [RFC process](https://github.com/dotgui/core/tree/main/rfcs) as the rest of the format.

And from the design systems people in the room: **how would design systems work?** As libraries: tokens, styles and components shared across screens, described for the next person or agent, and linkable from another package. I wrote about that in [Libraries in .gui 0.4](https://dotgui.org/blog/libraries).

![Attendees talking at standing tables in the foyer during a break](https://dotgui.org/blog/world-usability-day-munich/break.webp)
*Between talks, in the foyer. Photo: [World Usability Day München](https://www.gupamuc.de)*

### What I took home

People were curious and genuinely excited about where this goes, and the veterans in the room shared how earlier formats evolved and what they wished those formats had done differently. That kind of advice is hard to get anywhere else.

I closed the talk with Richard Feynman's test for any idea, however beautiful: if it disagrees with experiment, it's wrong. .gui is a guess about what designing with AI should rest on. Munich was one more round of the experiment, and the room made the guess better.

Thank you to the German UPA Munich team for having me, and to everyone who came to the talk. If you were there and want to keep going, the [spec](https://dotgui.org/spec), the [guides](https://dotgui.org/guides) and [gui.farm](https://gui.farm) are the best places to start.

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

---

## What our first public launch on Reddit taught us

2026-08-01 · Jinson Johny · Launch, Ecosystem · https://dotgui.org/blog/what-reddit-asked/

*.gui went public with one post on r/SideProject. It became the subreddit's trending post of the day, and the hundred-odd comments that followed taught us more than months of building alone.*

For months, .gui was something I built in my own time, mostly out of sight. In late July I finally wrote a short post for [r/SideProject](https://www.reddit.com/r/SideProject/comments/1v4x9gk/i_built_an_open_file_format_for_user_interfaces/): an open file format for user interfaces, like SVG or PDF, sitting somewhere between an image and HTML. Easy to read, easy to generate, easy for AI to understand. I added a short video, a link to the website and the GitHub repo, and asked for feedback.

I expected a few polite comments. Instead it became the subreddit's trending post of the day, and it has since passed 126,000 views and 124 comments. Some were kind. Many were sceptical, and the sceptical ones were the most valuable thing that happened to the project that month.

### Lesson 1: explain the problem before the solution

The first wave of comments asked what .gui was *for*. Some asked why not just use HTML or CSS. Others could not see why anyone would add a step between an idea and a product. One person put it better than I had: I was offering a solution to a problem people did not know they had yet.

They were right. I had described the format, not the pain. Design work lives inside tools; AI is handed screenshots, code or a tool's private data; nothing in between is open, readable and easy to move. Without that story first, .gui just sounds like another framework.

**What changed:** within days we published [guides](https://dotgui.org/guides) that start from the problem: [what problem .gui solves](https://dotgui.org/guides/what-problem), [why it is not a runtime](https://dotgui.org/guides/not-a-runtime), and comparisons with [HTML](https://dotgui.org/guides/vs-html), [CSS](https://dotgui.org/guides/vs-css) and the rest.

### Lesson 2: "so, XAML?" means you need a better comparison

The single most repeated reply was some version of "isn't this just XAML?", with QML, GTK's `.ui` and the famous xkcd comic about competing standards close behind. Those are UI languages for running apps on one platform. .gui is meant to be the thing you exchange before an interface becomes any platform's code.

I had that distinction in my head but not on the page. **What changed:** a [.gui vs XAML and QML](https://dotgui.org/guides/vs-xaml) guide, and later a rule written into the format itself: [describe, don't run](https://github.com/dotgui/core/blob/main/rfcs/0045-describe-dont-run.md).

### Lesson 3: renderers, not syntax, decide what a format is

The most upvoted comment cut straight to the hardest decision in the project: does a .gui file store layout intent or absolute geometry? Store geometry and you have reinvented SVG. Store intent and iOS, Android and the web will each disagree with your layout model.

The same person followed up with the line I think about most: what decides this is renderers, not the spec. Formats that stayed at one reference implementation ended up as export targets. Another commenter went further. The syntax is the easy part; what kills every UI format is the lack of a *conformance corpus*, thousands of real cases that every implementation must handle the same way.

That reframed the whole project for me. A clean spec is not enough. The format is whatever its renderers agree on, tested against real files.

### Lesson 4: the ecosystem is the existential question

One short comment summed up the risk: the technical design is interesting, but the ecosystem question is the existential one. A format is only as real as the tools that read and write it. Nobody adopts a file nobody else can open.

So the work after Reddit was less about adding features and more about making the format *usable*: a CLI and an agent skill so AI tools can write .gui today, a browser embed, a Figma plugin in progress, and a growing library of real files.

### Lesson 5: a good landing page earns you the first read

A surprising number of comments were about the website. People liked the landing page, and some asked how it was made. (It started life as a .gui file, designed with AI, then turned into the site you are reading.) I have shipped side projects before that nobody looked at twice. This time the first impression bought the idea enough attention for people to argue with it, and that was the point.

### The kind ones mattered too

Between the hard questions were people who simply got it: comments about the name, about how rare an interesting post in that subreddit was, and one person who said they would follow along to see if it takes off. On a project built mostly alone, those carried a lot of weight.

### Update, December 2026

Four months on, almost every hard question from that thread turned into work:

- **Renderers:** a native renderer, written in Rust, became the [only renderer](https://dotgui.org/blog/one-renderer), so every tool draws a file the same way.
- **The conformance corpus:** [gui.farm](https://gui.farm) grew into a library of real screens across platforms that doubles as a test bed.
- **Intent over geometry:** semantic roles came first; since then, any component, token or style can carry a plain description of what it is for.
- **"Every team has its own components":** the 0.4 chapter added [libraries](https://dotgui.org/blog/libraries), so a design system travels with the file.
- **Interactivity:** in July the honest answer was "later". The next chapter of the format now starts on motion and connections between screens.

To everyone in that thread who pushed back: thank you. The format is better because you did.
