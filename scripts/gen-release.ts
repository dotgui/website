/**
 * Save the newest GitHub Release across the dotgui repos to
 * public/release.json, for the release banner (components/ReleaseBanner.vue).
 *
 * Runs twice a day in .github/workflows/release-banner.yml, which commits the
 * file only when it changes; that commit redeploys the site. Visitors then read
 * one small same-origin file instead of calling GitHub themselves.
 *
 * The 30-day window is applied in the browser, against publishedAt, so an old
 * Release stops showing on time even if no new deploy happens.
 *
 * If GitHub cannot be reached, the existing file is left untouched.
 *
 * Run: bun scripts/gen-release.ts   (GITHUB_TOKEN, if set, raises the rate limit)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fetchReleases, pickAnnouncement, RELEASE_REPOS } from '../lib/release-banner'

const out = join(dirname(fileURLToPath(import.meta.url)), '../public/release.json')

const token = process.env.GITHUB_TOKEN
const authedFetch: typeof fetch = (url, init) =>
  fetch(url, { ...init, headers: { ...(init?.headers as Record<string, string>), ...(token ? { Authorization: `Bearer ${token}` } : {}) } })

const releases = await fetchReleases(authedFetch)
// Every repo failing (network down, rate limited) is indistinguishable from
// "no releases" only when nothing came back at all, so keep the old file then.
if (releases.length === 0 && existsSync(out)) {
  console.log('release.json: no releases fetched; keeping the existing file')
  process.exit(0)
}

const announcement = pickAnnouncement(releases, Date.now(), Infinity)
const next = JSON.stringify({ repos: RELEASE_REPOS, announcement }, null, 2) + '\n'
const prev = existsSync(out) ? readFileSync(out, 'utf8') : ''
if (next === prev) {
  console.log(`release.json: unchanged (${announcement ? announcement.id : 'none'})`)
} else {
  writeFileSync(out, next)
  console.log(`release.json: wrote ${announcement ? announcement.id : 'none'}`)
}
