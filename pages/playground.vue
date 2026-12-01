<template>
  <div class="pg-shell">
    <TheNav />
    <div class="pg-body">

      <!-- Left column: tabbed editor / assets -->
      <div class="pg-left-col" :style="{ flexBasis: splitPct + '%' }">

        <div class="pg-tab-bar">
          <div class="pg-tabs">
            <button class="pg-tab" :class="{ active: activeTab === 'gui' }" @click="activeTab = 'gui'">gui</button>
            <button class="pg-tab" :class="{ active: activeTab === 'assets' }" @click="activeTab = 'assets'">assets</button>
          </div>
          <div class="pg-tab-actions">
            <template v-if="activeTab === 'gui'">
              <span class="pg-hint" :class="{ 'pg-hint--error': !!parseError }">
                {{ parseError || 'live preview' }}
              </span>
              <label class="pg-format-btn" title="Open .gui file">
                open
                <input ref="guiFileInputEl" type="file" accept=".gui,.xml" style="display:none" @change="onGuiFileUpload" />
              </label>
              <button class="pg-format-btn" @click="formatCode" title="Format code (Shift+Alt+F)">format</button>
            </template>
            <template v-if="activeTab === 'assets'">
              <label class="pg-format-btn" title="Upload image">
                + upload
                <input ref="fileInputEl" type="file" accept="image/*" multiple style="display:none" @change="onFileUpload" />
              </label>
            </template>
          </div>
        </div>

        <div class="pg-tab-content" :class="{ hidden: activeTab !== 'gui' }">
          <div ref="editorEl" class="pg-editor-mount" />
        </div>

        <div class="pg-tab-content pg-assets-panel" :class="{ hidden: activeTab !== 'assets' }">
          <div class="pg-assets-list">
            <div v-if="!Object.keys(assets).length" class="pg-assets-empty">
              upload an image  reference it as <code>src="assets/upload-1.png"</code> in your code
            </div>
            <div
              v-for="(url, id) in assets"
              :key="id"
              class="pg-asset-item"
              :class="{ copied: copiedId === id }"
            >
              <button class="pg-asset-delete" @click="deleteAsset(String(id))" title="Remove">×</button>
              <img :src="url" class="pg-asset-thumb" @click="copyId(String(id))" :title="copiedId === id ? 'copied!' : `click to copy ${id}`" />
              <span class="pg-asset-id">{{ copiedId === id ? 'copied!' : String(id).split('/').pop() }}</span>
            </div>
          </div>
        </div>

      </div>

      <div class="pg-divider" @mousedown.prevent="startDrag" />

      <!-- Preview pane -->
      <div class="pg-pane pg-preview-pane" :style="{ flexBasis: (100 - splitPct) + '%' }">
        <div class="pg-pane-header">
          <span class="pg-pane-label">preview</span>
          <div class="pg-header-controls">
            <div v-if="modeAxes.length" class="pg-modes">
              <label v-for="axis in modeAxes" :key="axis.name" class="pg-mode">
                <span class="pg-mode-name">{{ axis.name }}</span>
                <select
                  class="pg-mode-select"
                  v-model="activeMode[axis.name]"
                  @change="rerenderCurrent"
                >
                  <option v-for="v in axis.values" :key="v" :value="v">{{ v }}</option>
                </select>
              </label>
            </div>
            <label v-if="pkgPages.length > 1" class="pg-mode">
              <span class="pg-mode-name">screen</span>
              <select class="pg-mode-select" :value="pkgPage" @change="switchPage(($event.target as HTMLSelectElement).value)">
                <option v-for="pg in pkgPages" :key="pg.name" :value="pg.name">{{ pg.library ? 'library' : pg.name.replace(/\.guix$/, '') }}</option>
              </select>
            </label>
          </div>
        </div>
        <div class="pg-preview-wrap">
          <div ref="previewEl" class="pg-preview" />
          <span class="pg-canvas-hint" aria-hidden="true">drag to pan · ⌘/ctrl-scroll to zoom</span>
          <div v-if="renderIssue" class="pg-render-error" role="alert">
            <p class="pg-render-error-title">{{ renderIssue.title }}</p>
            <p v-if="renderIssue.hint" class="pg-render-error-hint" v-html="renderIssue.hint" />
            <ul v-if="renderIssue.names.length" class="pg-render-error-names">
              <li v-for="n in renderIssue.names" :key="n"><code>{{ n }}</code></li>
            </ul>
            <ul v-else class="pg-render-error-lines">
              <li v-for="l in renderIssue.lines" :key="l">{{ l }}</li>
            </ul>
            <p v-if="renderIssue.more" class="pg-render-error-more">and {{ renderIssue.more }} more</p>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
usePageSeo({
  path: '/playground',
  title: '.gui Playground  write, render & preview .gui files live',
  description: 'Edit .gui XML and see it render instantly. An interactive playground for the .gui UI format  write code, upload images, and preview the result in the browser.',
  ogTitle: '.gui Playground',
  ogDescription: 'Write .gui XML and see it render live in your browser.'
})

import { EditorView, keymap, lineNumbers, drawSelection, highlightActiveLine, dropCursor } from '@codemirror/view'
import { EditorState } from '@codemirror/state'
import { xml, xmlLanguage } from '@codemirror/lang-xml'
import { linter, lintGutter, type Diagnostic } from '@codemirror/lint'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import {
  foldGutter, foldKeymap, indentOnInput,
  syntaxHighlighting, HighlightStyle, syntaxTree,
} from '@codemirror/language'
import { autocompletion, completionKeymap, closeBrackets, closeBracketsKeymap, startCompletion, type CompletionContext, type CompletionResult } from '@codemirror/autocomplete'
import { tags } from '@lezer/highlight'
import type { GuiCanvas } from '@dotgui/render/canvas'
import rolesData from '~/lib/roles.json'
import xmlFormat from 'xml-formatter'
import { unzip, zipSync, strToU8 } from 'fflate'

definePageMeta({ ssr: false })

// ─── sample ───────────────────────────────────────────────────────────────────

const SAMPLE = `<gui version="0.4.4" name="Profile">
  <tokens>
    <color name="bg"      value="#0f172a" />
    <color name="surface" value="#1e293b" />
    <color name="primary" value="#6366f1" />
    <color name="green"   value="#22c55e" />
    <color name="text"    value="#f8fafc" />
    <color name="muted"   value="#94a3b8" />
    <number name="r"      value="14" />
  </tokens>
  <fonts>
    <font family="Inter" source="google"
          weights="400 500 600 700" styles="normal" />
  </fonts>

  <col fill="$bg" p="24" gap="20" w="390">

    <!-- header card -->
    <row fill="$surface" radius="$r" p="20" gap="16" align="middle-left" w="fill">
      <ellipse w="52" h="52" fill="$primary" />
      <col gap="4" w="fill">
        <text value="Alex Chen"
              font-family="Inter" font-size="16" font-weight="700"
              fill="$text" />
        <text value="Product Designer · San Francisco"
              font-family="Inter" font-size="12" fill="$muted" />
      </col>
      <rect fill="$primary" radius="8" w="72" h="32" />
    </row>

    <!-- stats row -->
    <row gap="12" w="fill">
      <col fill="$surface" radius="$r" p="16" gap="4" align="top-center" w="fill">
        <text value="248" font-family="Inter" font-size="20"
              font-weight="700" fill="$text" />
        <text value="projects" font-family="Inter"
              font-size="11" fill="$muted" />
      </col>
      <col fill="$surface" radius="$r" p="16" gap="4" align="top-center" w="fill">
        <text value="12k" font-family="Inter" font-size="20"
              font-weight="700" fill="$green" />
        <text value="followers" font-family="Inter"
              font-size="11" fill="$muted" />
      </col>
      <col fill="$surface" radius="$r" p="16" gap="4" align="top-center" w="fill">
        <text value="99%" font-family="Inter" font-size="20"
              font-weight="700" fill="$text" />
        <text value="rating" font-family="Inter"
              font-size="11" fill="$muted" />
      </col>
    </row>

  </col>
</gui>`

// ─── .gui schema for completions ──────────────────────────────────────────────

