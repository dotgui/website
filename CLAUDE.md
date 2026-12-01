# gui-landing (dotgui.org)

Nuxt site for the `.gui` format. Content lives in `lib/*-data.ts`; routes,
sitemap, and llms files are **derived** from it.

## Derived files must be committed (important)

Netlify deploys with `build:ci` (`nuxt build` only — **no** `sync:all`), and
`gen:llms` reads the sibling `../core` repo that doesn't exist in Netlify's
single-repo checkout. So these files are **not** regenerated on deploy and must
be committed up to date:

- `public/sitemap.xml` — `bun run gen:sitemap`
- `public/llms.txt`, `public/llms-full.txt` — `bun run gen:llms`
- `public/changelog.xml`, `public/changelog.md` — `bun run gen:changelog` (from `lib/changelog-data.ts`)
- `lib/blog.json`, `public/blog.xml`, `public/blog.md` — `bun run gen:blog` (from `content/blog/*.md`)

A **pre-commit hook** (`.githooks/pre-commit`) does this automatically when you
change a source file. Activate it once per clone:

```bash
git config core.hooksPath .githooks
```

If you ever commit with `--no-verify` or from an env without the hook, run
`bun run gen:sitemap && bun run gen:llms` and commit the result yourself.

## Guides / FAQ authoring

- Guides: append a `GuideEntry` to `lib/guides-data.ts` — no new `.vue` file;
  the route, sitemap, and llms entries are all derived.
- Homepage FAQ: `lib/site-faq.ts` (single source for the on-page FAQ and the
  FAQPage JSON-LD — keep them identical).
- House style: no em/en dashes in prose (reads as an AI tell).

## Blog and changelog

- Changelog: prepend a `ChangelogEntry` to `lib/changelog-data.ts`, one per shipped change (what, versions, RFCs).
- Blog: one markdown file per post in `content/blog/<slug>.md` (copy `content/blog/_template.md`; frontmatter documents every field, `draft: true` keeps it off the site). Link the changelog entries it explains via `changelog: [ids]`. A ```` ```gui ```` fence draws live `.gui` markup; `gen:blog` validates it and fails on bad posts. `nuxt dev` regenerates on save, drafts included for preview; the pre-commit hook always strips drafts.
