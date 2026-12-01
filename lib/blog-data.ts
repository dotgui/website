/**
 * The blog's types and helpers. Posts themselves are markdown files in
 * content/blog/<slug>.md; `bun run gen:blog` parses them (lib/blog-markdown.ts)
 * into lib/blog.json, which this module imports, and writes /blog.xml and
 * /blog.md. The pre-commit hook regenerates them, and `nuxt dev` does too
 * whenever a post changes.
 *
 * The blog is for the story behind a change: launches, the reasoning behind a
 * decision, new tools and new people building on .gui. Short factual records
 * of what shipped belong in the changelog (lib/changelog-data.ts); a post links
 * to the changelog entries it explains with `changelog:` in its frontmatter.
 */
import type { GuideBlock } from './guides-data'

/** Everything a guide can hold, plus a live .gui drawing and a pull quote. */
export type BlogBlock =
  | GuideBlock
  | { type: 'gui'; code: string; caption?: string; height?: number }
  | { type: 'quote'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'image'; src: string; alt: string; caption?: string }

export type BlogTag = 'launch' | 'format' | 'tools' | 'ecosystem' | 'decision'

export interface BlogPost {
  slug: string
  title: string
  dek: string
  date: string
  updated?: string
  author: string
  tags: BlogTag[]
  /** Changelog entry ids this post explains. */
  changelog?: string[]
  seoDescription: string
  body: BlogBlock[]
}

export const blogTagLabels: Record<BlogTag, string> = {
  launch: 'Launch',
  format: 'Format',
  tools: 'Tools',
  ecosystem: 'Ecosystem',
  decision: 'Decision'
}

import posts from './blog.json'

/** Published posts, newest first. */
export const blogPosts = posts as BlogPost[]

export const blogSlugs = blogPosts.map(p => p.slug)

export function getBlogPost(slug: string): BlogPost | undefined {
  return blogPosts.find(p => p.slug === slug)
}

/** Most recent post or update date, the blog's freshness date. */
export const blogUpdated = blogPosts.reduce((max, p) => {
  const d = p.updated && p.updated > p.date ? p.updated : p.date
  return d > max ? d : max
}, '')

export function formatBlogDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

/** Rough reading time, in minutes, from the text of a post. */
export function readingMinutes(post: BlogPost) {
  const words = post.body
    .map(b => ('text' in b ? b.text : 'items' in b ? b.items.join(' ') : ''))
    .join(' ')
    .replace(/<[^>]+>/g, '')
    .split(/\s+/).length
  return Math.max(1, Math.round(words / 220))
}