const SHARED_VISUAL = [
  { name: 'opacity' }, { name: 'blend', values: ['normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'color-dodge', 'color-burn', 'hard-light', 'soft-light', 'difference', 'exclusion', 'hue', 'saturation', 'color', 'luminosity', 'linear-burn', 'linear-dodge'] },
  { name: 'mask' }, { name: 'rotation' },
  { name: 'constraint-h', values: ['left', 'right', 'center', 'scale', 'stretch'] },
  { name: 'constraint-v', values: ['top', 'bottom', 'center', 'scale', 'stretch'] },
  { name: 'abs' },
  { name: 'min-width' }, { name: 'max-width' },
  { name: 'min-height' }, { name: 'max-height' },
]

const SHARED_LAYOUT = [
  { name: 'id' }, { name: 'name' },
  { name: 'w' }, { name: 'h' }, { name: 'x' }, { name: 'y' },
  { name: 'fill' }, { name: 'fill-style' }, { name: 'effect-style' },
  { name: 'radius' }, { name: 'corner-smoothing' }, { name: 'shadow' },
  { name: 'border' },
  { name: 'border-color' }, { name: 'border-width' },
  { name: 'border-style', values: ['solid', 'dashed', 'dotted'] },
  { name: 'border-align', values: ['inside', 'center', 'outside'] },
  { name: 'border-top' }, { name: 'border-right' },
  { name: 'border-bottom' }, { name: 'border-left' },
  { name: 'clip' },
  ...SHARED_VISUAL,
]

const ALIGN_VALUES = [
  'top-left', 'top-center', 'top-right',
  'middle-left', 'middle-center', 'middle-right',
  'bottom-left', 'bottom-center', 'bottom-right',
  'stretch', 'baseline',
]

const STACK_LAYOUT_ATTRS = [
  { name: 'gap' }, { name: 'p' }, { name: 'pt' }, { name: 'pr' }, { name: 'pb' }, { name: 'pl' },
  { name: 'align', values: ALIGN_VALUES },
  { name: 'wrap' },
  { name: 'reverse-z' },
]

// RFC-0041: canonical UI role vocabulary, valid on layout nodes only (row/col/frame/grid).
// Sourced from lib/roles.json (generated from ../core/roles via `bun run sync:roles`) so the
// editor's schema tracks the canonical catalog instead of drifting from a hand-copied list.
const ROLE_VALUES = rolesData.roles.map(r => r.role)
const ROLE_ATTR = { name: 'role', values: ROLE_VALUES }

const GUI_ELEMENTS = [
  {
    name: 'gui',
    attrs: [
      { name: 'version', values: ['0.4.4'] },
      { name: 'name' },
    ],
  },
  { name: 'modes', children: ['mode'] },
  { name: 'mode', selfClosing: true, attrs: [{ name: 'name' }, { name: 'values' }, { name: 'default' }] },
  { name: 'tokens', children: ['color', 'number', 'string'] },
  { name: 'color', selfClosing: true, attrs: [{ name: 'name' }, { name: 'value' }] },
  { name: 'number', selfClosing: true, attrs: [{ name: 'name' }, { name: 'value' }] },
  { name: 'string', selfClosing: true, attrs: [{ name: 'name' }, { name: 'value' }] },
  {
    name: 'fonts',
    children: ['font'],
  },
  {
    name: 'font',
    selfClosing: true,
    attrs: [
      { name: 'family' },
      { name: 'source', values: ['google', 'system', 'unresolved'] },
      { name: 'weights' },
      { name: 'styles', values: ['normal', 'italic'] },
      { name: 'category', values: ['sans-serif', 'serif', 'monospace', 'handwriting'] },
      { name: 'variants' },
    ],
  },
  { name: 'assets', children: ['image'] },
  {
    name: 'image',
    selfClosing: true,
    attrs: [{ name: 'id' }, { name: 'format', values: ['webp', 'png', 'jpg', 'svg'] }, { name: 'src' }],
  },
  { name: 'styles', children: ['text-style', 'fill-style', 'effect-style'] },
  { name: 'components', children: ['component', 'component-set'] },
  {
    name: 'component',
    attrs: [{ name: 'name' }, { name: 'id' }],
    children: ['props', 'frame', 'stack', 'row', 'col', 'grid'],
  },
  {
    name: 'component-set',
    attrs: [{ name: 'name' }, { name: 'id' }],
    children: ['variant'],
  },
  {
    name: 'variant',
    attrs: [{ name: 'id' }],
    children: ['props', 'frame', 'stack', 'row', 'col', 'grid'],
  },
  { name: 'props', children: ['prop'] },
  {
    name: 'prop',
    selfClosing: true,
    attrs: [{ name: 'name' }, { name: 'type', values: ['text', 'visible', 'image', 'src', 'fill'] }, { name: 'target' }],
  },
  {
    name: 'text-style',
    selfClosing: true,
    attrs: [
      { name: 'name' }, { name: 'font-family' }, { name: 'font-size' }, { name: 'font-weight' },
      { name: 'font-style', values: ['normal', 'italic'] }, { name: 'line-height' },
      { name: 'letter-spacing' },
      { name: 'decoration', values: ['underline', 'strikethrough'] },
      { name: 'text-case', values: ['uppercase', 'lowercase', 'capitalize', 'small-caps', 'small-caps-forced'] },
    ],
  },
  {
    name: 'fill-style',
    selfClosing: true,
    attrs: [{ name: 'name' }, { name: 'value' }],
  },
  {
    name: 'effect-style',
    attrs: [{ name: 'name' }],
  },
  {
    name: 'stack',
    attrs: [
      ROLE_ATTR,
      { name: 'direction', values: ['horizontal', 'vertical', 'grid'] },
      ...STACK_LAYOUT_ATTRS,
      { name: 'grid-columns' }, { name: 'grid-rows' },
      { name: 'grid-col-gap' }, { name: 'grid-row-gap' },
      ...SHARED_LAYOUT,
    ],
  },
  {
    name: 'row',
    attrs: [
      ROLE_ATTR,
      ...STACK_LAYOUT_ATTRS,
      ...SHARED_LAYOUT,
    ],
  },
  {
    name: 'col',
    attrs: [
      ROLE_ATTR,
      ...STACK_LAYOUT_ATTRS,
      ...SHARED_LAYOUT,
    ],
  },
  {
    name: 'grid',
    attrs: [
      ROLE_ATTR,
      { name: 'cols' }, { name: 'rows' },
      { name: 'unit' },
      { name: 'gap' }, { name: 'col-gap' }, { name: 'row-gap' },
      { name: 'p' }, { name: 'pt' }, { name: 'pr' }, { name: 'pb' }, { name: 'pl' },
      { name: 'align', values: ALIGN_VALUES },
      { name: 'gc' }, { name: 'gr' },
      { name: 'col-span' }, { name: 'row-span' },
      ...SHARED_LAYOUT,
    ],
  },
  {
    name: 'frame',
    attrs: [ROLE_ATTR, ...SHARED_LAYOUT],
  },
  {
    name: 'group',
    attrs: [
      { name: 'id' }, { name: 'name' },
      { name: 'x' }, { name: 'y' }, { name: 'w' }, { name: 'h' },
      { name: 'mask-src' }, { name: 'mask-x' }, { name: 'mask-y' },
      { name: 'mask-width' }, { name: 'mask-height' },
      ...SHARED_VISUAL,
    ],
  },
  {
    name: 'text',
    selfClosing: true,
    attrs: [
      { name: 'value' },
      { name: 'font-family' }, { name: 'font-size' }, { name: 'font-weight' },
      { name: 'font-style', values: ['normal', 'italic'] },
      { name: 'font-variation' }, { name: 'font-feature' },
      { name: 'line-height' }, { name: 'letter-spacing' },
      { name: 'baseline-shift' },
      { name: 'paragraph-spacing' }, { name: 'paragraph-indent' },
      { name: 'align', values: ['left', 'center', 'right', 'justified'] },
      { name: 'vertical-align', values: ['top', 'center', 'bottom'] },
      { name: 'decoration', values: ['underline', 'strikethrough'] },
      { name: 'decoration-color' }, { name: 'decoration-style', values: ['solid', 'dashed', 'dotted', 'wavy', 'double'] },
      { name: 'decoration-thickness' },
      { name: 'text-case', values: ['uppercase', 'lowercase', 'capitalize', 'small-caps', 'small-caps-forced'] },
      { name: 'leading-trim', values: ['cap-height', 'normal'] },
      { name: 'text-resize', values: ['hug', 'hug-height', 'fixed', 'truncate'] },
      { name: 'truncate' }, { name: 'max-lines' },
      { name: 'overflow', values: ['clip', 'ellipsis'] },
      { name: 'list', values: ['disc', 'decimal'] }, { name: 'list-level' }, { name: 'list-marker' },
      { name: 'href' }, { name: 'text-style' }, { name: 'fill-style' },
      // Legacy alias: render.ts falls back to `color` when `fill` is absent on
      // <text>/<segment> (applyTextStyle). Not in the canonical spec — `fill` is
      // the documented attribute — but recognized here so it doesn't false-warn.
      { name: 'color' },
      ...SHARED_LAYOUT,
    ],
  },
  {
    name: 'instance',
    selfClosing: true,
    attrs: [
      { name: 'component' },
      { name: 'name' }, { name: 'x' }, { name: 'y' }, { name: 'w' }, { name: 'h' },
      ...SHARED_VISUAL,
    ],
  },
  {
    name: 'rect',
    selfClosing: true,
    attrs: [
      { name: 'radius' },
      ...SHARED_LAYOUT,
    ],
    children: ['appearance'],
  },
  {
    name: 'ellipse',
    selfClosing: true,
    attrs: [
      { name: 'arc-start' }, { name: 'arc-end' }, { name: 'arc-inner' },
      ...SHARED_LAYOUT,
    ],
    children: ['appearance'],
  },
  {
    name: 'line',
    selfClosing: true,
    attrs: [
      { name: 'direction', values: ['horizontal', 'vertical'] },
      { name: 'thickness' },
      ...SHARED_LAYOUT,
    ],
  },
  {
    name: 'img',
    selfClosing: true,
    attrs: [
      { name: 'src' },
      { name: 'fit', values: ['cover', 'contain', 'fill', 'none'] },
      ...SHARED_LAYOUT,
    ],
  },
  {
    name: 'appearance',
    children: ['fill', 'effect'],
  },
  {
    name: 'fill',
    selfClosing: true,
    attrs: [
      { name: 'type', values: ['color', 'linear-gradient', 'radial-gradient', 'angular-gradient', 'image'] },
      { name: 'value' }, { name: 'src' },
      { name: 'fit', values: ['cover', 'contain', 'crop', 'tile'] },
      { name: 'x' }, { name: 'y' }, { name: 'w' }, { name: 'h' },
      { name: 'opacity' },
    ],
  },
  {
    name: 'effect',
    selfClosing: true,
    attrs: [
      { name: 'type', values: ['drop-shadow', 'inner-shadow', 'layer-blur', 'background-blur', 'glass'] },
      { name: 'x' }, { name: 'y' }, { name: 'radius' }, { name: 'spread' }, { name: 'color' },
      { name: 'blend' }, { name: 'saturation' },
    ],
  },
  {
    name: 'segment',
    selfClosing: true,
    attrs: [
      { name: 'value' }, { name: 'font-family' }, { name: 'font-size' },
      { name: 'font-weight' }, { name: 'font-style', values: ['normal', 'italic'] },
      { name: 'font-variation' }, { name: 'font-feature' },
      { name: 'fill' }, { name: 'color' }, { name: 'line-height' }, { name: 'letter-spacing' },
      { name: 'baseline-shift' },
      { name: 'decoration', values: ['underline', 'strikethrough'] },
      { name: 'decoration-color' }, { name: 'decoration-style', values: ['solid', 'dashed', 'dotted', 'wavy', 'double'] },
      { name: 'decoration-thickness' },
      { name: 'text-case', values: ['uppercase', 'lowercase', 'capitalize', 'small-caps'] },
      { name: 'list', values: ['disc', 'decimal'] }, { name: 'list-level' }, { name: 'list-marker' },
      { name: 'href' },
    ],
  },
  {
    name: 'preview',
    selfClosing: true,
    attrs: [{ name: 'format', values: ['webp', 'png'] }, { name: 'src' }],
  },
  { name: 'meta' },
]

// ─── attribute name completion ────────────────────────────────────────────────

function guiAttrNameCompletion(ctx: CompletionContext): CompletionResult | null {
  const word = ctx.matchBefore(/[\w-]*/)
  if (!ctx.explicit && !word?.text) return null

  const tree = syntaxTree(ctx.state)

  // Must not be inside an AttributeValue
  let check = tree.resolveInner(ctx.pos, -1)
  while (check && check.name !== 'AttributeValue' && check.name !== 'Document') check = check.parent!
  if (check?.name === 'AttributeValue') return null

  // Walk up to OpenTag / SelfClosingTag
  let tagNode = tree.resolveInner(ctx.pos, -1)
  while (tagNode && tagNode.name !== 'OpenTag' && tagNode.name !== 'SelfClosingTag' && tagNode.name !== 'Document') {
    tagNode = tagNode.parent!
  }
  if (!tagNode || (tagNode.name !== 'OpenTag' && tagNode.name !== 'SelfClosingTag')) return null

  const tagNameNode = tagNode.getChild('TagName')
  if (!tagNameNode) return null
  const tagName = ctx.state.doc.sliceString(tagNameNode.from, tagNameNode.to)

  const elSpec = GUI_ELEMENTS.find(e => e.name === tagName)
  if (!elSpec || !elSpec.attrs?.length) return null

  // Attrs already present in this tag
  const usedAttrs = new Set(
    tagNode.getChildren('Attribute')
      .map(a => a.getChild('AttributeName'))
      .filter(Boolean)
      .map(n => ctx.state.doc.sliceString(n!.from, n!.to))
  )

  const from = word ? word.from : ctx.pos

  const options = elSpec.attrs
    .filter(a => !usedAttrs.has(a.name))
    .map(a => ({
      label: a.name,
      type: 'property' as const,
      apply(view: EditorView, _completion: any, f: number, to: number) {
        const insert = BARE_COMPLETION_ATTRS.has(a.name) ? a.name : `${a.name}=""`
        view.dispatch({
          changes: { from: f, to, insert },
          selection: { anchor: f + insert.length },
        })
        if (!BARE_COMPLETION_ATTRS.has(a.name)) setTimeout(() => startCompletion(view), 0)
      },
    }))

  if (!options.length) return null
  return { from, options, validFor: /^[\w-]*$/ }
}

// ─── attribute value completion ──────────────────────────────────────────────

// Attributes that also accept $token references
const TOKEN_ATTRS = new Set([
  'fill', 'color', 'stroke', 'radius', 'font-family',
  'font-size', 'font-weight', 'gap', 'p', 'pt', 'pr', 'pb', 'pl', 'w', 'h',
])

const PRESENCE_ATTRS = new Set(['mask', 'clip', 'abs', 'wrap', 'reverse-z', 'truncate', 'gap'])
const BARE_COMPLETION_ATTRS = new Set(['mask', 'clip', 'abs', 'wrap', 'reverse-z', 'truncate'])

function guiAttrValueCompletion(ctx: CompletionContext): CompletionResult | null {
  const tree = syntaxTree(ctx.state)
  let valNode = tree.resolveInner(ctx.pos, -1)

  while (valNode && valNode.name !== 'AttributeValue') {
    valNode = valNode.parent!
  }
  if (!valNode) return null

  const attrNode = valNode.parent
  if (!attrNode || attrNode.name !== 'Attribute') return null

  const attrNameNode = attrNode.getChild('AttributeName')
  if (!attrNameNode) return null
  const attrName = ctx.state.doc.sliceString(attrNameNode.from, attrNameNode.to)

  const tagNode = attrNode.parent
  if (!tagNode) return null
  const tagNameNode = tagNode.getChild('TagName')
  if (!tagNameNode) return null
  const tagName = ctx.state.doc.sliceString(tagNameNode.from, tagNameNode.to)

  const elSpec = GUI_ELEMENTS.find(e => e.name === tagName)
  const attrSpec = elSpec?.attrs?.find(a => a.name === attrName)

  const from = valNode.from + 1
  const to = valNode.to > ctx.pos ? valNode.to - 1 : ctx.pos

  // Snapshot of the doc for preview rendering
  const baseCode = ctx.state.doc.toString()

  function makeInfo(label: string) {
    return () => {
      const wrap = document.createElement('div')
      wrap.style.cssText = [
        'width:220px;height:200px',
        'position:relative;overflow:hidden',
        'background:#0c0c0c',
        'border-left:1px solid var(--border)',
        'pointer-events:none',
        'background-image:radial-gradient(circle,#1a1a1a 1px,transparent 1px)',
        'background-size:20px 20px',
      ].join(';')

      // Replace current attribute value with the hovered option
      const previewCode = baseCode.slice(0, from) + label + baseCode.slice(to)
      // <gui-embed> draws once CodeMirror attaches the element to the DOM.
      const embed = document.createElement('gui-embed')
      embed.setAttribute('grid', 'false')
      embed.style.cssText = 'display:block;width:100%;height:100%'
      const script = document.createElement('script')
      script.type = 'application/gui'
      script.textContent = previewCode
      embed.appendChild(script)
      wrap.appendChild(embed)
      return wrap
    }
  }

  const options: { label: string; type: string; detail?: string; info?: () => HTMLElement }[] = []

  if (attrSpec && 'values' in attrSpec && Array.isArray(attrSpec.values)) {
    for (const v of attrSpec.values) {
      options.push({ label: v, type: 'constant', info: makeInfo(v) })
    }
  }

  if (TOKEN_ATTRS.has(attrName)) {
    const tokens = collectTokens(baseCode)
    for (const t of tokens) {
      options.push({ label: `$${t}`, type: 'variable', detail: 'token', info: makeInfo(`$${t}`) })
    }
  }

  if (attrName === 'src') {
    for (const id of Object.keys(assets.value)) {
      options.push({ label: id, type: 'variable', detail: 'asset', info: makeInfo(id) })
    }
  }

  if (!options.length) return null

  return { from, to, options, validFor: /^[$a-z0-9._-]*$/ }
}

// ─── .gui linter ──────────────────────────────────────────────────────────────

const VALID_ELEMENTS = new Set(GUI_ELEMENTS.map(e => e.name))
const ATTRS_BY_ELEMENT = new Map(GUI_ELEMENTS.map(e => [e.name, new Set((e.attrs || []).map(a => a.name))]))

const ENUM_ATTRS: Record<string, Record<string, Set<string>>> = {}
for (const element of GUI_ELEMENTS) {
  const enumAttrs: Record<string, Set<string>> = {}
  for (const attr of element.attrs || []) {
    if ('values' in attr && Array.isArray(attr.values)) {
      enumAttrs[attr.name] = new Set(attr.values)
    }
  }
  if (Object.keys(enumAttrs).length) ENUM_ATTRS[element.name] = enumAttrs
}

const LAYOUT_TAGS = new Set(['frame', 'stack', 'row', 'col', 'grid', 'group', 'instance'])
const CONTENT_TAGS = new Set(['text', 'img', 'rect', 'ellipse', 'line'])
const CHILD_TAGS = new Set([...LAYOUT_TAGS, ...CONTENT_TAGS])
const TOKEN_REF_ATTRS = new Set(['fill', 'color', 'border-color', 'radius', 'font-family', 'font-size', 'font-weight', 'gap', 'p', 'pt', 'pr', 'pb', 'pl', 'w', 'h'])
const ASSET_REF_ATTRS = new Set(['src', 'mask-src'])
type ParsedAttr = {
  name: string
  value: string | null
  nameFrom: number
  nameTo: number
  valueFrom: number
  valueTo: number
}

function collectDefinitions(code: string) {
  const tokens = new Set<string>()
  const tokenRe = /<(?:color|number|string)\s[^>]*name="([^"]+)"/g
  // In an open package, names the library declares count for every page.
  const source = pkgFiles ? code + pkgLibrary : code
  let m
  while ((m = tokenRe.exec(source)) !== null) tokens.add(m[1])
  return { tokens }
}

