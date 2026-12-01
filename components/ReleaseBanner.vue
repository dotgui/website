<template>
  <Transition name="release">
    <div v-if="item" class="release" role="region" aria-label="Latest release">
      <div class="release-inner">
        <span class="release-dot" aria-hidden="true" />
        <p class="release-text">
          <strong>{{ item.title }}</strong>
          <span v-if="item.summary" class="release-summary">{{ item.summary }}</span>
        </p>
        <a :href="item.url" class="release-link" target="_blank" rel="noopener" @click="dismiss">
          Learn more<span aria-hidden="true"> ↗</span><span class="release-sr"> (opens GitHub)</span>
        </a>
        <button type="button" class="release-close" aria-label="Dismiss this announcement" @click="dismiss">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg>
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
/**
 * One-line announcement of the newest GitHub Release. The site saves it to
 * /release.json twice a day (scripts/gen-release.ts, run by
 * .github/workflows/release-banner.yml), so visitors read one small file from
 * this site and never call GitHub themselves.
 *
 * Shown once per Release: closing it, or following its link, stores that
 * Release's id, and only a newer Release brings the banner back. A Release
 * older than MAX_AGE_DAYS is not shown.
 *
 * Testing: add ?release-banner=preview to any URL to show the saved Release
 * regardless of age or dismissal.
 */
import { MAX_AGE_DAYS, type Announcement } from '~/lib/release-banner'

const DISMISSED_KEY = 'gui:release-dismissed'
const item = ref<Announcement | null>(null)

function dismiss() {
  if (!item.value) return
  try { localStorage.setItem(DISMISSED_KEY, item.value.id) } catch {}
  item.value = null
}

onMounted(async () => {
  const preview = new URLSearchParams(location.search).get('release-banner') === 'preview'
  let next: Announcement | null = null
  try {
    const res = await fetch('/release.json')
    if (res.ok) next = (await res.json()).announcement ?? null
  } catch {}
  if (!next) return
  const fresh = Date.now() - Date.parse(next.publishedAt) <= MAX_AGE_DAYS * 86_400_000
  let dismissed: string | null = null
  try { dismissed = localStorage.getItem(DISMISSED_KEY) } catch {}
  if (preview || (fresh && dismissed !== next.id)) item.value = next
})
</script>

<style scoped>
.release {
  background: var(--ink);
  color: #f4f3ef;
  font-family: var(--sans);
  overflow: hidden;
}
.release-inner {
  max-width: 1120px;
  margin: 0 auto;
  padding: 9px 24px;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 40px;
}
.release-dot {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #6fe3a4;
  box-shadow: 0 0 0 3px rgba(111, 227, 164, 0.18);
}
.release-text {
  margin: 0;
  flex: 1;
  min-width: 0;
  font-size: 13px;
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.release-text strong { font-weight: 600; color: #ffffff; }
.release-summary { color: #c9c6bd; margin-left: 8px; }
.release-link {
  flex: none;
  font-size: 13px;
  font-weight: 500;
  color: #ffffff;
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: rgba(255, 255, 255, 0.4);
}
.release-link:hover { text-decoration-color: #ffffff; }
.release-close {
  flex: none;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  margin-right: -6px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #c9c6bd;
  cursor: pointer;
}
.release-close:hover { background: rgba(255, 255, 255, 0.1); color: #ffffff; }
.release-close:focus-visible, .release-link:focus-visible { outline: 2px solid #ffffff; outline-offset: 2px; }
.release-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.release-enter-active, .release-leave-active { transition: max-height 260ms ease, opacity 200ms ease; max-height: 60px; }
.release-enter-from, .release-leave-to { max-height: 0; opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .release-enter-active, .release-leave-active { transition: none; }
}

@media (max-width: 600px) {
  .release-summary { display: none; }
}
</style>
