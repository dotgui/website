import { describe, expect, test } from 'bun:test'
import { inline, parseBody, parsePost } from './blog-markdown'

const post = (front: string, body = 'Hello.') => `---\n${front}\n---\n\n${body}\n`
const FRONT = 'title: A post\ndek: What it is about.\ndate: 2026-12-01\ntags: [launch]'

describe('inline', () => {
  test('code, strong, em and links; HTML escaped', () => {
    expect(inline('Use `<gui>` and **bold**, *em* and [the spec](/spec).'))
      .toBe('Use <code>&lt;gui&gt;</code> and <strong>bold</strong>, <em>em</em> and <a href="/spec">the spec</a>.')
    expect(inline('a < b & c')).toBe('a &lt; b &amp; c')
  })
  test('nothing inside a code span is touched', () => {
    expect(inline('`**not bold** *.gui`')).toBe('<code>**not bold** *.gui</code>')
  })
})

describe('parseBody', () => {
  test('every block type', () => {
    const blocks = parseBody([
      '## Heading',
      'One line',
      'continues.',
      '',
      '- first',
      '  wrapped',
      '- second',
      '',
      '> A quote',
      '',
      '> [!DONT] Not this.',
      '',
      '```txt title="tree"',
      'a',
      '```',
      '',
      '```gui height=200 caption="Live"',
      '<gui version="0.4.4"><col w="10" /></gui>',
      '```',
      '',
      '| A | B |',
      '|---|---|',
      '| 1 | `2` |'
    ].join('\n'))
    expect(blocks).toEqual([
      { type: 'h2', text: 'Heading' },
      { type: 'p', text: 'One line continues.' },
      { type: 'list', items: ['first wrapped', 'second'] },
      { type: 'quote', text: 'A quote' },
      { type: 'callout', tone: 'dont', text: 'Not this.' },
      { type: 'code', lang: 'txt', code: 'a', label: 'tree' },
      { type: 'gui', code: '<gui version="0.4.4"><col w="10" /></gui>', caption: 'Live', height: 200 },
      { type: 'table', head: ['A', 'B'], rows: [['1', '<code>2</code>']] }
    ])
  })
  test('images: alt required, caption optional, local or https', () => {
    expect(parseBody('![On stage](/blog/x/a.webp "Photo: **organisers**")')).toEqual([
      { type: 'image', src: '/blog/x/a.webp', alt: 'On stage', caption: 'Photo: <strong>organisers</strong>' }
    ])
    expect(() => parseBody('![](/a.webp)', 'x.md')).toThrow('alt text')
    expect(() => parseBody('![A](a.webp)', 'x.md')).toThrow('must start with')
  })
  test('HTML comments are notes, never output; line numbers survive', () => {
    expect(parseBody('<!-- a\nnote -->\nText.\n\n- <!-- TODO --> item')).toEqual([
      { type: 'p', text: 'Text.' },
      { type: 'list', items: ['item'] }
    ])
    expect(() => parseBody('<!--\n\n-->\n# Bad', 'x.md')).toThrow('x.md:4')
  })
  test('errors name the file and line', () => {
    expect(parseBody('### Sub')).toEqual([{ type: 'h3', text: 'Sub' }])
    expect(() => parseBody('text\n\n# Title', 'x.md')).toThrow('x.md:3')
    expect(() => parseBody('```txt\nnever closed', 'x.md')).toThrow('never closed')
  })
})

describe('parsePost', () => {
  test('frontmatter and slug', () => {
    const p = parsePost('content/blog/hello-world.md', post(FRONT + '\nchangelog: [one-renderer]'))
    expect(p.slug).toBe('hello-world')
    expect(p.date).toBe('2026-12-01')
    expect(p.author).toBe('The dotgui team')
    expect(p.seoDescription).toBe('What it is about.')
    expect(p.changelog).toEqual(['one-renderer'])
    expect(p.draft).toBe(false)
    expect(p.body).toEqual([{ type: 'p', text: 'Hello.' }])
  })
  test('drafts are flagged', () => {
    expect(parsePost('a.md', post(FRONT + '\ndraft: true')).draft).toBe(true)
  })
  test('bad frontmatter fails loudly', () => {
    expect(() => parsePost('a.md', 'no frontmatter')).toThrow('frontmatter')
    expect(() => parsePost('a.md', post('title: x\ndek: y\ndate: soon'))).toThrow('YYYY-MM-DD')
    expect(() => parsePost('a.md', post(FRONT.replace('[launch]', '[news]')))).toThrow('tags')
    expect(() => parsePost('Bad Name.md', post(FRONT))).toThrow('lowercase slug')
  })
})
