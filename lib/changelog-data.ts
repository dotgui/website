/**
 * Hand-authored content for /changelog.
 *
 * One entry per shipped change, newest first. Each entry is a short factual
 * record: what shipped, which versions, which RFCs. Longer stories (launches,
 * the why behind a decision) belong in a future blog, which links back here.
 *
 * Derived from this file: the /changelog page, sitemap lastmod, llms.txt and
 * llms-full.txt sections, and the RSS feed at /changelog.xml
 * (scripts/gen-changelog-feed.ts). Adding an entry is one object prepended
 * to `changelogEntries`; nothing else needs a manual edit.
 *
 * `text` and `items` may contain inline <code>/<strong>/<a>, rendered with
 * v-html. House style: no em/en dashes in prose.
 */

export type ChangelogArea = 'format' | 'kit' | 'render' | 'cli' | 'embed' | 'farm' | 'site'

export interface ChangelogLink { label: string; href: string }

export interface ChangelogEntry {
  /** URL anchor, stable forever once published. */
  id: string
  /** ISO date the change shipped. */
  date: string
  title: string
  areas: ChangelogArea[]
  /** Package or format versions this entry shipped, e.g. "@dotgui/cli 0.5.0". */
  versions: string[]
  summary: string
  items: string[]
  links?: ChangelogLink[]
}

export const changelogAreaLabels: Record<ChangelogArea, string> = {
  format: 'Format',
  kit: 'Kit',
  render: 'Renderer',
  cli: 'CLI',
  embed: 'Embed',
  farm: 'gui.farm',
  site: 'Website'
}

const RFC = (n: string) => `https://github.com/dotgui/core/blob/main/rfcs/${n}`