function collectTokens(code: string): Set<string> {
  const defs = collectDefinitions(code)
  return defs.tokens
}

// Parse <mode name="..." values="..." default="..." /> declarations (RFC-0037).
// Handles both the bare <mode> shorthand and the <modes> wrapper  each <mode>
// tag is matched independently, so the wrapper needs no special treatment.
function collectModes(code: string): { name: string; values: string[]; default: string }[] {
  const axes: { name: string; values: string[]; default: string }[] = []
  const seen = new Set<string>()
  const re = /<mode\s+([^>]*?)\/?>/g
  let m
  while ((m = re.exec(code)) !== null) {
    const attrs = m[1]
    const nameM = /\bname\s*=\s*"([^"]+)"/.exec(attrs)
    const valuesM = /\bvalues\s*=\s*"([^"]+)"/.exec(attrs)
    if (!nameM || !valuesM) continue
    const name = nameM[1]
    if (seen.has(name)) continue
    const values = valuesM[1].trim().split(/\s+/).filter(Boolean)
    if (!values.length) continue
    const defM = /\bdefault\s*=\s*"([^"]+)"/.exec(attrs)
    const def = defM && values.indexOf(defM[1]) !== -1 ? defM[1] : values[0]
    seen.add(name)
    axes.push({ name, values, default: def })
  }
  return axes
}

