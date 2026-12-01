<template>
  <div>
    <TheNav />
    <article class="post">
      <header class="post-head">
        <NuxtLink to="/blog" class="post-back">← Blog</NuxtLink>
        <div class="post-meta">
          <time :datetime="post.date">{{ formatBlogDate(post.date) }}</time>
          <span>·</span>
          <span>{{ readingMinutes(post) }} min read</span>
          <span v-for="t in post.tags" :key="t" class="post-tag">{{ blogTagLabels[t] }}</span>
        </div>
        <h1 class="post-title">{{ post.title }}</h1>
        <p class="post-dek">{{ post.dek }}</p>
        <p class="post-author">{{ post.author }}</p>
      </header>

      <BlogBody :body="post.body" />

      <div class="post-foot">
        <div v-if="changelogLinks.length" class="post-shipped">
          <p class="post-foot-label">What shipped</p>
          <NuxtLink v-for="c in changelogLinks" :key="c.id" :to="`/changelog#${c.id}`" class="post-shipped-link">
            <span class="psl-date">{{ formatChangelogDate(c.date) }}</span>
            <span class="psl-title">{{ c.title }}</span>
          </NuxtLink>
        </div>
        <div v-if="morePosts.length" class="post-more">
          <p class="post-foot-label">More from the blog</p>
          <NuxtLink v-for="p in morePosts" :key="p.slug" :to="`/blog/${p.slug}`" class="post-more-link">
            <span class="pml-title">{{ p.title }}</span>
            <span class="pml-dek">{{ p.dek }}</span>
          </NuxtLink>
        </div>
      </div>
    </article>
    <TheFooter />
  </div>
</template>

<script setup lang="ts">
import { blogPosts, blogTagLabels, formatBlogDate, getBlogPost, readingMinutes } from '~/lib/blog-data'
import { changelogEntries, formatChangelogDate } from '~/lib/changelog-data'

const route = useRoute()
const slug = route.params.slug as string
const found = getBlogPost(slug)
if (!found) {
  throw createError({ statusCode: 404, statusMessage: `Unknown post: ${slug}`, fatal: true })
}
const post = found

const changelogLinks = (post.changelog ?? [])
  .map(id => changelogEntries.find(e => e.id === id))
  .filter((e): e is NonNullable<typeof e> => !!e)

const morePosts = blogPosts.filter(p => p.slug !== post.slug).slice(0, 2)

const pageUrl = canonicalUrl(`/blog/${post.slug}`)

useSeoMeta({
  title: `${post.title} | .gui Blog`,
  description: post.seoDescription,
  ogTitle: post.title,
  ogDescription: post.seoDescription,
  ogUrl: pageUrl,
  ogType: 'article',
  ogImage: 'https://dotgui.org/og.png',
  twitterCard: 'summary_large_image',
  articlePublishedTime: post.date,
  articleModifiedTime: post.updated ?? post.date
})

useHead({
  link: [
    { rel: 'canonical', href: pageUrl },
    { rel: 'alternate', type: 'application/rss+xml', title: '.gui Blog', href: '/blog.xml' }
  ],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.seoDescription,
        datePublished: post.date,
        dateModified: post.updated ?? post.date,
        url: pageUrl,
        mainEntityOfPage: pageUrl,
        image: 'https://dotgui.org/og.png',
        author: { '@type': 'Organization', name: post.author, url: canonicalUrl('/') },
        publisher: { '@type': 'Organization', name: '.gui (dotgui)', url: canonicalUrl('/'), logo: { '@type': 'ImageObject', url: 'https://dotgui.org/og.png' } },
        isPartOf: { '@type': 'Blog', name: '.gui Blog', url: canonicalUrl('/blog') }
      })
    },
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Blog', item: canonicalUrl('/blog') },
          { '@type': 'ListItem', position: 2, name: post.title, item: pageUrl }
        ]
      })
    }
  ]
})
</script>

<style scoped>
.post { padding: 48px 24px 96px; }
.post-head { max-width: 680px; margin: 0 auto 40px; }
.post-back { font-family: var(--sans); font-size: 13px; color: var(--muted); text-decoration: none; }
.post-back:hover { color: var(--ink); }
.post-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 28px 0 14px;
  font-family: var(--sans);
  font-size: 13px;
  color: var(--muted);
}
.post-tag { font-size: 11px; padding: 2px 9px; border: 1px solid var(--hairline); border-radius: 999px; }
.post-title {
  font-family: var(--display);
  font-weight: var(--display-weight);
  font-size: clamp(38px, 6vw, 56px);
  letter-spacing: -0.035em;
  line-height: 1.05;
  color: var(--ink);
  margin: 0 0 18px;
}
.post-dek { font-family: var(--sans); font-size: 19px; line-height: 1.6; color: var(--body); margin: 0 0 18px; }
.post-author { font-family: var(--sans); font-size: 13px; color: var(--muted); margin: 0; padding-bottom: 32px; border-bottom: 1px solid var(--hairline); }

.post-foot { max-width: 680px; margin: 56px auto 0; display: flex; flex-direction: column; gap: 36px; }
.post-foot-label {
  font-family: var(--sans);
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
  margin: 0 0 12px;
}
.post-shipped-link, .post-more-link {
  display: flex;
  text-decoration: none;
  padding: 14px 0;
  border-top: 1px solid var(--hairline);
}
.post-shipped-link { gap: 16px; align-items: baseline; }
.psl-date { font-family: var(--sans); font-size: 13px; color: var(--muted); flex: none; width: 110px; }
.psl-title { font-family: var(--sans); font-size: 15px; font-weight: 500; color: var(--ink); }
.post-more-link { flex-direction: column; gap: 4px; }
.pml-title { font-family: var(--display); font-weight: var(--display-weight); font-size: 21px; letter-spacing: -0.015em; color: var(--ink); }
.pml-dek { font-family: var(--sans); font-size: 14px; line-height: 1.6; color: var(--body); }
.post-shipped-link:hover .psl-title, .post-more-link:hover .pml-title { text-decoration: underline; text-underline-offset: 4px; }

@media (max-width: 600px) {
  .post { padding: 32px 20px 72px; }
  .post-dek { font-size: 17px; }
}
</style>
