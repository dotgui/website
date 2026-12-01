import { specSlugs } from './lib/spec-data'
import { guideSlugs } from './lib/guides-data'
import { blogSlugs } from './lib/blog-data'
import { SITE_URL } from './utils/site-url'
import { execFileSync } from 'node:child_process'

// Per-element spec pages, prerendered to static HTML for SEO/GEO.
const specRoutes = specSlugs.map(slug => `/spec/${slug}`)
// Per-guide pages, same treatment.
const guideRoutes = guideSlugs.map(slug => `/guides/${slug}`)

export default defineNuxtConfig({
  // Blog posts are markdown in content/blog; `gen:blog` turns them into
  // lib/blog.json and the feeds. In dev, rerun it whenever a post is saved so
  // the page updates without a manual step, drafts included so they can be
  // previewed (the pre-commit hook regenerates without drafts, so none ship).
  // A bad post logs its error and the last good blog.json stays in place.
  hooks: {
    'builder:watch'(_event, path) {
      if (!/content[\\/]blog[\\/][^\\/]+\.md$/.test(path)) return
      try {
        execFileSync('bun', ['scripts/gen-blog.ts', '--drafts'], { stdio: 'inherit' })
      } catch {
        console.error('[blog] gen:blog failed; fix the post above and save again')
      }
    }
  },
  // Render real HTML so search engines and AI crawlers see content, not an
  // empty SPA shell. The homepage and spec are prerendered to static HTML;
  // the heavy interactive playground stays client-only.
  ssr: true,
  compatibilityDate: '2026-05-20',
  modules: ['nuxt-gtag'],
  // Google Analytics 4. The Measurement ID is a public, client-side value
  // (it ships in the browser either way), so it's safe to commit; override
  // per-environment with NUXT_PUBLIC_GTAG_ID if ever needed.
  //
  // initMode 'manual' means the gtag.js script is NOT loaded until the user
  // accepts cookies — see components/CookieConsent.vue, which calls
  // initialize() on consent. Consent Mode defaults to denied so anything that
  // does run stays cookieless until granted.
  gtag: {
    id: 'G-WSWVKF5N3Q',
    initMode: 'manual',
    initCommands: [
      ['consent', 'default', {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        analytics_storage: 'denied'
      }]
    ]
  },
  experimental: {
    viteEnvironmentApi: true,
    // Trailing-slash URLs are canonical (Netlify serves <route>/ as 200 and
    // 301s the extensionless path to it). 'append' makes every <NuxtLink>
    // render its href with a trailing slash, so internal navigation points
    // straight at the final 200 URL instead of a URL that redirects.
    defaults: {
      nuxtLink: {
        trailingSlash: 'append'
      }
    }
  },
  nitro: {
    // The renderer's worker loads its WASM and bundled font by relative URL, so
    // it is served as published (node_modules/@dotgui/render → /render/) rather
    // than bundled; plugins/gui-embed.client.ts points config.workerUrl at it.
    publicAssets: [
      { dir: '../node_modules/@dotgui/render', baseURL: '/render', maxAge: 60 * 60 * 24 * 7 }
    ],
    prerender: {
      crawlLinks: true,
      routes: ['/', '/spec', '/spec/roles', '/spec/quality', '/cli', '/kit', '/embed', '/figma', '/faq', '/guides', '/changelog', '/blog', ...specRoutes, ...guideRoutes, ...blogSlugs.map(s => `/blog/${s}`)]
    }
  },
  vite: {
    // @dotgui/render finds its worker, WASM and bundled font next to its own
    // module (new URL(..., import.meta.url)); pre-bundling would move the module
    // away from them. Serve both packages from node_modules as published.
    optimizeDeps: { exclude: ['@dotgui/render', '@dotgui/embed'] }
  },
  vue: {
    // <gui-embed> is a custom element registered client-side by @dotgui/embed;
    // tell the Vue compiler not to treat it as an unknown Vue component.
    compilerOptions: {
      isCustomElement: (tag) => tag === 'gui-embed' || tag === 'gui-canvas'
    }
  },
  routeRules: {
    '/': { prerender: true },
    '/spec': { prerender: true },
    '/spec/**': { prerender: true },
    '/cli': { prerender: true },
    '/kit': { prerender: true },
    '/embed': { prerender: true },
    '/figma': { prerender: true },
    '/faq': { prerender: true },
    '/guides': { prerender: true },
    '/changelog': { prerender: true },
    '/blog': { prerender: true },
    '/blog/**': { prerender: true },
    '/guides/**': { prerender: true },
    // CodeMirror + panzoom editor  no SEO value, keep it a client-only SPA.
    '/playground': { ssr: false }
  },
  site: { url: SITE_URL },
  css: ['~/assets/css/main.css'],
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: '.gui  A text-based UI format AI agents can write',
      // NOTE: no global canonical here  each page sets its own via
      // usePageSeo(); a site-wide canonical made every route claim to be
      // the homepage, which tells Google to deindex the spec pages.
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Geist:wght@400;500;600;700&family=Caveat:wght@600;700&family=JetBrains+Mono:wght@400;500&display=swap' }
      ],
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1.0' },
        {
          name: 'description',
          content: '.gui is an open, portable XML format that describes any user interface as plain text. An AI agent writes it directly, you render it in the browser, or feed it to an LLM. Figma export coming soon.'
        },
        // Open Graph
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: '.gui' },
        { property: 'og:title', content: '.gui  UI as text' },
        { property: 'og:description', content: 'Portable, AI-native UI format. Agents write it → render anywhere → feed it to agents. Figma export coming soon.' },
        { property: 'og:url', content: SITE_URL },
        { property: 'og:image', content: `${SITE_URL}/og.png` },
        // Twitter
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: '.gui  UI as text' },
        { name: 'twitter:description', content: 'Portable, AI-native UI format. Agents write it → render anywhere → feed it to agents. Figma export coming soon.' },
        { name: 'twitter:image', content: `${SITE_URL}/og.png` }
      ]
    }
  }
})