// RFC-0037: recognise the declaration-driven attributes the static schema can't
// enumerate  `mode-{axis}` (mode application on any layer) and `{axis}-{value}`
// (per-mode token values on a token def). Returns true when the attr is a valid
// mode attribute given the axes declared in the document.
function isModeAttr(tagName: string, attrName: string, axes: { name: string; values: string[] }[]): boolean {
  if (attrName.indexOf('mode-') === 0) {
    const axis = attrName.slice(5)
    return axes.some(a => a.name === axis)
  }
  if (tagName === 'color' || tagName === 'number' || tagName === 'string') {
    for (const a of axes) {
      const prefix = a.name + '-'
      if (attrName.indexOf(prefix) === 0 && a.values.indexOf(attrName.slice(prefix.length)) !== -1) return true
    }
  }
  return false
}

function hasAttr(node: any, doc: any, name: string): boolean {
  return parseTagAttrs(node, doc).some(attr => attr.name === name)
}

function attrValue(node: any, doc: any, name: string): string | null {
  return parseTagAttrs(node, doc).find(attr => attr.name === name)?.value ?? null
}

function parseTagAttrs(node: any, doc: any): ParsedAttr[] {
  const tagNameNode = node.getChild('TagName')
  if (!tagNameNode) return []

  const raw = doc.sliceString(node.from, node.to)
  const tagOffset = node.from
  const tagNameEnd = tagNameNode.to - tagOffset
  const attrs: ParsedAttr[] = []
  let i = tagNameEnd

  while (i < raw.length) {
    while (i < raw.length && /\s/.test(raw[i])) i++
    if (i >= raw.length || raw[i] === '>' || raw[i] === '/') break

    const nameStart = i
    while (i < raw.length && /[^\s=/>]/.test(raw[i])) i++
    const nameEnd = i
    const name = raw.slice(nameStart, nameEnd)
    if (!name) break

    while (i < raw.length && /\s/.test(raw[i])) i++

    let value: string | null = null
    let valueFrom = tagOffset + nameEnd
    let valueTo = tagOffset + nameEnd

    if (raw[i] === '=') {
      i++
      while (i < raw.length && /\s/.test(raw[i])) i++
      const quote = raw[i]
      if (quote === '"' || quote === "'") {
        i++
        const valueStart = i
        while (i < raw.length && raw[i] !== quote) i++
        value = raw.slice(valueStart, i)
        valueFrom = tagOffset + valueStart
        valueTo = tagOffset + i
        if (raw[i] === quote) i++
      } else {
        const valueStart = i
        while (i < raw.length && /[^\s/>]/.test(raw[i])) i++
        value = raw.slice(valueStart, i)
        valueFrom = tagOffset + valueStart
        valueTo = tagOffset + i
      }
    }

    attrs.push({
      name,
      value,
      nameFrom: tagOffset + nameStart,
      nameTo: tagOffset + nameEnd,
      valueFrom,
      valueTo,
    })
  }

  return attrs
}

function childTagNames(tagNode: any, doc: any): string[] {
  const elementNode = tagNode.name === 'OpenTag' ? tagNode.parent : tagNode
  if (!elementNode) return []

  const names: string[] = []
  const raw = doc.sliceString(elementNode.from, elementNode.to)
  const tagRe = /<([A-Za-z][\w-]*)\b/g
  let match
  while ((match = tagRe.exec(raw)) !== null) {
    names.push(match[1])
  }
  const ownTag = elementNode.getChild('OpenTag')?.getChild('TagName') || elementNode.getChild('TagName')
  if (ownTag && names[0] === doc.sliceString(ownTag.from, ownTag.to)) names.shift()
  return names
}

function isInsideInlineSvg(node: any, doc: any): boolean {
  let current = node.parent
  while (current) {
    const tagNode = current.getChild('OpenTag')?.getChild('TagName') || current.getChild('TagName')
    if (tagNode && doc.sliceString(tagNode.from, tagNode.to) === 'svg') return true
    current = current.parent
  }
  return false
}

