/**
 * Charts for content/blog/one-renderer.md, written as animated SVGs to
 * public/blog/one-renderer/. Bars grow in on load; prefers-reduced-motion
 * shows them finished. Every number is also in the post's tables.
 *
 * Data sources:
 * - preview + install + download: measured 2026-12-01 on an Apple M4 Pro
 *   (48 GB, macOS 15.5, Bun 1.3.3, Chrome 158). kit 0.2.1 rasterize (HTML
 *   renderer in headless Chrome via puppeteer-core, a fresh browser per image)
 *   vs @dotgui/render 0.4.2 screenshot(); PNG at 2x; median of 5 runs; core
 *   examples; network on for both. Install = node_modules of a fresh
 *   `bun add <pkg>`. Download = gzip -9 of the embed CDN files.
 * - keystroke + layout share: render 0.4.2 release notes (timed in wasm on
 *   the same three examples, bundled Inter only).
 *
 * Run: bun scripts/blog-charts/one-renderer.ts
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const out = join(dirname(fileURLToPath(import.meta.url)), '../../public/blog/one-renderer')
mkdirSync(out, { recursive: true })

// Validated with the dataviz skill's validator on surface #fafaf7.
const C = {
  surface: '#fafaf7', ink: '#101010', body: '#4a4a44', muted: '#7d796f', grid: '#e8e6df',
  before: '#eb6834', now: '#2a78d6', track: '#f6d6c7',
  script: '#2a78d6', renderer: '#1baf7a', font: '#eda100'
}
const W = 1200
const FONT = `-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif`
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** A horizontal bar, flat at the baseline, 4px rounded at the data end. */
function bar(x: number, y: number, w: number, h: number, fill: string, delay: number, r = 4) {
  w = Math.max(w, 2)
  r = Math.min(r, w / 2, h / 2)
  const d = `M${x},${y}h${w - r}a${r},${r} 0 0 1 ${r},${r}v${h - 2 * r}a${r},${r} 0 0 1 -${r},${r}h-${w - r}z`
  return `<path class="bar" style="animation-delay:${delay}ms" d="${d}" fill="${fill}"/>`
}
const text = (x: number, y: number, s: string, o: { size?: number; fill?: string; weight?: number; anchor?: string; cls?: string; delay?: number } = {}) =>
  `<text x="${x}" y="${y}" font-size="${o.size ?? 24}" fill="${o.fill ?? C.ink}" font-weight="${o.weight ?? 400}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.cls ? ` class="${o.cls}" style="animation-delay:${o.delay ?? 0}ms"` : ''}>${esc(s)}</text>`

