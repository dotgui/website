/**
 * Release banner logic. scripts/gen-release.ts runs twice a day (GitHub
 * Actions), reads the newest GitHub Release across the dotgui repos and saves
 * it to public/release.json; components/ReleaseBanner.vue shows it. Publishing
 * a Release on GitHub is all it takes to announce it here: no site edit, no
 * AI. The banner text is the Release's title and the first sentence of its
 * notes.
 */

/** Repos whose Releases are announced. Order does not matter. */
export const RELEASE_REPOS = ['core', 'kit', 'render', 'cli', 'embed'] as const

/** A Release older than this is not announced, so nobody meets a stale one. */
export const MAX_AGE_DAYS = 30

export interface Announcement {
  /** Stable id for dismissal: one Release, one id. */
  id: string
  title: string
  summary: string
  url: string
  publishedAt: string
}

interface GitHubRelease {
  name: string | null
  tag_name: string
  body: string | null
  html_url: string
  published_at: string | null
  draft?: boolean
  prerelease?: boolean
}

/**
 * The first sentence of a Release's notes, as plain text: markdown links,
 * emphasis, code and headings removed; at most `max` characters.
 */
export function summarize(body: string | null | undefined, max = 140): string {
  if (!body) return ''
  const firstBlock = body
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map(b => b.trim())
    .find(b => b && !/^(#{1,6}\s|[-*]\s|\*\*[^*]+\*\*$|```)/.test(b)) ?? ''
  let text = firstBlock
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  const sentence = text.match(/^.+?[.!?](?=\s|$)/)
  if (sentence) text = sentence[0]
  if (text.length > max) text = text.slice(0, max - 1).replace(/\s+\S*$/, '') + '…'
  return text
}

/** The newest published, non-draft, non-prerelease Release, if any is recent enough. */
export function pickAnnouncement(
  releases: { repo: string; release: GitHubRelease }[],
  now = Date.now(),
  maxAgeDays = MAX_AGE_DAYS
): Announcement | null {
  const usable = releases
    .filter(({ release: r }) => r && r.published_at && !r.draft && !r.prerelease)
    .sort((a, b) => Date.parse(b.release.published_at!) - Date.parse(a.release.published_at!))
  const newest = usable[0]
  if (!newest) return null
  const published = Date.parse(newest.release.published_at!)
  if (now - published > maxAgeDays * 86_400_000) return null
  const r = newest.release
  return {
    id: `${newest.repo}@${r.tag_name}`,
    title: (r.name?.trim() || `${newest.repo} ${r.tag_name}`),
    summary: summarize(r.body),
    url: r.html_url,
    publishedAt: r.published_at!
  }
}

/** Fetch each repo's latest Release; a repo without one (404) is skipped. */
export async function fetchReleases(fetcher: typeof fetch = fetch) {
  const results = await Promise.all(RELEASE_REPOS.map(async repo => {
    try {
      const res = await fetcher(`https://api.github.com/repos/dotgui/${repo}/releases/latest`, {
        headers: { Accept: 'application/vnd.github+json' }
      })
      if (!res.ok) return null
      const r = (await res.json()) as GitHubRelease
      // Keep only what the banner reads, so the cached copy stays small.
      const release: GitHubRelease = {
        name: r.name, tag_name: r.tag_name, body: (r.body ?? '').slice(0, 2000),
        html_url: r.html_url, published_at: r.published_at, draft: r.draft, prerelease: r.prerelease
      }
      return { repo, release }
    } catch {
      return null
    }
  }))
  return results.filter((r): r is { repo: string; release: GitHubRelease } => !!r)
}