function guiLintFn(view: EditorView): Diagnostic[] {
  const diagnostics: Diagnostic[] = []
  const code = view.state.doc.toString()
  const { tokens: definedTokens } = collectDefinitions(code)
  const modeAxesDecl = collectModes(pkgFiles ? code + pkgLibrary : code)
  // playground-uploaded assets are stored in assets.value as { '$img-1': blobUrl, ... }
  const definedAssets = new Set(Object.keys(assets.value).map(id => id.replace(/^\$/, '')))
  const doc = view.state.doc

  syntaxTree(view.state).iterate({
    enter(node) {
      const isTag = node.name === 'OpenTag' || node.name === 'SelfClosingTag'
      if (!isTag) return

      const tagNameNode = node.node.getChild('TagName')
      if (!tagNameNode) return
      const tagName = doc.sliceString(tagNameNode.from, tagNameNode.to)
      const insideInlineSvg = tagName !== 'svg' && isInsideInlineSvg(node.node, doc)
      if (insideInlineSvg) return

      // unknown element
      if (!VALID_ELEMENTS.has(tagName)) {
        diagnostics.push({
          from: tagNameNode.from,
          to: tagNameNode.to,
          severity: 'error',
          message: `Unknown element <${tagName}>. Valid elements: ${[...VALID_ELEMENTS].join(', ')}.`,
        })
        return false
      }

      const allowedAttrs = ATTRS_BY_ELEMENT.get(tagName)

      // check each attribute
      for (const attr of parseTagAttrs(node.node, doc)) {
        const attrName = attr.name

        if (allowedAttrs && !allowedAttrs.has(attrName) && tagName !== 'instance' && tagName !== 'variant' && !isModeAttr(tagName, attrName, modeAxesDecl)) {
          diagnostics.push({
            from: attr.nameFrom,
            to: attr.nameTo,
            severity: 'warning',
            message: `"${attrName}" is not a known attribute for <${tagName}>.`,
          })
        }

        if (attr.value === null) {
          if (!PRESENCE_ATTRS.has(attrName)) {
            diagnostics.push({
              from: attr.nameFrom,
              to: attr.nameTo,
              severity: 'error',
              message: `"${attrName}" needs a value. Only presence attributes can be written without one.`,
            })
          }
          continue
        }

        const attrVal = attr.value

        // enum validation
        const enumMap = ENUM_ATTRS[tagName]
        if (enumMap && enumMap[attrName] && !enumMap[attrName].has(attrVal)) {
          diagnostics.push({
            from: attr.valueFrom,
            to: attr.valueTo,
            severity: 'error',
            message: `"${attrVal}" is not valid for ${tagName}[${attrName}]. Expected: ${[...enumMap[attrName]].join(' | ')}.`,
          })
        }

        // undefined token / asset references ($name, not inside gradient/function calls)
        if (attrVal.startsWith('$') && !attrVal.includes('(')) {
          const refName = attrVal.slice(1)
          const expectsAsset = ASSET_REF_ATTRS.has(attrName)
          const expectsToken = TOKEN_REF_ATTRS.has(attrName) || !expectsAsset
          if (expectsAsset && !definedAssets.has(refName)) {
            diagnostics.push({
              from: attr.valueFrom,
              to: attr.valueTo,
              severity: 'warning',
              message: `Asset "$${refName}" is not uploaded. Add it via the Assets tab.`,
            })
          } else if (expectsToken && !definedTokens.has(refName)) {
            diagnostics.push({
              from: attr.valueFrom,
              to: attr.valueTo,
              severity: 'warning',
              message: `Token "$${refName}" is not defined in <tokens>.`,
            })
          }
        }
      }

      // missing required attributes
      if (tagName === 'gui') {
        const names = parseTagAttrs(node.node, doc).map(attr => attr.name)
        if (!names.includes('version')) {
          diagnostics.push({
            from: tagNameNode.from,
            to: tagNameNode.to,
            severity: 'warning',
            message: '<gui> is missing the required version attribute.',
          })
        }
      }

      const childTags = childTagNames(node.node, doc)
      if (tagName === 'gui') {
        const hasRootNode = childTags.some(t => CHILD_TAGS.has(t))
        if (!hasRootNode) {
          diagnostics.push({
            from: tagNameNode.from,
            to: tagNameNode.to,
            severity: 'error',
            message: '<gui> must contain a root layout node.',
          })
        }
      } else if (tagName === 'stack' && attrValue(node.node, doc, 'direction') === 'grid') {
        diagnostics.push({
          from: tagNameNode.from,
          to: tagNameNode.to,
          severity: 'warning',
          message: 'Prefer <grid> over <stack direction="grid">  the <grid> tag is cleaner and supports cols/rows/unit.',
        })
      } else if (tagName === 'frame' || tagName === 'img' || tagName === 'svg' || tagName === 'group') {
        if (!hasAttr(node.node, doc, 'w')) {
          diagnostics.push({
            from: tagNameNode.from,
            to: tagNameNode.to,
            severity: 'warning',
            message: `<${tagName}> should specify w.`,
          })
        }
        if (!hasAttr(node.node, doc, 'h')) {
          diagnostics.push({
            from: tagNameNode.from,
            to: tagNameNode.to,
            severity: 'warning',
            message: `<${tagName}> should specify h.`,
          })
        }
      } else if (tagName === 'text') {
        const hasValue = hasAttr(node.node, doc, 'value')
        const hasSegments = childTags.includes('segment')
        if (!hasValue && !hasSegments) {
          diagnostics.push({
            from: tagNameNode.from,
            to: tagNameNode.to,
            severity: 'error',
            message: '<text> must have either a value attribute or <segment> children.',
          })
        } else if (hasValue && hasSegments) {
          diagnostics.push({
            from: tagNameNode.from,
            to: tagNameNode.to,
            severity: 'error',
            message: '<text> must not have both a value attribute and <segment> children.',
          })
        }
      } else if (tagName === 'rect' || tagName === 'ellipse') {
        if (!hasAttr(node.node, doc, 'w')) {
          diagnostics.push({
            from: tagNameNode.from,
            to: tagNameNode.to,
            severity: 'warning',
            message: '<' + tagName + '> should specify w.',
          })
        }
        if (!hasAttr(node.node, doc, 'h')) {
          diagnostics.push({
            from: tagNameNode.from,
            to: tagNameNode.to,
            severity: 'warning',
            message: '<' + tagName + '> should specify h.',
          })
        }
      } else if (tagName === 'line') {
        if (!hasAttr(node.node, doc, 'fill')) {
          diagnostics.push({
            from: tagNameNode.from,
            to: tagNameNode.to,
            severity: 'warning',
            message: '<line> should specify fill.',
          })
        }
      }
    },
  })

  return diagnostics
}

// ─── CodeMirror theme ─────────────────────────────────────────────────────────

// Legible on the light cream surface  matches the spec/inspector token palette.
const guiHighlight = HighlightStyle.define([
  { tag: tags.tagName, color: '#2b6be4' },
  { tag: tags.attributeName, color: '#b7471d' },
  { tag: tags.attributeValue, color: '#1f7a43' },
  { tag: tags.string, color: '#1f7a43' },
  { tag: tags.comment, color: '#98978a', fontStyle: 'italic' },
  { tag: tags.angleBracket, color: '#9a988e' },
  { tag: tags.operator, color: '#9a988e' },
  { tag: tags.punctuation, color: '#9a988e' },
  { tag: tags.meta, color: '#98978a' },
])

const guiTheme = EditorView.theme({
  '&': {
    background: 'var(--bg)',
    color: '#55534c',
    height: '100%',
    fontSize: '12.5px',
  },
  '.cm-scroller': {
    fontFamily: '"Berkeley Mono", "Fira Code", "Cascadia Code", ui-monospace, monospace',
    lineHeight: '1.75',
    overflow: 'auto',
  },
  '.cm-content': {
    padding: '16px 0',
    caretColor: '#6366f1',
  },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: '#6366f1', borderLeftWidth: '2px' },
  '.cm-selectionBackground': { background: 'rgba(99,102,241,0.18)' },
  '&.cm-focused .cm-selectionBackground': { background: 'rgba(99,102,241,0.25)' },
  '.cm-activeLine': { background: 'rgba(16,16,16,0.035)' },
  '.cm-activeLineGutter': { background: 'rgba(16,16,16,0.035)' },
  '.cm-gutters': {
    background: 'var(--bg)',
    borderRight: '1px solid var(--border-subtle)',
    color: 'var(--text-dim)',
  },
  '.cm-lineNumbers .cm-gutterElement': { padding: '0 12px 0 8px', minWidth: '36px' },
  '.cm-foldGutter .cm-gutterElement': {
    color: 'var(--text-dim)',
    cursor: 'pointer',
    padding: '0 4px',
  },
  '.cm-foldGutter .cm-gutterElement:hover': { color: 'var(--text-muted)' },
  '.cm-lintGutter': { width: '16px' },
  '.cm-lintGutter .cm-gutterElement': { padding: '0 2px' },

  // lint underlines
  '.cm-lintRange-error': { backgroundImage: 'none', textDecoration: 'underline 2px #f87171' },
  '.cm-lintRange-warning': { backgroundImage: 'none', textDecoration: 'underline 1.5px #fb923c' },

  // tooltip / autocomplete
  '.cm-tooltip': {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: '6px',
    boxShadow: '0 8px 24px rgba(16,16,16,0.12)',
  },
  '.cm-tooltip-autocomplete > ul': { fontFamily: '"Berkeley Mono", ui-monospace, monospace', fontSize: '12px' },
  '.cm-tooltip-autocomplete > ul > li': { padding: '4px 12px', color: '#55534c' },
  '.cm-tooltip-autocomplete > ul > li[aria-selected]': { background: 'var(--surface-strong)', color: 'var(--ink)' },
  '.cm-completionLabel': { color: '#2b6be4' },
  '.cm-completionDetail': { color: '#98978a', fontStyle: 'italic', marginLeft: '8px' },

  // lint panel
  '.cm-diagnostic': { padding: '4px 8px', fontSize: '12px', fontFamily: 'var(--sans)', lineHeight: '1.5' },
  '.cm-diagnostic-error': { borderLeft: '2px solid #f87171' },
  '.cm-diagnostic-warning': { borderLeft: '2px solid #fb923c' },
  '.cm-diagnosticText': { color: 'var(--ink)' },

  // fold placeholder
  '.cm-foldPlaceholder': {
    background: 'var(--border)',
    border: '1px solid var(--border)',
    borderRadius: '3px',
    color: 'var(--text-dim)',
    padding: '0 6px',
  },
}, { dark: false })

// ─── editor setup ─────────────────────────────────────────────────────────────

const activeTab = ref<'gui' | 'assets'>('gui')

const editorEl = ref<HTMLElement | null>(null)
const previewEl = ref<HTMLElement | null>(null)
const fileInputEl = ref<HTMLInputElement | null>(null)
const guiFileInputEl = ref<HTMLInputElement | null>(null)
const parseError = ref('')
const renderIssue = ref<RenderIssue | null>(null)

// ─── open package ─────────────────────────────────────────────────────────────
// An opened .gui package stays a package: every screen, its library.guix and
// assets/ go to the renderer together, so names the library declares resolve.
// The editor shows one page at a time; `pkgDocs` keeps each page's markup, edits
// included, keyed by the renderer's page name.
interface PkgPage { name: string; library: boolean }
let pkgFiles: Record<string, Uint8Array> | null = null
let pkgLibrary = ''
const pkgDocs: Record<string, string> = {}
const pkgPages = ref<PkgPage[]>([])
const pkgPage = ref<string | null>(null)
// Set while the editor is filled by a page switch, so that fill is not re-rendered.
let fillingEditor = false
// Asset path ("assets/hero.webp") → object URL for the thumbnails; the bytes
// themselves go into the package the preview draws, as in a real .gui file.
const assets = ref<Record<string, string>>({})
const assetBytes = new Map<string, Uint8Array>()
const copiedId = ref('')

