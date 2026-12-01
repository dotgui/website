import { describe, expect, test } from 'bun:test'
import { pickAnnouncement, summarize } from './release-banner'

describe('summarize', () => {
  test('first sentence of the first prose paragraph, markdown removed', () => {
    const body = 'Reads documents up to spec **0.4.4**, the whole 0.3 and 0.4 chapters. The kit version now shares it.\n\n**0.3**\n- Slots'
    expect(summarize(body)).toBe('Reads documents up to spec 0.4.4, the whole 0.3 and 0.4 chapters.')
  })
  test('skips headings and lists to find prose; links keep their text', () => {
    expect(summarize('## What changed\n\n- a\n- b\n\nSee [the guide](https://x) for `gui setup`.')).toBe('See the guide for gui setup.')
  })
  test('empty and overlong', () => {
    expect(summarize(null)).toBe('')
    expect(summarize('word '.repeat(60), 40).endsWith('…')).toBe(true)
    expect(summarize('word '.repeat(60), 40).length).toBeLessThanOrEqual(40)
  })
})

describe('pickAnnouncement', () => {
  const rel = (tag: string, at: string, extra = {}) => ({
    name: `pkg ${tag}`, tag_name: tag, body: 'Notes.', html_url: `https://github.com/dotgui/x/releases/tag/${tag}`, published_at: at, ...extra
  })
  const now = Date.parse('2026-12-01T00:00:00Z')

  test('newest across repos wins, id is repo@tag', () => {
    const a = pickAnnouncement([
      { repo: 'kit', release: rel('v0.4.2', '2026-11-29T10:00:00Z') },
      { repo: 'cli', release: rel('v0.5.0', '2026-11-29T13:00:00Z') }
    ], now)
    expect(a?.id).toBe('cli@v0.5.0')
    expect(a?.title).toBe('pkg v0.5.0')
    expect(a?.summary).toBe('Notes.')
  })
  test('too old, draft or prerelease is not announced', () => {
    expect(pickAnnouncement([{ repo: 'kit', release: rel('v0.4.0', '2026-10-29T04:32:45Z') }], now)).toBeNull()
    expect(pickAnnouncement([{ repo: 'kit', release: rel('v1', '2026-11-30T00:00:00Z', { prerelease: true }) }], now)).toBeNull()
    expect(pickAnnouncement([], now)).toBeNull()
  })
  test('preview ignores age', () => {
    expect(pickAnnouncement([{ repo: 'kit', release: rel('v0.4.0', '2026-10-29T04:32:45Z') }], now, Infinity)?.id).toBe('kit@v0.4.0')
  })
})