function svg(h: number, title: string, desc: string, body: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" role="img" aria-labelledby="t d" font-family="${FONT}">
<title id="t">${esc(title)}</title><desc id="d">${esc(desc)}</desc>
<style>
.bar{transform-box:fill-box;transform-origin:left center;animation:grow 900ms cubic-bezier(.2,.7,.2,1) both}
.val{animation:fade 500ms ease-out both}
@keyframes grow{from{transform:scaleX(0)}}
@keyframes fade{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.bar,.val{animation:none}}
</style>
<rect width="${W}" height="${h}" fill="${C.surface}"/>
${body}
</svg>
`
}

function header(title: string, sub: string) {
  return text(48, 64, title, { size: 34, weight: 600 }) + text(48, 102, sub, { size: 22, fill: C.body })
}
function legend(y: number, items: [string, string][]) {
  let x = 48
  return items.map(([color, label]) => {
    const s = `<rect x="${x}" y="${y - 16}" width="20" height="20" rx="4" fill="${color}"/>` + text(x + 30, y, label, { size: 22, fill: C.body })
    x += 30 + label.length * 11.5 + 40
    return s
  }).join('')
}

// ── 1. Drawing a preview: Chrome vs Rust ───────────────────────────────────
{
  const rows: [string, number, number][] = [
    ['Figma-style design tool', 2500, 248],
    ['Event booking page', 5663, 1582],
    ['Music production DAW', 2125, 478],
    ['Chat app (iOS)', 3095, 154]
  ]
  const x0 = 360, span = 600, max = 6000, top = 190, rowH = 96, bh = 26
  const secs = (ms: number) => `${(ms / 1000).toFixed(ms < 1000 ? 2 : 1)} s`
  let body = header('Drawing a preview image', 'Seconds per image, median of 5 runs. Shorter is faster.')
  body += legend(150, [[C.before, 'Before: HTML in headless Chrome'], [C.now, 'Now: Rust renderer (WebAssembly)']])
  rows.forEach(([name, before, now], i) => {
    const y = top + i * rowH
    body += text(48, y + bh + 8, name, { size: 24 })
    const wb = (before / max) * span, wn = (now / max) * span
    body += bar(x0, y, wb, bh, C.before, i * 120)
    body += text(x0 + wb + 10, y + 20, secs(before), { size: 21, fill: C.body, cls: 'val', delay: 700 + i * 120 })
    body += bar(x0, y + bh + 2, wn, bh, C.now, 200 + i * 120)
    body += text(x0 + wn + 10, y + bh + 22, secs(now), { size: 21, fill: C.body, cls: 'val', delay: 900 + i * 120 })
    const ratio = before / now
    body += text(W - 48, y + bh + 8, `${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)}× faster`, { size: 24, weight: 600, anchor: 'end', cls: 'val', delay: 1100 + i * 120 })
  })
  const h = top + rows.length * rowH + 40
  body += `<line x1="${x0}" y1="${top - 14}" x2="${x0}" y2="${h - 60}" stroke="${C.grid}" stroke-width="2"/>`
  body += text(48, h - 16, 'Measured on an Apple M4 Pro, PNG at 2×, network on. Chrome launches per image, as kit 0.2 did.', { size: 18, fill: C.muted })
  writeFileSync(join(out, 'preview-time.svg'), svg(h, 'Drawing a preview image: Chrome vs the Rust renderer',
    rows.map(([n, b, r]) => `${n}: ${secs(b)} with Chrome, ${secs(r)} with Rust`).join('; ') + '.', body))
}

// ── 2. One keystroke, before and after render 0.4.2 ───────────────────────
{
  const rows: [string, number, number][] = [
    ['Figma-style design tool', 27, 4],
    ['Event booking page', 252, 7],
    ['Music production DAW', 43, 5]
  ]
  const x0 = 360, span = 700, max = 260, top = 200, rowH = 100, bh = 26
  const px = (ms: number) => (ms / max) * span
  let body = header('Redrawing after one keystroke', 'Milliseconds per edit in WebAssembly. The dashed line is one frame at 60 fps.')
  body += legend(150, [[C.before, 'Render 0.4.1'], [C.now, 'Render 0.4.2: text widths remembered']])
  const h = top + rows.length * rowH + 50
  body += `<line x1="${x0 + px(16)}" y1="${top - 22}" x2="${x0 + px(16)}" y2="${h - 70}" stroke="${C.ink}" stroke-width="2" stroke-dasharray="6 6"/>`
  body += text(x0 + px(16) + 10, top - 6, '16 ms frame budget', { size: 20, fill: C.ink })
  rows.forEach(([name, before, now], i) => {
    const y = top + 18 + i * rowH
    body += text(48, y + bh + 8, name, { size: 24 })
    body += bar(x0, y, px(before), bh, C.before, i * 120)
    body += text(x0 + px(before) + 10, y + 20, `${before} ms`, { size: 21, fill: C.body, cls: 'val', delay: 700 + i * 120 })
    body += bar(x0, y + bh + 2, px(now), bh, C.now, 200 + i * 120)
    // Keep the label clear of the dashed frame-budget line.
    body += text(Math.max(x0 + px(now), x0 + px(16)) + 12, y + bh + 22, `${now} ms`, { size: 21, fill: C.body, cls: 'val', delay: 900 + i * 120 })
  })
  body += text(48, h - 16, 'Before 0.4.2, the largest file could not keep up with typing. Now every file fits in a frame.', { size: 18, fill: C.muted })
  writeFileSync(join(out, 'keystroke.svg'), svg(h, 'Redrawing after one keystroke, render 0.4.1 vs 0.4.2',
    rows.map(([n, b, a]) => `${n}: ${b} ms before, ${a} ms after`).join('; ') + '. One frame at 60 fps is 16 ms.', body))
}

// ── 3. Where layout time went, before 0.4.2 (a meter, not a pie) ──────────
{
  const x0 = 48, span = W - 96, y = 170, bh = 56
  let body = header('Where the layout time went', 'Before render 0.4.2, per edit, on the three files above.')
  body += `<rect x="${x0}" y="${y}" width="${span}" height="${bh}" rx="6" fill="${C.track}"/>`
  body += bar(x0, y, span * 0.95, bh, C.before, 0, 6)
  body += text(x0 + 24, y + 37, '~95%  measuring every text width again, even unchanged text', { size: 24, fill: '#ffffff', weight: 600, cls: 'val', delay: 700 })
  body += text(x0 + span, y + bh + 40, 'everything else ~5%', { size: 22, fill: C.body, anchor: 'end', cls: 'val', delay: 900 })
  body += text(48, y + bh + 100, 'Layout took 17–155 ms per edit. Reading the file took under 1 ms; repainting took 1–2 ms.', { size: 20, fill: C.muted })
  writeFileSync(join(out, 'layout-share.svg'), svg(y + bh + 130, 'Where the layout time went before render 0.4.2',
    'About 95% of layout time per edit went to measuring every text width again; everything else was about 5%. Layout took 17 to 155 ms per edit.', body))
}

// ── 4. Install size, before and after ─────────────────────────────────────
{
  const rows: [string, string, number, number][] = [
    ['@dotgui/kit', '45 → 8 packages', 57.1, 6.8],
    ['@dotgui/cli', '86 → 67 packages', 61.1, 33.2],
    ['@dotgui/embed', '46 → 9 packages', 57.7, 11.9]
  ]
  const x0 = 360, span = 640, max = 64, top = 190, rowH = 104, bh = 26
  let body = header('Installing the toolchain', 'Megabytes in node_modules after a fresh install, with every dependency.')
  body += legend(150, [[C.before, 'Before: kit 0.2.1, cli 0.2.1, embed 0.2.0'], [C.now, 'Now: kit 0.4.2, cli 0.5.0, embed 0.4.0']])
  rows.forEach(([name, pkgs, before, now], i) => {
    const y = top + i * rowH
    body += text(48, y + 24, name, { size: 24, weight: 600 })
    body += text(48, y + 54, pkgs, { size: 20, fill: C.body })
    const wb = (before / max) * span, wn = (now / max) * span
    body += bar(x0, y, wb, bh, C.before, i * 120)
    body += text(x0 + wb + 10, y + 20, `${before} MB`, { size: 21, fill: C.body, cls: 'val', delay: 700 + i * 120 })
    body += bar(x0, y + bh + 2, wn, bh, C.now, 200 + i * 120)
    body += text(x0 + wn + 10, y + bh + 22, `${now} MB`, { size: 21, fill: C.body, cls: 'val', delay: 900 + i * 120 })
    body += text(W - 48, y + bh + 8, `−${Math.round((1 - now / before) * 100)}%`, { size: 24, weight: 600, anchor: 'end', cls: 'val', delay: 1100 + i * 120 })
  })
  const h = top + rows.length * rowH + 40
  body += text(48, h - 16, 'Before, drawing a preview also needed Google Chrome installed: 2.2 GB more. Now it needs nothing else.', { size: 18, fill: C.muted })
  writeFileSync(join(out, 'install-size.svg'), svg(h, 'Install size of the .gui toolchain, before and after',
    rows.map(([n, p, b, a]) => `${n}: ${b} MB before, ${a} MB now (${p})`).join('; ') + '. Before, previews also needed Chrome (2.2 GB).', body))
}

// ── 5. What a web page downloads to show a .gui ───────────────────────────
{
  const x0 = 220, span = 760, max = 2100, top = 200, bh = 44
  const kb = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)} MB` : `${n} KB`)
  let body = header('What a web page downloads', 'Compressed, to show the first .gui on a page. Later pages reuse the cached files.')
  body += legend(150, [[C.script, 'Page script'], [C.renderer, 'Renderer (WebAssembly)'], [C.font, 'Bundled font']])
  const rows: [string, [number, string, string][]][] = [
    ['embed 0.2', [[95, C.script, 'script']]],
    ['embed 0.4', [[23, C.script, 'script'], [1711, C.renderer, 'renderer'], [352, C.font, 'font']]]
  ]
  rows.forEach(([name, segs], i) => {
    const y = top + i * 110
    body += text(48, y + 31, name, { size: 24, weight: 600 })
    let x = x0
    segs.forEach(([size, color], j) => {
      const w = (size / max) * span
      body += bar(x, y, w - (j < segs.length - 1 ? 2 : 0), bh, color, i * 200 + j * 150, j === segs.length - 1 ? 4 : 0)
      if (w > 120) body += text(x + 14, y + 30, kb(size), { size: 21, fill: C.ink, weight: 600, cls: 'val', delay: 900 + j * 150 })
      x += w
    })
    const total = segs.reduce((s, [n]) => s + n, 0)
    body += text(x + 12, y + 30, segs.length === 1 ? kb(total) : `${kb(total)} total`, { size: 22, fill: C.body, cls: 'val', delay: 1100 })
  })
  body += text(48, top + 220, 'The page script itself is 4× smaller, and the renderer runs in a background worker,', { size: 19, fill: C.muted })
  body += text(48, top + 248, 'off the main thread. The cost is a one-time 2 MB download the first time a page shows a .gui.', { size: 19, fill: C.muted })
  writeFileSync(join(out, 'download.svg'), svg(top + 280, 'What a web page downloads to show a .gui file, embed 0.2 vs 0.4',
    'embed 0.2: a 95 KB page script. embed 0.4: a 23 KB page script and worker, a 1.7 MB WebAssembly renderer and a 352 KB bundled font, 2.1 MB in total, loaded once in a background worker and cached.', body))
}

console.log('wrote 5 charts to public/blog/one-renderer/')