// ─── token modes (RFC-0037) ───────────────────────────────────────────────────
// Declared mode axes found in the current code, plus the active value per axis.
// Drives the mode-switcher controls in the preview header.
type ModeAxis = { name: string; values: string[]; default: string }
const modeAxes = ref<ModeAxis[]>([])
const activeMode = ref<Record<string, string>>({})
let assetCounter = 0
// The preview is a <gui-embed> (the native renderer as WebAssembly) with its own
// pan/zoom and auto-fit; we only reach into its <gui-canvas> to load and select.
let embedEl: (HTMLElement & { canvas: GuiCanvas; fit(): void }) | null = null
let editorView: EditorView | null = null
let lastAttrValFrom = -1

// ─── inspect hover ────────────────────────────────────────────────────────────

// OpenTag/SelfClosingTag start position → DFS node index
// Keyed by the exact character offset of '<' in the source, so it's immune to
// attribute value content, multi-line tags, and reformatting.
let nodePosMap: Map<number, number> = new Map()

const GUI_NODE_TAGS = new Set(['frame', 'stack', 'row', 'col', 'grid', 'group', 'text', 'img', 'rect', 'ellipse', 'line', 'instance'])

// Walk the syntax tree in document order (= DFS pre-order) and map each GUI
// element's opening-tag start position to the index it will occupy in
// the canvas document's layer elements, in the same order.
function buildNodePosMap(view: EditorView) {
  const map: Map<number, number> = new Map()
  const state = view.state
  let idx = 0
  syntaxTree(state).iterate({
    enter(nodeRef) {
      if (nodeRef.name !== 'OpenTag' && nodeRef.name !== 'SelfClosingTag') return
      const tn = nodeRef.node.getChild('TagName')
      if (!tn) return
      if (GUI_NODE_TAGS.has(state.doc.sliceString(tn.from, tn.to))) {
        map.set(nodeRef.from, idx++)
      }
    },
  })
  nodePosMap = map
}

function setInspectHighlight(idx: number) {
  const canvas = embedEl?.canvas
  if (!canvas || !canvas.document) return
  if (idx < 0) { canvas.select(null); return }
  let i = 0
  let id: string | null = null
  const walk = (el: Element) => {
    for (const child of Array.from(el.children)) {
      if (id) return
      if (GUI_NODE_TAGS.has(child.localName)) {
        if (i++ === idx) { id = canvas.idOf(child); return }
      }
      walk(child)
    }
  }
  walk(canvas.document.documentElement)
  canvas.select(id)
}

function clearInspectHighlight() {
  setInspectHighlight(-1)
}

const splitPct = ref(65)

function startDrag(e: MouseEvent) {
  const bodyEl = (e.currentTarget as HTMLElement).parentElement!
  const startX = e.clientX
  const startPct = splitPct.value

  function onMove(ev: MouseEvent) {
    const dx = ev.clientX - startX
    const totalW = bodyEl.clientWidth
    splitPct.value = Math.min(80, Math.max(20, startPct + (dx / totalW) * 100))
  }

  function onUp() {
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onUp)
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
  }

  document.body.style.cursor = 'col-resize'
  document.body.style.userSelect = 'none'
  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onUp)
}

function loadGuiCode(code: string) {
  if (!editorView) return
  editorView.dispatch({
    changes: { from: 0, to: editorView.state.doc.length, insert: code },
  })
}

function closePackage() {
  pkgFiles = null
  pkgLibrary = ''
  for (const k of Object.keys(pkgDocs)) delete pkgDocs[k]
  pkgPages.value = []
  pkgPage.value = null
}

/** Fill the editor with a page's markup without drawing it again. */
function fillEditor(code: string) {
  fillingEditor = true
  loadGuiCode(code)
  fillingEditor = false
}

/** Open a .gui package as a whole and show its first page. */
async function openPackage(files: Record<string, Uint8Array>, bytes: Uint8Array) {
  const canvas = embedEl?.canvas
  if (!canvas) return
  pkgFiles = files
  for (const k of Object.keys(pkgDocs)) delete pkgDocs[k]
  clearRenderError()
  try {
    await canvas.loadBytes(bytes)
  } catch (err) {
    showRenderError(String((err as Error)?.message ?? err))
  }
  pkgPages.value = canvas.pages.map(p => ({ name: p.name, library: p.library }))
  // Page names are the package's file names, with or without the extension.
  const decoder = new TextDecoder()
  for (const pg of pkgPages.value) {
    const file = files[pg.name] ?? files[pg.name + '.guix'] ?? files[pg.name.replace(/\/?$/, '')]
    if (file) pkgDocs[pg.name] = decoder.decode(file)
  }
  // The shared declarations: library.guix, or every file under library/.
  pkgLibrary = Object.keys(files)
    .filter(n => n === 'library.guix' || (n.startsWith('library/') && n.endsWith('.guix')))
    .map(n => decoder.decode(files[n]))
    .join('\n')
  pkgPage.value = canvas.page ?? pkgPages.value[0]?.name ?? null
  fillEditor(pkgPage.value ? pkgDocs[pkgPage.value] ?? canvas.source : canvas.source)
  syncModes((pkgPage.value ? pkgDocs[pkgPage.value] ?? '' : '') + pkgLibrary)
  if (editorView) buildNodePosMap(editorView)
}

function switchPage(name: string) {
  const canvas = embedEl?.canvas
  if (!canvas || !pkgFiles || name === pkgPage.value || !pkgPages.value.some(p => p.name === name)) return
  if (debounceTimer) { clearTimeout(debounceTimer); debounceTimer = null }
  if (pkgPage.value && editorView) pkgDocs[pkgPage.value] = editorView.state.doc.toString()
  pkgPage.value = name
  clearInspectHighlight()
  clearRenderError()
  canvas.page = name
  fillEditor(pkgDocs[name] ?? '')
  syncModes((pkgDocs[name] ?? '') + pkgLibrary)
  if (editorView) buildNodePosMap(editorView)
}

function mimeForExt(ext: string): string {
  if (ext === 'svg') return 'image/svg+xml'
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg'
  return `image/${ext}`
}

function onGuiFileUpload(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  ;(e.target as HTMLInputElement).value = ''

  const reader = new FileReader()
  reader.onload = async ev => {
    const bytes = new Uint8Array(ev.target!.result as ArrayBuffer)

    // Detect ZIP by magic bytes PK (0x50 0x4B)
    const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b

    if (!isZip) {
      // Plain .guix  read as text
      closePackage()
      loadGuiCode(new TextDecoder().decode(bytes))
      return
    }

    // .gui package: kept whole, so its library and every screen come along.
    unzip(bytes, (err, data) => {
      if (err) return
      if (!Object.keys(data).some(name => name.endsWith('.guix'))) return
      for (const url of Object.values(assets.value)) URL.revokeObjectURL(url)
      assets.value = {}
      assetBytes.clear()
      void openPackage(data, bytes)

      // Build assetMap keyed by path  "assets/hero.webp" → blob URL (RFC 0031)
      const newAssets: Record<string, string> = {}
      for (const [name, fileBytes] of Object.entries(data)) {
        if (!name.startsWith('assets/')) continue
        const ext = name.split('.').pop() || 'png'
        const blob = new Blob([fileBytes], { type: mimeForExt(ext) })
        newAssets[name] = URL.createObjectURL(blob)
        assetBytes.set(name, fileBytes)
      }

      if (Object.keys(newAssets).length) {
        assets.value = { ...assets.value, ...newAssets }
      }
    })
  }
  reader.readAsArrayBuffer(file)
}

function onFileUpload(e: Event) {
  const files = (e.target as HTMLInputElement).files
  if (!files) return
  for (const file of Array.from(files)) {
    const reader = new FileReader()
    reader.onload = ev => {
      const ext = (file.name.split('.').pop() || 'png').toLowerCase()
      const id = `assets/upload-${++assetCounter}.${ext}`
      const bytes = new Uint8Array(ev.target!.result as ArrayBuffer)
      assetBytes.set(id, bytes)
      assets.value = { ...assets.value, [id]: URL.createObjectURL(new Blob([bytes], { type: mimeForExt(ext) })) }
    }
    reader.readAsArrayBuffer(file)
  }
  // reset so same file can be re-uploaded
  ;(e.target as HTMLInputElement).value = ''
}

let copyTimer: ReturnType<typeof setTimeout> | null = null
function copyId(id: string) {
  navigator.clipboard.writeText(id)
  copiedId.value = id
  if (copyTimer) clearTimeout(copyTimer)
  copyTimer = setTimeout(() => { copiedId.value = '' }, 1500)
}

function deleteAsset(id: string) {
  const map = { ...assets.value }
  if (map[id]) URL.revokeObjectURL(map[id])
  delete map[id]
  assetBytes.delete(id)
  assets.value = map
}