export const changelogEntries: ChangelogEntry[] = [
  {
    id: 'site-december',
    date: '2026-12-01',
    title: 'dotgui.org: examples move to gui.farm, one renderer, a Tools menu',
    areas: ['site', 'farm'],
    versions: [],
    summary: 'The website catches up with five months of format and tooling work.',
    items: [
      'Examples now live on <a href="https://gui.farm">gui.farm</a>, a larger library of .gui screens. Every old /examples link redirects to the same design there.',
      'The playground and every embedded file draw with <code>@dotgui/render</code>, the native renderer, so they match the CLI and agent previews.',
      'The spec reference is current with 0.4.4: <a href="/spec/package">multi-document packages and standalone .guix</a>, <a href="/spec/library">libraries</a>, <a href="/spec/slot">slots</a>, <a href="/spec/prop">typed props</a> and <a href="/spec/instance">instances</a>.',
      'The CLI page covers the 0.5 look and edit commands; the kit pages add <a href="/kit/edit">/edit</a> and <a href="/kit/diff">/diff</a>.',
      'CLI, Kit, Embed and the Figma plugin are grouped under a Tools menu.'
    ],
    links: [{ label: 'gui.farm', href: 'https://gui.farm' }, { label: 'Spec', href: '/spec' }]
  },
  {
    id: 'cli-0-5-look-and-edit',
    date: '2026-11-29',
    title: 'CLI 0.5: look and edit in small steps',
    areas: ['cli', 'kit'],
    versions: ['@dotgui/cli 0.5.0', '@dotgui/kit 0.4.2'],
    summary: 'The CLI can now read and change one layer at a time, so an agent (or a person) edits a design without rewriting the whole file.',
    items: [
      '<strong>Look:</strong> <code>gui outline</code>, <code>find</code>, <code>inspect</code>, <code>show</code>, <code>map</code> and <code>context</code> answer "what is here" with short handles like <code>2.1</code> instead of the full markup.',
      '<strong>Edit:</strong> <code>gui set</code>, <code>text</code>, <code>insert</code>, <code>replace</code>, <code>delete</code>, <code>duplicate</code>, <code>move</code>, <code>wrap</code> and <code>unwrap</code> change layers in place; <code>gui apply</code> runs several edits as one all-or-nothing batch.',
      '<strong>Refactor:</strong> <code>gui tokenize</code> turns a raw value into a token everywhere, <code>gui rename</code> renames a token, style or component with every use, and <code>gui componentize</code> turns layers into a component.',
      '<strong>What changed:</strong> <code>gui diff</code> summarises a change in a few lines ("Card: radius 8→12"), with <code>--raw</code> for the line diff; <code>gui undo</code> puts back the last edit on a folder.',
      'The separate <code>gx</code> tool is merged into <code>gui</code>, so there is one command to learn.',
      '<code>@dotgui/kit/edit</code> and <code>@dotgui/kit/diff</code> expose the same layer, token and diff operations as library calls.'
    ],
    links: [{ label: 'CLI docs', href: '/cli' }]
  },
  {
    id: 'render-0-4-2-text',
    date: '2026-11-27',
    title: 'Renderer 0.4.2: faster text',
    areas: ['render'],
    versions: ['@dotgui/render 0.4.2'],
    summary: 'Text widths are measured once per layout instead of on every pass, which makes text-heavy screens noticeably faster to draw and to edit live.',
    items: [
      'Text measurement is cached across layout passes.',
      'The renderer can report the lines a text layer wraps into, so tools can check for clipped or overflowing copy.'
    ]
  },
  {
    id: 'one-renderer',
    date: '2026-11-23',
    title: 'One renderer everywhere',
    areas: ['render', 'kit', 'cli', 'embed'],
    versions: ['@dotgui/render 0.4.0', '@dotgui/kit 0.4.1', '@dotgui/embed 0.4.0', '@dotgui/cli 0.4.0'],
    summary: 'Every tool now draws .gui files with the same native renderer, so a file looks identical in the CLI, on a website and in an agent\'s preview.',
    items: [
      '<code>@dotgui/render</code> is published: the native renderer, compiled to WebAssembly, with a <code>&lt;gui-canvas&gt;</code> element.',
      'The old HTML renderer is deleted from the kit. There is one implementation of how a .gui file looks, not two that drift apart.',
      '<code>&lt;gui-embed&gt;</code> now draws through <code>&lt;gui-canvas&gt;</code>.',
      '<code>gui render</code> rasterises with the native renderer.',
      '<code>gui lint</code> reads spec 0.4.4 and checks a screen against its library, so tokens and components defined in <code>library.guix</code> count as defined.'
    ],
    links: [{ label: 'Embed docs', href: '/embed' }, { label: 'Kit docs', href: '/kit' }]
  },
  {
    id: 'format-0-4-libraries',
    date: '2026-10-29',
    title: 'Format 0.4: libraries',
    areas: ['format', 'kit', 'render'],
    versions: ['spec 0.4.1 to 0.4.4', '@dotgui/kit 0.4.0'],
    summary: 'The 0.4 chapter is about design systems: a .gui package can be a folder, carry a library directory, describe its components, and link to a library that lives in another package.',
    items: [
      '<strong>0.4.1, folder-form packages:</strong> a <code>.gui</code> can be a plain folder as well as a zip, so it diffs and merges cleanly in git.',
      '<strong>0.4.2, the library directory:</strong> tokens, styles and components can be split across files in a <code>library/</code> folder.',
      '<strong>0.4.3, description and template:</strong> library items can say what they are for and offer a starting template, so an agent picks the right component.',
      '<strong>0.4.4, linked libraries:</strong> a screen can use a library from another package, the way a product file uses a shared design system.'
    ],
    links: [
      { label: 'RFC-0054', href: RFC('0054-folder-form-packages.md') },
      { label: 'RFC-0055', href: RFC('0055-library-directory.md') },
      { label: 'RFC-0057', href: RFC('0057-describing-library-items.md') },
      { label: 'RFC-0056', href: RFC('0056-linked-libraries.md') }
    ]
  },
  {
    id: 'format-0-3-point-releases',
    date: '2026-10-28',
    title: 'Format 0.3.1 to 0.3.11: one decision per release',
    areas: ['format', 'kit', 'render'],
    versions: ['spec 0.3.1 to 0.3.11'],
    summary: 'The 0.3 chapter shipped as eleven point releases, one accepted RFC each, so what a file can contain is traceable to a single decision. A file declares its full point version and a reader that is too old refuses it honestly.',
    items: [
      '<strong>0.3.1</strong> the complete paint model (RFC-0024).',
      '<strong>0.3.2</strong> multi-document packages: several screens sharing one <code>library.guix</code> (RFC-0042).',
      '<strong>0.3.3</strong> standalone <code>.guix</code> files as a distribution form; <code>data:</code> URIs are not allowed (RFC-0043).',
      '<strong>0.3.4</strong> slots: components that take content (RFC-0044).',
      '<strong>0.3.5</strong> typed component props, including props bound to <code>w</code>, <code>h</code>, <code>x</code> and <code>y</code> (RFC-0034).',
      '<strong>0.3.6</strong> <code>platform</code> and <code>source</code> on <code>&lt;gui&gt;</code> (RFC-0036).',
      '<strong>0.3.7</strong> <code>id</code> and opt-in <code>source-id</code> on any node, and path targets for props (RFC-0046).',
      '<strong>0.3.8</strong> <code>detached-from</code>, recording which component a detached layer came from (RFC-0035).',
      '<strong>0.3.9</strong> <code>rgb</code>, <code>rgba</code> and <code>oklch</code> colours, and dimension rules (RFC-0033).',
      '<strong>0.3.10</strong> <code>fill</code> colours text; borders can be outlines (RFC-0022).',
      '<strong>0.3.11</strong> <code>clip</code>, <code>clip-path</code> shapes and <code>mask-src</code> on containers (RFC-0028).'
    ],
    links: [{ label: 'RFC index', href: 'https://github.com/dotgui/core/tree/main/rfcs' }]
  },
  {
    id: 'rfcs-0-5-drafts',
    date: '2026-10-19',
    title: 'Drafts for 0.5: describe, don\'t run',
    areas: ['format'],
    versions: [],
    summary: 'A batch of draft RFCs sets the direction for 0.5: .gui describes how an interface looks, moves and connects, and stops short of becoming a runtime.',
    items: [
      'RFC-0045 <strong>describe, don\'t run</strong>: what .gui is for, and where it stops.',
      'RFC-0048 <strong>motion</strong>: how a design moves, written as a spec rather than code.',
      'RFC-0049 <strong>connections</strong>: which element leads where.',
      'RFC-0050 <strong>screen and scroll</strong>: screen size, scrolling regions and pinned edges.',
      'RFC-0051 images with a source, RFC-0052 variant overrides, RFC-0053 a literal <code>$</code> for prices in text.',
      'RFC-0047, declared variant axes, was <strong>rejected</strong> and the reasoning is kept in the log.'
    ],
    links: [
      { label: 'RFC-0045', href: RFC('0045-describe-dont-run.md') },
      { label: 'RFC-0048', href: RFC('0048-motion.md') },
      { label: 'RFC-0049', href: RFC('0049-connections.md') }
    ]
  },
  {
    id: 'native-renderer',
    date: '2026-08-21',
    title: 'A native renderer, written in Rust',
    areas: ['render'],
    versions: [],
    summary: 'Work started on a native renderer with its own parser, layout and scene engines, built for pixel fidelity rather than approximating .gui through HTML and CSS.',
    items: [
      'Outlines, corner smoothing and the shadow shorthand.',
      'Blend modes, isolation, filters, <code>z-index</code> and effect styles.',
      '<code>clip-path</code>, image masks, mask children and fill styles.',
      'Transforms, <code>aspect-ratio</code>, font axes, image placement and <code>href</code>.',
      'Line-breaking control, text spacing, list markers, vertical alignment and baseline shift.'
    ]
  },
  {
    id: 'gui-farm',
    date: '2026-08-15',
    title: 'gui.farm: a library of real .gui files',
    areas: ['farm'],
    versions: [],
    summary: '<a href="https://gui.farm">gui.farm</a> collects .gui screens by platform, colour and role, so people and agents can learn the format from real files.',
    items: [
      'Browse by platform, colour taxonomy and UI role, with search.',
      'Every screen has a raw <code>design.guix</code> URL that returns plain-text markup, with CORS enabled for tools.',
      'A contributor workflow: submissions go to a human review queue before they are published.'
    ],
    links: [{ label: 'gui.farm', href: 'https://gui.farm' }]
  },
  {
    id: 'site-examples',
    date: '2026-07-23',
    title: 'Examples library on dotgui.org',
    areas: ['site'],
    versions: [],
    summary: 'dotgui.org gained a browsable examples gallery: every example renders live and shows its full source, with a raw URL agents can read directly.',
    items: [
      'Each example page has a <code>/raw</code> route that returns the markup as plain text.',
      'The homepage shows a moving grid of real examples instead of static images.'
    ],
    links: [{ label: 'Now on gui.farm', href: 'https://gui.farm' }]
  },
  {
    id: 'site-guides',
    date: '2026-07-10',
    title: 'Guides',
    areas: ['site'],
    versions: [],
    summary: 'Comparisons and best practices for people evaluating .gui and for agents in the middle of a task.',
    items: [
      'Comparisons with CSS, HTML, Figma, screenshots and SVG.',
      'Best practices for spacing, structure and prompting an agent to write a well-scored file.',
      'Every guide is also in <a href="/llms-full.txt">llms-full.txt</a>.'
    ],
    links: [{ label: 'Guides', href: '/guides' }]
  },
  {
    id: 'site-v3',
    date: '2026-07-05',
    title: 'New dotgui.org',
    areas: ['site'],
    versions: [],
    summary: 'A rebuilt website with a new visual theme, a spec reference generated from the format repo, and machine-readable docs.',
    items: [
      'The spec reference is generated from <code>core/spec/spec.json</code>, so it cannot drift from the format.',
      '<a href="/llms.txt">llms.txt</a> and <a href="/llms-full.txt">llms-full.txt</a> give agents the whole spec and toolchain docs in one fetch.',
      'FAQ moved to its own page.'
    ]
  },
  {
    id: 'npm-0-2',
    date: '2026-07-04',
    title: 'The toolchain on npm',
    areas: ['kit', 'cli', 'embed'],
    versions: ['@dotgui/kit 0.2.1', '@dotgui/cli 0.2.1', '@dotgui/embed 0.2.0'],
    summary: 'The first public packages: the reference engine, the command-line tool and the browser embed.',
    items: [
      '<code>@dotgui/kit</code>: parser, validator, renderer and quality scorer in one deterministic, AI-free package.',
      '<code>@dotgui/cli</code>: read, write, lint, render and package .gui files; <code>gui setup</code> installs the dotgui skill into AI agents.',
      '<code>@dotgui/embed</code>: render .gui files on any website with one script tag.'
    ],
    links: [{ label: 'CLI', href: '/cli' }, { label: 'Kit', href: '/kit' }, { label: 'Embed', href: '/embed' }]
  }
]

/** Most recent entry date, used as the page and feed freshness date. */
export const changelogUpdated = changelogEntries.reduce((max, e) => (e.date > max ? e.date : max), '')

/** Entries grouped by "Month YYYY", newest first, for the page and side nav. */
export function changelogByMonth() {
  const groups: { key: string; label: string; items: ChangelogEntry[] }[] = []
  for (const e of changelogEntries) {
    const key = e.date.slice(0, 7)
    let g = groups.find(x => x.key === key)
    if (!g) {
      const d = new Date(`${e.date}T00:00:00Z`)
      g = { key, label: d.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }), items: [] }
      groups.push(g)
    }
    g.items.push(e)
  }
  return groups
}

export function formatChangelogDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

/** Strip inline HTML for feeds and plain-text surfaces. */
export function stripHtml(s: string) {
  return s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
}
