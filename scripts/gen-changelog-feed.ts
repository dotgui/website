/**
 * Generate public/changelog.xml (RSS 2.0) and public/changelog.md (plain
 * markdown for agents) from lib/changelog-data.ts.
 *
 * Run: bun run gen:changelog
 */
import { writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { changelogEntries, changelogAreaLabels, stripHtml, type ChangelogEntry } from '../lib/changelog-data'
import { SITE_URL, canonicalUrl } from '../utils/site-url'

const here = dirname(fileURLToPath(import.meta.url))
const pageUrl = canonicalUrl('/changelog')

const abs = (href: string) => (href.startsWith('http') ? href : `${SITE_URL}${href}`)
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// Inline HTML → markdown (code, strong, links); everything else stripped.
function toMd(s: string) {
  return stripHtml(
    s
      .replace(/<code>(.*?)<\/code>/g, (_, c) => '`' + c.replace(/&lt;/g, '<').replace(/&gt;/g, '>') + '`')
      .replace(/<strong>(.*?)<\/strong>/g, '**$1**')
      .replace(/<a href="([^"]+)">(.*?)<\/a>/g, (_, h, t) => `[${t}](${abs(h)})`)
  )
}

function entryMd(e: ChangelogEntry) {
  return [
    `## ${e.title}`,
    '',
    `${e.date} · ${e.areas.map(a => changelogAreaLabels[a]).join(', ')}${e.versions.length ? ` · ${e.versions.join(', ')}` : ''}`,
    '',
    toMd(e.summary),
    '',
    ...e.items.map(i => `- ${toMd(i)}`),
    ...(e.links?.length ? ['', e.links.map(l => `[${l.label}](${abs(l.href)})`).join(' · ')] : []),
    ''
  ].join('\n')
}

const md = [
  '# .gui changelog',
  '',
  `> What shipped in the .gui format and its tools, newest first. Page: ${pageUrl}`,
  '',
  ...changelogEntries.map(entryMd)
].join('\n')

const rfc822 = (d: string) => new Date(`${d}T12:00:00Z`).toUTCString()

function entryHtml(e: ChangelogEntry) {
  const versions = e.versions.length ? `<p><code>${e.versions.join('</code> <code>')}</code></p>` : ''
  const links = e.links?.length ? `<p>${e.links.map(l => `<a href="${abs(l.href)}">${l.label}</a>`).join(' · ')}</p>` : ''
  const body = `${versions}<p>${e.summary}</p><ul>${e.items.map(i => `<li>${i}</li>`).join('')}</ul>${links}`
  return body.replace(/href="\//g, `href="${SITE_URL}/`)
}

const rss = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
  '<channel>',
  '  <title>.gui changelog</title>',
  `  <link>${pageUrl}</link>`,
  '  <description>What shipped in the .gui format and its tools.</description>',
  '  <language>en</language>',
  `  <atom:link href="${SITE_URL}/changelog.xml" rel="self" type="application/rss+xml" />`,
  `  <lastBuildDate>${rfc822(changelogEntries[0].date)}</lastBuildDate>`,
  ...changelogEntries.map(e =>
    [
      '  <item>',
      `    <title>${esc(e.title)}</title>`,
      `    <link>${pageUrl}#${e.id}</link>`,
      `    <guid isPermaLink="true">${pageUrl}#${e.id}</guid>`,
      `    <pubDate>${rfc822(e.date)}</pubDate>`,
      ...e.areas.map(a => `    <category>${changelogAreaLabels[a]}</category>`),
      `    <description>${esc(entryHtml(e))}</description>`,
      '  </item>'
    ].join('\n')
  ),
  '</channel>',
  '</rss>',
  ''
].join('\n')

writeFileSync(join(here, '../public/changelog.md'), md)
writeFileSync(join(here, '../public/changelog.xml'), rss)
console.log(`wrote changelog.md + changelog.xml (${changelogEntries.length} entries)`)
