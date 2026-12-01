/**
 * Markdown → BlogPost, for the posts in content/blog/*.md.
 *
 * Deliberately small: it reads the subset of markdown a post needs and maps
 * it onto the same blocks the page renders (lib/blog-data.ts), so a post can
 * never contain something the page cannot draw. Anything unrecognised is an
 * error, not silently dropped.
 *
 *   --- frontmatter (YAML) ---
 *   ## Heading, ### Subheading
 *   Paragraph text with `code`, **strong**, *em* and [links](/spec).
 *   - list items
 *   > A pull quote
 *   > [!DO] A callout  (or [!DONT])
 *   ```lang title="label"        code block
 *   ```gui height=220 caption="…" live .gui drawing
 *   | table | rows |
 *   ![alt text](/blog/<slug>/photo.webp "Caption, credit")  a figure
 */
import { parse as parseYaml } from 'yaml'
import type { BlogBlock, BlogPost, BlogTag } from './blog-data'

const TAGS: BlogTag[] = ['launch', 'format', 'tools', 'ecosystem', 'decision']

export class BlogParseError extends Error {
  constructor(file: string, line: number, message: string) {
    super(`${file}:${line}: ${message}`)
  }
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Inline markdown → the small HTML subset the page renders with v-html. */
export function inline(src: string): string {
  const codes: string[] = []
  // Code spans first, so nothing inside them is touched.
  let s = src.replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(escapeHtml(c)) - 1}\u0000`)
  s = escapeHtml(s)
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, href) => `<a href="${href.replace(/"/g, '%22')}">${text}</a>`)
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  s = s.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>')
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[Number(i)]}</code>`)
}

/** `title="Hello world" height=220` → { title: 'Hello world', height: '220' } */
function fenceOptions(info: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const m of info.matchAll(/(\w+)=(?:"([^"]*)"|(\S+))/g)) out[m[1]] = m[2] ?? m[3]
  return out
}

export function parseBody(md: string, file = 'post.md', lineOffset = 0): BlogBlock[] {
  // Strip <!-- notes --> (kept for authors, never published), preserving
  // line count so error line numbers still point at the file.
  const lines = md.replace(/\r\n/g, '\n')
    .replace(/<!--[\s\S]*?-->/g, c => c.replace(/[^\n]/g, ''))
    .split('\n')
  const blocks: BlogBlock[] = []
  const fail = (i: number, msg: string): never => { throw new BlogParseError(file, i + 1 + lineOffset, msg) }
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }

    // Fenced code / live gui
    const fence = line.match(/^```(\S*)\s*(.*)$/)
    if (fence) {
      const [, lang, info] = fence
      const start = i
      const body: string[] = []
      i++
      while (i < lines.length && !lines[i].startsWith('```')) body.push(lines[i++])
      if (i >= lines.length) fail(start, 'code block is never closed')
      i++
      const opts = fenceOptions(info)
      const code = body.join('\n')
      if (lang === 'gui') {
        const height = opts.height ? Number(opts.height) : undefined
        if (height !== undefined && !Number.isFinite(height)) fail(start, `gui height must be a number, got "${opts.height}"`)
        blocks.push({ type: 'gui', code, ...(opts.caption ? { caption: opts.caption } : {}), ...(height ? { height } : {}) })
      } else {
        blocks.push({ type: 'code', lang: lang || 'txt', code, ...(opts.title ? { label: opts.title } : {}) })
      }
      continue
    }

    // Image on its own line: ![alt](src "caption")
    const img = line.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)\s*$/)
    if (img) {
      const [, alt, src, caption] = img
      if (!alt.trim()) fail(i, 'an image needs alt text: ![what it shows](…)')
      if (!/^(\/|https:\/\/)/.test(src)) fail(i, `image src must start with / (a file in public/) or https://, got "${src}"`)
      blocks.push({ type: 'image', src, alt: alt.trim(), ...(caption ? { caption: inline(caption) } : {}) })
      i++
      continue
    }

    // Heading (only ## inside a post; the title is the page's h1)
    const h = line.match(/^(#{1,6})\s+(.*)$/)
    if (h) {
      if (h[1] !== '##' && h[1] !== '###') fail(i, `use "##" for sections and "###" for subsections (got "${h[1]}"); the title comes from frontmatter`)
      blocks.push({ type: h[1] === '##' ? 'h2' : 'h3', text: h[2].trim() })
      i++
      continue
    }

    // Quote or callout
    if (line.startsWith('>')) {
      const body: string[] = []
      while (i < lines.length && lines[i].startsWith('>')) body.push(lines[i++].replace(/^>\s?/, ''))
      const text = body.join(' ').trim()
      const callout = text.match(/^\[!(DO|DONT)\]\s*(.*)$/i)
      if (callout) blocks.push({ type: 'callout', tone: callout[1].toUpperCase() === 'DO' ? 'do' : 'dont', text: inline(callout[2]) })
      else blocks.push({ type: 'quote', text: inline(text) })
      continue
    }

    // List (continuation lines are indented)
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && (/^[-*]\s+/.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
        if (/^[-*]\s+/.test(lines[i])) items.push(lines[i].replace(/^[-*]\s+/, ''))
        else items[items.length - 1] += ' ' + lines[i].trim()
        i++
      }
      blocks.push({ type: 'list', items: items.map(inline) })
      continue
    }

    // Table
    if (line.trim().startsWith('|')) {
      const rows: string[][] = []
      const start = i
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const cells = lines[i].trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim())
        if (!cells.every(c => /^:?-{3,}:?$/.test(c))) rows.push(cells)
        i++
      }
      if (rows.length < 2) fail(start, 'a table needs a header row and at least one body row')
      const [head, ...body] = rows
      blocks.push({ type: 'table', head, rows: body.map(r => r.map(inline)) })
      continue
    }

    // Paragraph: consecutive plain lines
    const para: string[] = []
    while (i < lines.length && lines[i].trim() && !/^(```|#{1,6}\s|>|[-*]\s+|\s*\||!\[)/.test(lines[i])) para.push(lines[i++].trim())
    blocks.push({ type: 'p', text: inline(para.join(' ')) })
  }
  return blocks
}

const isoDate = (v: unknown) => {
  if (v instanceof Date) return v.toISOString().slice(0, 10)
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null
}

/** One markdown file → one post. The slug is the filename; `draft: true` in frontmatter keeps it off the site. */
export function parsePost(file: string, source: string): BlogPost & { draft: boolean } {
  const slug = file.replace(/^.*\//, '').replace(/\.md$/, '')
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new BlogParseError(file, 1, `filename must be a lowercase slug like "one-renderer.md"`)
  const m = source.match(/^---\n([\s\S]*?)\n---\n?/)
  if (!m) throw new BlogParseError(file, 1, 'missing frontmatter (--- … ---) at the top')
  const meta = (parseYaml(m[1]) ?? {}) as Record<string, unknown>
  const need = (k: string) => {
    if (typeof meta[k] !== 'string' || !(meta[k] as string).trim()) throw new BlogParseError(file, 1, `frontmatter needs "${k}"`)
    return (meta[k] as string).trim()
  }
  const date = isoDate(meta.date)
  if (!date) throw new BlogParseError(file, 1, 'frontmatter needs "date" as YYYY-MM-DD')
  const updated = meta.updated === undefined ? undefined : isoDate(meta.updated)
  if (updated === null) throw new BlogParseError(file, 1, '"updated" must be YYYY-MM-DD')
  const tags = (meta.tags ?? []) as unknown[]
  if (!Array.isArray(tags) || !tags.every(t => TAGS.includes(t as BlogTag))) {
    throw new BlogParseError(file, 1, `"tags" must be a list of: ${TAGS.join(', ')}`)
  }
  const changelog = (meta.changelog ?? []) as unknown[]
  if (!Array.isArray(changelog) || !changelog.every(c => typeof c === 'string')) throw new BlogParseError(file, 1, '"changelog" must be a list of changelog entry ids')

  const offset = m[0].split('\n').length - 1
  return {
    slug,
    title: need('title'),
    dek: need('dek'),
    date,
    ...(updated ? { updated } : {}),
    author: typeof meta.author === 'string' ? meta.author : 'The dotgui team',
    tags: tags as BlogTag[],
    ...(changelog.length ? { changelog: changelog as string[] } : {}),
    seoDescription: typeof meta.description === 'string' ? meta.description : need('dek'),
    body: parseBody(source.slice(m[0].length), file, offset),
    draft: meta.draft === true
  }
}