// Reconcile the mode-switcher state with the axes declared in `code`. Keeps any
// still-valid selection, otherwise falls back to the axis default. Mutates the
// activeMode object in place so it stays a stable reactive reference (avoiding a
// re-render loop with runRender).
function syncModes(code: string) {
  const axes = collectModes(code)
  modeAxes.value = axes
  const valid = new Set(axes.map(a => a.name))
  for (const key of Object.keys(activeMode.value)) {
    if (!valid.has(key)) delete activeMode.value[key]
  }
  for (const axis of axes) {
    const prev = activeMode.value[axis.name]
    if (!prev || axis.values.indexOf(prev) === -1) activeMode.value[axis.name] = axis.default
  }
}

function rerenderCurrent() {
  runRender(editorView?.state.doc.toString() ?? '')
}

// ─── render errors ────────────────────────────────────────────────────────────
// The renderer reports every problem in one "; "-joined message, often hundreds
// of repeats of the same few undeclared names. Fold it into something readable.
interface RenderIssue { title: string; hint: string; names: string[]; lines: string[]; more: number }
const MAX_LISTED = 12

function summarizeRenderError(raw: string): { issue: RenderIssue; short: string } {
  const parts = [...new Set(raw.split(/;\s*|\n/).map(p => p.trim()).filter(Boolean))]
  const tokens = new Set<string>()
  const styles = new Set<string>()
  const other: string[] = []
  for (const p of parts) {
    const t = p.match(/uses token '([^']+)', which is not declared/)
    const st = p.match(/uses text style '([^']+)', which is not declared/)
    if (t) tokens.add(t[1])
    else if (st) styles.add(st[1])
    else other.push(p)
  }
  if (tokens.size || styles.size) {
    const bits: string[] = []
    if (tokens.size) bits.push(`${tokens.size} token${tokens.size === 1 ? '' : 's'}`)
    if (styles.size) bits.push(`${styles.size} text style${styles.size === 1 ? '' : 's'}`)
    const names = [...tokens, ...[...styles].map(s => `text-style="${s}"`)]
    return {
      short: `${bits.join(' and ')} not declared`,
      issue: {
        title: `${bits.join(' and ')} used but not declared`,
        hint: [
          tokens.size ? 'Declare tokens in a <code>&lt;tokens&gt;</code> block' : '',
          styles.size ? `${tokens.size ? 'text styles' : 'Declare text styles'} in a <code>&lt;styles&gt;</code> block` : ''
        ].filter(Boolean).join(' and ') + (pkgFiles
          ? ', in this page or in the package\'s <code>library.guix</code>.'
          : ', at the top of <code>&lt;gui&gt;</code> before the first frame.'),
        names: names.slice(0, MAX_LISTED),
        lines: other.slice(0, 3),
        more: Math.max(0, names.length - MAX_LISTED)
      }
    }
  }
  return {
    short: (other[0] ?? 'render error').slice(0, 120),
    issue: { title: 'This document can\'t be drawn', hint: '', names: [], lines: other.slice(0, 6), more: Math.max(0, other.length - 6) }
  }
}

function showRenderError(raw: string) {
  const { issue, short } = summarizeRenderError(raw)
  parseError.value = short
  renderIssue.value = issue
}

function clearRenderError() {
  parseError.value = ''
  renderIssue.value = null
}

async function runRender(code: string) {
  const canvas = embedEl?.canvas
  if (!canvas) return
  clearInspectHighlight()
  syncModes(pkgFiles ? code + pkgLibrary : code)
  if (pkgFiles && pkgPage.value) {
    // The page's markup changed; the package engine (library, assets) stays loaded.
    pkgDocs[pkgPage.value] = code
    canvas.source = code
    canvas.mode = { ...activeMode.value }
    if (editorView) buildNodePosMap(editorView)
    return
  }
  try {
    if (assetBytes.size) {
      // Markup plus its assets, drawn as the .gui package they would ship in.
      const files: Record<string, Uint8Array> = { 'design.guix': strToU8(code) }
      for (const [path, bytes] of assetBytes) files[path] = bytes
      await canvas.loadBytes(zipSync(files, { level: 0 }))
    } else {
      await canvas.loadMarkup(code)
    }
    canvas.mode = { ...activeMode.value }
    clearRenderError()
  } catch (err) {
    showRenderError(String((err as Error)?.message ?? err) || 'render error')
  }
  if (editorView) buildNodePosMap(editorView)
}

// watch assets changes and re-render
watch(assets, () => {
  if (pkgFiles) { void syncPackageAssets(); return }
  runRender(editorView?.state.doc.toString() ?? '')
}, { deep: true })

/**
 * An image added to or removed from an open package: rebuild the package with
 * the current markup of every page and reopen it on the same page.
 */
async function syncPackageAssets() {
  const canvas = embedEl?.canvas
  if (!canvas || !pkgFiles) return
  const inPackage = Object.keys(pkgFiles).filter(n => n.startsWith('assets/')).sort().join('|')
  const now = [...assetBytes.keys()].sort().join('|')
  if (inPackage === now) return
  if (pkgPage.value && editorView) pkgDocs[pkgPage.value] = editorView.state.doc.toString()
  const files: Record<string, Uint8Array> = {}
  for (const [name, bytes] of Object.entries(pkgFiles)) if (!name.startsWith('assets/')) files[name] = bytes
  for (const pg of pkgPages.value) {
    const name = pkgFiles[pg.name] ? pg.name : pkgFiles[pg.name + '.guix'] ? pg.name + '.guix' : null
    if (name && pkgDocs[pg.name] != null) files[name] = strToU8(pkgDocs[pg.name])
  }
  for (const [path, bytes] of assetBytes) files[path] = bytes
  const page = pkgPage.value
  const docs = { ...pkgDocs }
  await openPackage(files, zipSync(files, { level: 0 }))
  Object.assign(pkgDocs, docs)
  if (page && page !== pkgPage.value && pkgPages.value.some(p => p.name === page)) switchPage(page)
}

let debounceTimer: ReturnType<typeof setTimeout> | null = null
function onCodeChange(code: string) {
  if (fillingEditor) return
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => runRender(code), 280)
}

function formatCode() {
  if (!editorView) return
  const code = editorView.state.doc.toString()
  try {
    const formatted = xmlFormat(code, {
      indentation: '  ',
      collapseContent: true,
      lineSeparator: '\n',
      whiteSpaceAtEndOfSelfclosingTag: true,
    })
    editorView.dispatch({
      changes: { from: 0, to: editorView.state.doc.length, insert: formatted },
    })
  } catch {
    // leave as-is if XML is unparseable
  }
}

onMounted(() => {
  if (!editorEl.value) return

  editorView = new EditorView({
    state: EditorState.create({
      doc: SAMPLE,
      extensions: [
        lineNumbers(),
        lintGutter(),
        foldGutter(),
        history(),
        drawSelection(),
        dropCursor(),
        indentOnInput(),
        highlightActiveLine(),
        xml({ elements: GUI_ELEMENTS }),
        xmlLanguage.data.of({ autocomplete: guiAttrNameCompletion }),
        xmlLanguage.data.of({ autocomplete: guiAttrValueCompletion }),
        closeBrackets(),
        autocompletion({ activateOnTyping: true }),
        linter(guiLintFn, { delay: 400 }),
        syntaxHighlighting(guiHighlight),
        guiTheme,
        keymap.of([
          { key: 'Shift-Alt-f', run: () => { formatCode(); return true } },
          indentWithTab,
          ...closeBracketsKeymap,
          ...defaultKeymap,
          ...historyKeymap,
          ...foldKeymap,
          ...completionKeymap,
        ]),
        EditorView.domEventHandlers({
          mousemove(event, view) {
            // Lazily build on first hover (syntax tree ready by then)
            if (nodePosMap.size === 0) buildNodePosMap(view)
            const pos = view.posAtCoords({ x: event.clientX, y: event.clientY })
            if (pos === null) { clearInspectHighlight(); return }
            // Walk up the syntax tree from the cursor to find the enclosing tag
            let node = syntaxTree(view.state).resolveInner(pos, -1)
            while (node.parent && node.name !== 'OpenTag' && node.name !== 'SelfClosingTag') {
              node = node.parent
            }
            if (node.name !== 'OpenTag' && node.name !== 'SelfClosingTag') {
              clearInspectHighlight(); return
            }
            const idx = nodePosMap.get(node.from)
            setInspectHighlight(idx !== undefined ? idx : -1)
          },
          mouseleave(_event, _view) {
            clearInspectHighlight()
          },
        }),
        EditorView.updateListener.of(update => {
          if (update.docChanged) {
            onCodeChange(update.state.doc.toString())
            buildNodePosMap(update.view)
          }

          if (!update.selectionSet && !update.docChanged) return
          const pos = update.state.selection.main.head

          // Find which AttributeValue node (if any) the cursor is now inside
          let node = syntaxTree(update.state).resolveInner(pos, -1)
          while (node && node.name !== 'AttributeValue') node = node.parent!
          const currentFrom = node?.name === 'AttributeValue' ? node.from : -1

          // "" or ''  the value content is empty (node is just the two quote chars)
          const isEmpty = node?.name === 'AttributeValue' && (node.to - node.from) <= 2

          if (currentFrom !== -1) {
            // cursor is inside an AttributeValue
            if (currentFrom !== lastAttrValFrom || isEmpty) {
              lastAttrValFrom = currentFrom
              startCompletion(update.view)
            }
          } else {
            lastAttrValFrom = -1

            // always trigger attribute name completions when cursor is anywhere in a tag body
            let tagNode = syntaxTree(update.state).resolveInner(pos, -1)
            while (
              tagNode &&
              tagNode.name !== 'OpenTag' &&
              tagNode.name !== 'SelfClosingTag' &&
              tagNode.name !== 'Document'
            ) tagNode = tagNode.parent!

            if (tagNode?.name === 'OpenTag' || tagNode?.name === 'SelfClosingTag') {
              startCompletion(update.view)
            }
          }
        }),
      ],
    }),
    parent: editorEl.value,
  })

  // The preview: one <gui-embed> filling the pane. Its own ResizeObserver
  // keeps it fitted while the split divider is dragged.
  if (previewEl.value) {
    const embed = document.createElement('gui-embed') as unknown as HTMLElement & { canvas: GuiCanvas; fit(): void }
    embed.setAttribute('zoom', '')
    embed.setAttribute('grid', '')
    embed.style.cssText = 'display:block;width:100%;height:100%'
    // An empty script keeps <gui-embed> from waiting on inline content of its own.
    const script = document.createElement('script')
    script.type = 'application/gui'
    embed.appendChild(script)
    previewEl.value.appendChild(embed)
    embedEl = embed
    embed.canvas.addEventListener('error', ev => {
      showRenderError(String((ev as CustomEvent<{ message: string }>).detail.message))
    })
    embed.canvas.addEventListener('render', clearRenderError)
  }

  runRender(SAMPLE)
})

