<template>
  <DocShell title="Changelog" overview="/changelog" :groups="navGroups">
    <header class="doc-header">
      <p class="doc-eyebrow">dotgui · Changelog</p>
      <h1 class="doc-title">Changelog</h1>
      <p class="doc-desc">
        What shipped in the .gui format and its tools, newest first. Format changes link to the
        RFC that decided them. Also available as an <a href="/changelog.xml">RSS feed</a> and as
        <a href="/changelog.md">plain markdown</a>.
      </p>
    </header>

    <section v-for="month in months" :id="month.key" :key="month.key" class="month">
      <h2 class="month-label">{{ month.label }}</h2>

      <article v-for="e in month.items" :id="e.id" :key="e.id" class="entry">
        <div class="entry-meta">
          <a :href="`#${e.id}`" class="entry-date"><time :datetime="e.date">{{ formatChangelogDate(e.date) }}</time></a>
          <div class="entry-areas">
            <span v-for="a in e.areas" :key="a" class="area" :data-area="a">{{ changelogAreaLabels[a] }}</span>
          </div>
        </div>

        <div class="entry-body">
          <h3 class="entry-title">{{ e.title }}</h3>
          <div v-if="e.versions.length" class="entry-versions">
            <code v-for="v in e.versions" :key="v" class="version">{{ v }}</code>
          </div>
          <p class="entry-summary" v-html="e.summary" />
          <ul class="entry-items">
            <li v-for="(item, i) in e.items" :key="i" v-html="item" />
          </ul>
          <div v-if="e.links?.length" class="entry-links">
            <a v-for="l in e.links" :key="l.href" :href="l.href" :target="l.href.startsWith('http') ? '_blank' : undefined" :rel="l.href.startsWith('http') ? 'noopener' : undefined">{{ l.label }} →</a>
          </div>
        </div>
      </article>
    </section>
  </DocShell>
</template>

<script setup lang="ts">
import { changelogEntries, changelogAreaLabels, changelogByMonth, changelogUpdated, formatChangelogDate, stripHtml } from '~/lib/changelog-data'

const months = changelogByMonth()

const navGroups = [
  {
    label: 'By month',
    items: months.map(m => ({ label: m.label, to: `#${m.key}` }))
  }
]

const pageUrl = usePageSeo({
  path: '/changelog',
  title: '.gui Changelog: format and toolchain releases',
  description: 'Every release of the .gui format, @dotgui/kit, @dotgui/render, the gui CLI and @dotgui/embed, newest first, with the RFC behind each format change.',
  ogTitle: '.gui Changelog',
  ogDescription: 'What shipped in the .gui format and its tools, newest first.'
})

useHead({
  link: [{ rel: 'alternate', type: 'application/rss+xml', title: '.gui Changelog', href: '/changelog.xml' }],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: '.gui Changelog',
        url: pageUrl,
        dateModified: changelogUpdated,
        isPartOf: { '@type': 'WebSite', name: '.gui (dotgui)', url: canonicalUrl('/') },
        hasPart: changelogEntries.map(e => ({
          '@type': 'BlogPosting',
          headline: e.title,
          datePublished: e.date,
          description: stripHtml(e.summary),
          url: `${pageUrl}#${e.id}`,
          author: { '@type': 'Organization', name: '.gui (dotgui)', url: canonicalUrl('/') }
        }))
      })
    }
  ]
})
</script>

<style scoped>
.doc-header { padding: 48px 40px 8px; }
.doc-eyebrow {
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--text-dim);
  margin-bottom: 12px;
  font-family: var(--sans);
}
.doc-title {
  font-family: var(--display);
  font-size: 36px;
  font-weight: var(--display-weight);
  letter-spacing: -0.03em;
  line-height: 1.05;
  color: var(--ink);
  margin-bottom: 12px;
}
.doc-desc {
  font-size: 14px;
  color: var(--text-muted);
  font-family: var(--sans);
  line-height: 1.7;
  margin: 0;
  max-width: 620px;
}
.doc-desc a { color: var(--text); }

.month { padding: 40px 40px 0; }
.month:last-child { padding-bottom: 72px; }

.month-label {
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-dim);
  font-family: var(--sans);
  font-weight: 500;
  margin-bottom: 8px;
}

.entry {
  display: grid;
  grid-template-columns: 150px 1fr;
  gap: 24px;
  padding: 24px 0;
  border-top: 1px solid var(--border-subtle);
  max-width: 880px;
  scroll-margin-top: 80px;
}

.entry-meta { display: flex; flex-direction: column; gap: 10px; }

.entry-date {
  font-family: var(--sans);
  font-size: 13px;
  color: var(--text-muted);
  text-decoration: none;
}
.entry-date:hover { color: var(--text); }

.entry-areas { display: flex; flex-wrap: wrap; gap: 6px; }
.area {
  font-family: var(--sans);
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid var(--hairline);
  color: var(--text-muted);
  background: var(--surface-card);
}

.entry-title {
  font-family: var(--display);
  font-weight: var(--display-weight);
  font-size: 22px;
  letter-spacing: -0.02em;
  line-height: 1.2;
  color: var(--ink);
  margin: 0 0 10px;
}

.entry-versions { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
.version {
  font-family: var(--mono);
  font-size: 11.5px;
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--surface-card);
  border: 1px solid var(--hairline);
  color: var(--text);
}

.entry-summary {
  font-family: var(--sans);
  font-size: 14.5px;
  line-height: 1.65;
  color: var(--text);
  margin: 0 0 12px;
}

.entry-items {
  font-family: var(--sans);
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--text-muted);
  margin: 0;
  padding-left: 18px;
}
.entry-items li { margin-bottom: 6px; }

.entry-summary :deep(code),
.entry-items :deep(code) { font-family: var(--mono); font-size: 0.9em; color: var(--text); }
.entry-summary :deep(a),
.entry-items :deep(a) { color: var(--text); }

.entry-links { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 12px; }
.entry-links a {
  font-family: var(--sans);
  font-size: 12.5px;
  color: var(--text-dim);
  text-decoration: none;
}
.entry-links a:hover { color: var(--text); }

@media (max-width: 900px) {
  .doc-header { padding: 36px 20px 8px; }
  .month { padding: 32px 20px 0; }
  .entry { grid-template-columns: 1fr; gap: 10px; }
  .entry-meta { flex-direction: row; align-items: center; gap: 12px; }
}
</style>
