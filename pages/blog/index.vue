<template>
  <div>
    <TheNav />
    <main class="blog-index">
      <header class="bi-head">
        <p class="bi-eyebrow">dotgui · Blog</p>
        <h1 class="bi-title">Blog</h1>
        <p class="bi-desc">
          The story behind the format: launches, the reasoning behind decisions, and the
          people and tools building on <code>.gui</code>. For a list of everything that
          shipped, see the <NuxtLink to="/changelog">changelog</NuxtLink>.
          <a href="/blog.xml">RSS</a>
        </p>
      </header>

      <ol class="bi-list">
        <li v-for="post in blogPosts" :key="post.slug">
          <NuxtLink :to="`/blog/${post.slug}`" class="bi-post">
            <div class="bi-meta">
              <time :datetime="post.date">{{ formatBlogDate(post.date) }}</time>
              <span class="bi-dot">·</span>
              <span>{{ readingMinutes(post) }} min read</span>
              <span v-for="t in post.tags" :key="t" class="bi-tag">{{ blogTagLabels[t] }}</span>
            </div>
            <h2 class="bi-post-title">{{ post.title }}</h2>
            <p class="bi-post-dek">{{ post.dek }}</p>
            <span class="bi-cta">Read →</span>
          </NuxtLink>
        </li>
      </ol>
    </main>
    <TheFooter />
  </div>
</template>

<script setup lang="ts">
import { blogPosts, blogTagLabels, blogUpdated, formatBlogDate, readingMinutes } from '~/lib/blog-data'

const pageUrl = usePageSeo({
  path: '/blog',
  title: '.gui Blog: launches, decisions and the people building on .gui',
  description: 'The story behind the .gui format: launches, the reasoning behind format decisions, new tools, and the ecosystem growing around the open file format for user interfaces.',
  ogTitle: '.gui Blog',
  ogDescription: 'Launches, decisions and the people building on the open file format for user interfaces.'
})

useHead({
  link: [{ rel: 'alternate', type: 'application/rss+xml', title: '.gui Blog', href: '/blog.xml' }],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: '.gui Blog',
        url: pageUrl,
        dateModified: blogUpdated,
        publisher: { '@type': 'Organization', name: '.gui (dotgui)', url: canonicalUrl('/') },
        blogPost: blogPosts.map(p => ({
          '@type': 'BlogPosting',
          headline: p.title,
          description: p.dek,
          datePublished: p.date,
          dateModified: p.updated ?? p.date,
          url: canonicalUrl(`/blog/${p.slug}`)
        }))
      })
    }
  ]
})
</script>

<style scoped>
.blog-index { max-width: 760px; margin: 0 auto; padding: 64px 24px 96px; }

.bi-eyebrow {
  font-family: var(--sans);
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
  margin: 0 0 12px;
}
.bi-title {
  font-family: var(--display);
  font-weight: var(--display-weight);
  font-size: clamp(44px, 7vw, 64px);
  letter-spacing: -0.035em;
  line-height: 1;
  color: var(--ink);
  margin: 0 0 16px;
}
.bi-desc { font-family: var(--sans); font-size: 16px; line-height: 1.7; color: var(--body); margin: 0; max-width: 600px; }
.bi-desc a { color: var(--ink); }
.bi-desc code { font-family: var(--mono); font-size: 0.88em; }

.bi-list { list-style: none; margin: 48px 0 0; padding: 0; }
.bi-list li { border-top: 1px solid var(--hairline); }
.bi-list li:last-child { border-bottom: 1px solid var(--hairline); }

.bi-post { display: block; padding: 32px 0; text-decoration: none; }
.bi-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-family: var(--sans);
  font-size: 13px;
  color: var(--muted);
  margin-bottom: 12px;
}
.bi-tag {
  font-size: 11px;
  padding: 2px 9px;
  border: 1px solid var(--hairline);
  border-radius: 999px;
}
.bi-post-title {
  font-family: var(--display);
  font-weight: var(--display-weight);
  font-size: 32px;
  letter-spacing: -0.025em;
  line-height: 1.15;
  color: var(--ink);
  margin: 0 0 10px;
}
.bi-post-dek { font-family: var(--sans); font-size: 16px; line-height: 1.65; color: var(--body); margin: 0 0 14px; }
.bi-cta { font-family: var(--sans); font-size: 13px; font-weight: 500; color: var(--muted); transition: color .2s ease; }
.bi-post:hover .bi-cta { color: var(--ink); }
.bi-post:hover .bi-post-title { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 5px; }

@media (max-width: 600px) {
  .blog-index { padding: 40px 20px 72px; }
  .bi-post-title { font-size: 26px; }
}
</style>
