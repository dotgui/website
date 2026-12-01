/**
 * Build the blog from content/blog/*.md:
 *   lib/blog.json    the parsed posts the pages import (committed, like spec.json)
 *   public/blog.xml  RSS 2.0, full text
 *   public/blog.md   every post as plain markdown, for agents
 *
 * Fails loudly on a malformed post, an unknown changelog id, or a ```gui block
 * that @dotgui/kit/validate rejects, so a broken post never reaches the site.
 *
 * Run: bun run gen:blog            (published posts)
 *      bun run gen:blog --drafts  (drafts too, to preview locally; never commit)
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validate } from '@dotgui/kit/validate'
import { blogTagLabels, type BlogBlock, type BlogPost } from '../lib/blog-data'
import { parsePost } from '../lib/blog-markdown'
import { changelogEntries } from '../lib/changelog-data'
import { SITE_URL, canonicalUrl } from '../utils/site-url'

const here = dirname(fileURLToPath(import.meta.url))
const contentDir = join(here, '../content/blog')

const problems: string[] = []
const parsed = readdirSync(contentDir)
  .filter(f => f.endsWith('.md') && !f.startsWith('_'))
  .map(f => parsePost(`content/blog/${f}`, readFileSync(join(contentDir, f), 'utf8')))

for (const p of parsed) {
  for (const id of p.changelog ?? []) {
    if (!changelogEntries.some(e => e.id === id)) problems.push(`content/blog/${p.slug}.md: unknown changelog id "${id}"`)
  }
  p.body.forEach((b, i) => {
    if (b.type === 'image' && b.src.startsWith('/') && !existsSync(join(here, '../public', b.src))) {
      problems.push(`content/blog/${p.slug}.md: image ${b.src} not found in public/`)
    }
    if (b.type !== 'gui') return
    const result = validate(b.code) as { valid: boolean; errors: { message?: string }[] }
    if (!result.valid) problems.push(`content/blog/${p.slug}.md: gui block ${i + 1} is not valid .gui: ${result.errors.map(e => e.message ?? JSON.stringify(e)).join('; ')}`)
  })
}
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}

// `bun run gen:blog --drafts` includes drafts, for previewing in `nuxt dev`.
// The pre-commit hook always regenerates without them, so a draft never ships.
const withDrafts = process.argv.includes('--drafts')
const drafts = parsed.filter(p => p.draft && !withDrafts).map(p => p.slug)
const blogPosts: BlogPost[] = parsed
  .filter(p => withDrafts || !p.draft)
  .map(({ draft: _draft, ...post }) => post)
  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.slug.localeCompare(b.slug)))

writeFileSync(join(here, '../lib/blog.json'), JSON.stringify(blogPosts, null, 2) + '\n')
const abs = (href: string) => (href.startsWith('http') ? href : `${SITE_URL}${href}`)
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// Inline HTML → markdown (code, strong, em, links); anything else stripped.
function md(s: string) {
  return s
    .replace(/<code>(.*?)<\/code>/g, (_, c) => '`' + c + '`')
    .replace(/<strong>(.*?)<\/strong>/g, '**$1**')
    .replace(/<em>(.*?)<\/em>/g, '*$1*')
    .replace(/<a href="([^"]+)">(.*?)<\/a>/g, (_, h, t) => `[${t}](${abs(h)})`)
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
}

function blockMd(b: BlogBlock): string {
  switch (b.type) {
    case 'p': return md(b.text)
    case 'h2': return `## ${b.text}`
    case 'h3': return `### ${b.text}`
    case 'list': return b.items.map(i => `- ${md(i)}`).join('\n')
    case 'quote': return `> ${md(b.text)}`
    case 'callout': return `> **${b.tone === 'do' ? 'Do' : "Don't"}:** ${md(b.text)}`
    case 'code': return '```' + b.lang + '\n' + b.code + '\n```'
    case 'gui': return (b.caption ? `${b.caption}\n\n` : '') + '```xml\n' + b.code + '\n```'
    case 'image': return `![${b.alt}](${abs(b.src)})` + (b.caption ? `\n*${md(b.caption)}*` : '')
    case 'table': return [`| ${b.head.join(' | ')} |`, `|${b.head.map(() => '---').join('|')}|`, ...b.rows.map(r => `| ${r.map(md).join(' | ')} |`)].join('\n')
  }
}

function blockHtml(b: BlogBlock): string {
  const fix = (s: string) => s.replace(/href="\//g, `href="${SITE_URL}/`)
  switch (b.type) {
    case 'p': return `<p>${fix(b.text)}</p>`
    case 'h2': return `<h2>${esc(b.text)}</h2>`
    case 'h3': return `<h3>${esc(b.text)}</h3>`
    case 'list': return `<ul>${b.items.map(i => `<li>${fix(i)}</li>`).join('')}</ul>`
    case 'quote': return `<blockquote>${fix(b.text)}</blockquote>`
    case 'callout': return `<p><strong>${b.tone === 'do' ? 'Do' : "Don't"}:</strong> ${fix(b.text)}</p>`
    case 'code': return `<pre><code>${esc(b.code)}</code></pre>`
    case 'gui': return `${b.caption ? `<p>${esc(b.caption)}</p>` : ''}<pre><code>${esc(b.code)}</code></pre>`
    case 'image': return `<figure><img src="${abs(b.src)}" alt="${esc(b.alt)}" />${b.caption ? `<figcaption>${fix(b.caption)}</figcaption>` : ''}</figure>`
    case 'table': return `<table><tr>${b.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${b.rows.map(r => `<tr>${r.map(c => `<td>${fix(c)}</td>`).join('')}</tr>`).join('')}</table>`
  }
}

function postMd(p: BlogPost) {
  return [
    `## ${p.title}`,
    '',
    `${p.date} · ${p.author} · ${p.tags.map(t => blogTagLabels[t]).join(', ')} · ${canonicalUrl(`/blog/${p.slug}`)}`,
    '',
    `*${p.dek}*`,
    '',
    p.body.map(blockMd).join('\n\n').replace(/^(##+) /gm, '#$1 '),
    ''
  ].join('\n')
}

const blogMd = [
  '# .gui blog',
  '',
  `> The story behind the .gui format, newest first. Page: ${canonicalUrl('/blog')} · What shipped: ${SITE_URL}/changelog.md`,
  '',
  blogPosts.map(postMd).join('\n---\n\n')
].join('\n')

const rfc822 = (d: string) => new Date(`${d}T12:00:00Z`).toUTCString()

const rss = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
  '<channel>',
  '  <title>.gui blog</title>',
  `  <link>${canonicalUrl('/blog')}</link>`,
  '  <description>Launches, decisions and the people building on the .gui format.</description>',
  '  <language>en</language>',
  `  <atom:link href="${SITE_URL}/blog.xml" rel="self" type="application/rss+xml" />`,
  ...(blogPosts.length ? [`  <lastBuildDate>${rfc822(blogPosts[0].updated ?? blogPosts[0].date)}</lastBuildDate>`] : []),
  ...blogPosts.map(p =>
    [
      '  <item>',
      `    <title>${esc(p.title)}</title>`,
      `    <link>${canonicalUrl(`/blog/${p.slug}`)}</link>`,
      `    <guid isPermaLink="true">${canonicalUrl(`/blog/${p.slug}`)}</guid>`,
      `    <pubDate>${rfc822(p.date)}</pubDate>`,
      ...p.tags.map(t => `    <category>${blogTagLabels[t]}</category>`),
      `    <description>${esc(`<p><em>${esc(p.dek)}</em></p>` + p.body.map(blockHtml).join(''))}</description>`,
      '  </item>'
    ].join('\n')
  ),
  '</channel>',
  '</rss>',
  ''
].join('\n')

writeFileSync(join(here, '../public/blog.md'), blogMd)
writeFileSync(join(here, '../public/blog.xml'), rss)
console.log(`wrote lib/blog.json, blog.md, blog.xml (${blogPosts.length} posts${drafts.length ? `, skipped drafts: ${drafts.join(', ')}` : ''})`)