onBeforeUnmount(() => {
  editorView?.destroy()
  for (const url of Object.values(assets.value)) URL.revokeObjectURL(url)
})
</script>

<style scoped>
.pg-shell {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  background: var(--bg);
}

.pg-body {
  flex: 1;
  display: flex;
  min-height: 0;
}

.pg-divider {
  position: relative;
  width: 1px;
  background: var(--border);
  flex-shrink: 0;
  cursor: col-resize;
  z-index: 10;
}

.pg-divider::after {
  content: '';
  position: absolute;
  inset: 0 -4px;
}

.pg-pane {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.pg-left-col {
  flex: 0 0 65%;
  min-width: 20%;
  max-width: 80%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.pg-preview-pane {
  flex: 0 0 35%;
  min-width: 20%;
  max-width: 80%;
}

/* ─── tab bar ─── */
.pg-tab-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
  padding: 0 16px 0 0;
}

.pg-tabs {
  display: flex;
}

.pg-tab {
  font-size: 11px;
  font-family: var(--mono);
  color: var(--text-dim);
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  padding: 10px 16px;
  cursor: pointer;
  letter-spacing: 0.04em;
  transition: color 150ms ease, border-color 150ms ease;
  margin-bottom: -1px;
}

.pg-tab:hover { color: var(--text); }

.pg-tab.active {
  color: var(--text);
  border-bottom-color: var(--text);
}

.pg-tab-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

/* preview pane header (reused for right side) */
.pg-header-controls {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.pg-header-controls .pg-mode-select {
  max-width: 200px;
  text-overflow: ellipsis;
}

.pg-canvas-hint {
  position: absolute;
  left: 12px;
  bottom: 10px;
  z-index: 2;
  pointer-events: none;
  font-size: 10px;
  font-family: var(--mono);
  color: var(--text-dim);
  background: rgba(250, 250, 248, 0.85);
  padding: 3px 7px;
  border-radius: 4px;
}

.pg-pane-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.pg-pane-label {
  font-size: 11px;
  color: var(--text-dim);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

/* ─── token-mode switcher ─── */
.pg-modes {
  display: flex;
  align-items: center;
  gap: 12px;
}

.pg-mode {
  display: flex;
  align-items: center;
  gap: 6px;
}

.pg-mode-name {
  font-size: 10px;
  font-family: var(--mono);
  color: var(--text-dim);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.pg-mode-select {
  font-size: 11px;
  font-family: var(--mono);
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 4px;
  padding: 2px 6px;
  cursor: pointer;
  transition: border-color 150ms ease;
}

.pg-mode-select:hover {
  border-color: var(--text-dim);
}

/* ─── tab content ─── */
.pg-tab-content {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.pg-tab-content.hidden { display: none; }

.pg-hint {
  font-size: 11px;
  color: var(--text-dim);
  font-family: var(--sans);
  transition: color 180ms ease;
}

.pg-hint--error {
  color: #f87171;
}

.pg-format-btn {
  font-size: 11px;
  font-family: var(--mono);
  color: var(--text-dim);
  background: none;
  border: 1px solid var(--border);
  border-radius: 4px;
  padding: 2px 8px;
  cursor: pointer;
  transition: color 150ms ease, border-color 150ms ease;
  letter-spacing: 0.04em;
}

.pg-format-btn:hover {
  color: var(--text);
  border-color: var(--text-dim);
}

.pg-editor-mount {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* make CodeMirror fill the pane */
.pg-editor-mount :deep(.cm-editor) {
  height: 100%;
}
.pg-editor-mount :deep(.cm-scroller) {
  flex: 1;
  min-height: 0;
}

.pg-preview-wrap {
  flex: 1;
  position: relative;
  display: flex;
  min-height: 0;
}

/* <gui-embed> paints its own full-size error text over the last good render;
   the playground shows the folded card below instead. */
.pg-preview :deep(.gui-embed-error) { display: none !important; }

.pg-render-error {
  position: absolute;
  inset: 0;
  z-index: 3;
  overflow: auto;
  padding: 28px;
  background: rgba(250, 250, 248, 0.94);
  backdrop-filter: blur(2px);
  font-family: var(--sans);
  color: var(--text);
}
.pg-render-error-title {
  margin: 0 0 6px;
  font-size: 14px;
  font-weight: 600;
  color: #b42318;
}
.pg-render-error-hint {
  margin: 0 0 14px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--text-dim);
}
.pg-render-error-hint :deep(code), .pg-render-error-names code {
  font-family: var(--mono);
  font-size: 12px;
}
.pg-render-error-names {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.pg-render-error-names li {
  padding: 3px 8px;
  border-radius: 6px;
  background: rgba(180, 35, 24, 0.07);
  border: 1px solid rgba(180, 35, 24, 0.18);
  color: #8a1c12;
}
.pg-render-error-lines {
  margin: 0;
  padding-left: 18px;
  font-family: var(--mono);
  font-size: 12px;
  line-height: 1.6;
  color: #8a1c12;
}
.pg-render-error-more {
  margin: 10px 0 0;
  font-size: 12px;
  color: var(--text-dim);
}

.pg-preview {
  flex: 1;
  position: relative;
  overflow: hidden;
  background-color: var(--bg);
  background-image: radial-gradient(rgba(16, 16, 16, 0.14) 1px, transparent 1.4px);
  background-size: 18px 18px;
  background-position: center;
}

.pg-kit-error {
  flex-shrink: 0;
  padding: 8px 16px;
  font-size: 11px;
  font-family: var(--mono);
  color: #f87171;
  background: rgba(248, 113, 113, 0.08);
  border-bottom: 1px solid rgba(248, 113, 113, 0.3);
}

/* ─── assets panel ─── */
.pg-assets-panel {
  overflow-y: auto;
}

.pg-assets-list {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 10px;
  padding: 16px;
}

.pg-assets-empty {
  font-size: 12px;
  color: var(--text-dim);
  font-family: var(--sans);
}

.pg-assets-empty code {
  font-size: 11px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 3px;
  padding: 1px 5px;
  color: var(--text-muted);
}

.pg-asset-item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 6px;
  transition: border-color 150ms ease;
  flex-shrink: 0;
}

.pg-asset-item:hover {
  border-color: var(--text-dim);
}

.pg-asset-item.copied {
  border-color: #6366f1;
}

.pg-asset-delete {
  position: absolute;
  top: 3px;
  right: 3px;
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 3px;
  color: var(--text-dim);
  font-size: 11px;
  line-height: 1;
  cursor: pointer;
  opacity: 0;
  transition: opacity 120ms ease, color 120ms ease;
  padding: 0;
}

.pg-asset-item:hover .pg-asset-delete {
  opacity: 1;
}

.pg-asset-delete:hover {
  color: #f87171;
  border-color: #f87171;
}

.pg-asset-thumb {
  width: 48px;
  height: 48px;
  object-fit: cover;
  border-radius: 3px;
  display: block;
  cursor: pointer;
}

.pg-asset-id {
  font-size: 10px;
  color: var(--text-dim);
  font-family: var(--mono);
  max-width: 60px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pg-asset-item.copied .pg-asset-id {
  color: #6366f1;
}
</style>
