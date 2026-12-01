<template>
  <div class="blog-body">
    <template v-for="(block, i) in body" :key="i">
      <p v-if="block.type === 'p'" class="b-p" v-html="block.text" />
      <h2 v-else-if="block.type === 'h2'" class="b-h2">{{ block.text }}</h2>
      <h3 v-else-if="block.type === 'h3'" class="b-h3">{{ block.text }}</h3>
      <ul v-else-if="block.type === 'list'" class="b-list">
        <li v-for="(item, j) in block.items" :key="j" v-html="item" />
      </ul>
      <blockquote v-else-if="block.type === 'quote'" class="b-quote" v-html="block.text" />
      <div v-else-if="block.type === 'code'" class="b-wide">
        <DocCode :code="block.code" :lang="block.lang" :label="block.label" />
      </div>
      <div v-else-if="block.type === 'callout'" class="b-callout" :class="`b-callout-${block.tone}`">
        <span class="b-callout-tag">{{ block.tone === 'do' ? 'Do' : "Don't" }}</span>
        <p v-html="block.text" />
      </div>
      <table v-else-if="block.type === 'table'" class="b-table">
        <thead>
          <tr><th v-for="(h, j) in block.head" :key="j">{{ h }}</th></tr>
        </thead>
        <tbody>
          <tr v-for="(row, j) in block.rows" :key="j">
            <td v-for="(cell, k) in row" :key="k" v-html="cell" />
          </tr>
        </tbody>
      </table>
      <figure v-else-if="block.type === 'image'" class="b-img b-wide">
        <img :src="block.src" :alt="block.alt" loading="lazy" decoding="async" />
        <figcaption v-if="block.caption" v-html="block.caption" />
      </figure>
      <!-- A live .gui: drawn by <gui-embed> in the browser, with its markup
           beside it so the reader sees the file and the pixels together. -->
      <figure v-else-if="block.type === 'gui'" class="b-gui b-wide">
        <div class="b-gui-stage" :style="{ height: `${block.height ?? 320}px` }">
          <ClientOnly>
            <GuiLive :code="block.code" />
          </ClientOnly>
        </div>
        <details class="b-gui-src">
          <summary>View the .gui markup</summary>
          <DocCode :code="block.code" lang="xml" />
        </details>
        <figcaption v-if="block.caption">{{ block.caption }}</figcaption>
      </figure>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { BlogBlock } from '~/lib/blog-data'

defineProps<{ body: BlogBlock[] }>()
</script>

<style scoped>
.blog-body { max-width: 680px; margin: 0 auto; }

.b-p {
  font-family: var(--sans);
  font-size: 17px;
  line-height: 1.75;
  color: var(--body, var(--text));
  margin: 0 0 22px;
}
.blog-body :deep(strong) { color: var(--ink); font-weight: 600; }
.blog-body :deep(a) { color: var(--ink); text-decoration-thickness: 1px; text-underline-offset: 3px; }
.blog-body :deep(code) { font-family: var(--mono); font-size: 0.86em; color: var(--ink); }

.b-h2 {
  font-family: var(--display);
  font-weight: var(--display-weight);
  font-size: 28px;
  letter-spacing: -0.02em;
  line-height: 1.2;
  color: var(--ink);
  margin: 44px 0 14px;
}

.b-h3 {
  font-family: var(--sans);
  font-weight: 600;
  font-size: 19px;
  line-height: 1.3;
  color: var(--ink);
  margin: 32px 0 10px;
}

.b-list {
  font-family: var(--sans);
  font-size: 17px;
  line-height: 1.7;
  color: var(--body, var(--text));
  margin: 0 0 24px;
  padding-left: 22px;
}
.b-list li { margin-bottom: 10px; }

.b-quote {
  font-family: var(--display);
  font-size: 26px;
  line-height: 1.35;
  letter-spacing: -0.015em;
  color: var(--ink);
  margin: 36px 0;
  padding-left: 22px;
  border-left: 2px solid var(--ink);
}

.b-wide { margin: 28px -40px; }

.b-callout {
  display: flex;
  gap: 14px;
  align-items: baseline;
  padding: 16px 18px;
  margin: 28px 0;
  border: 1px solid var(--hairline);
  border-radius: 12px;
  background: var(--surface-card);
}
.b-callout p { margin: 0; font-family: var(--sans); font-size: 15px; line-height: 1.6; color: var(--body, var(--text)); }
.b-callout-tag {
  font-family: var(--sans);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  flex: none;
}

.b-table { width: 100%; border-collapse: collapse; margin: 0 0 28px; font-family: var(--sans); font-size: 14px; }
.b-table th, .b-table td { text-align: left; padding: 10px 12px; border-bottom: 1px solid var(--hairline); }
.b-table th { font-weight: 600; color: var(--ink); }

.b-img img { display: block; width: 100%; height: auto; border-radius: 16px; background: var(--surface-card); }
.b-img figcaption { padding: 12px 4px 0; font-family: var(--sans); font-size: 13px; line-height: 1.5; color: var(--muted); }
.b-img figcaption :deep(a) { color: var(--muted); }

.b-gui { border: 1px solid var(--hairline); border-radius: 16px; overflow: hidden; background: var(--surface-card); }
.b-gui-stage { position: relative; }
.b-gui-src { border-top: 1px solid var(--hairline); }
.b-gui-src summary {
  cursor: pointer;
  padding: 12px 18px;
  font-family: var(--sans);
  font-size: 13px;
  color: var(--muted);
}
.b-gui-src summary:hover { color: var(--ink); }
.b-gui-src :deep(.doc-code), .b-gui-src :deep(pre) { margin: 0; border-radius: 0; }
.b-gui figcaption {
  padding: 12px 18px;
  border-top: 1px solid var(--hairline);
  font-family: var(--sans);
  font-size: 13px;
  color: var(--muted);
}

@media (max-width: 800px) {
  .b-wide { margin: 24px 0; }
  .b-p, .b-list { font-size: 16px; }
}
</style>
