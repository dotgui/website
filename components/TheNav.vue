<template>
  <nav class="site-nav" :class="{ 'is-open': open }">
    <div class="wrap">
      <NuxtLink class="nav-logo" to="/" @click="close">.gui</NuxtLink>
      <button
        class="nav-toggle"
        type="button"
        :aria-expanded="open"
        aria-controls="nav-links"
        aria-label="Toggle navigation menu"
        @click="open = !open"
      >
        <span class="nav-toggle-bar"></span>
        <span class="nav-toggle-bar"></span>
        <span class="nav-toggle-bar"></span>
      </button>
      <div id="nav-links" class="nav-links">
        <NuxtLink to="/spec" @click="close">Spec</NuxtLink>
        <NuxtLink to="/guides" @click="close">Guides</NuxtLink>
        <NuxtLink to="/blog" @click="close">Blog</NuxtLink>
        <NuxtLink to="/changelog" @click="close">Changelog</NuxtLink>

        <!-- Tools: the products built on the format. A group, so new ones
             (renderer, Popover, …) land here without crowding the bar. -->
        <div
          ref="toolsEl"
          class="nav-group"
          :class="{ 'is-open': toolsOpen, 'is-current': toolActive }"
          @mouseenter="hoverOpen(true)"
          @mouseleave="hoverOpen(false)"
        >
          <button
            class="nav-group-btn"
            type="button"
            :aria-expanded="toolsOpen"
            aria-controls="nav-tools"
            @click="onToolsClick"
          >
            Tools
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </button>
          <div id="nav-tools" class="nav-menu">
            <NuxtLink v-for="t in tools" :key="t.to" :to="t.to" class="nav-menu-item" @click="close">
              <span class="nav-menu-name">{{ t.name }}</span>
              <span class="nav-menu-sub">{{ t.sub }}</span>
            </NuxtLink>
          </div>
        </div>

        <a class="nav-ext" href="https://gui.farm" target="_blank" rel="noopener" title="Opens gui.farm, our example library" @click="close">Examples<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg><span class="sr-only">(opens gui.farm)</span></a>
        <NuxtLink to="/playground" @click="close">Playground</NuxtLink>
        <a class="nav-cta" href="https://github.com/dotgui/core" target="_blank" rel="noopener" aria-label="GitHub">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>
          <span>GitHub</span>
        </a>
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const tools = [
  { name: 'CLI', to: '/cli', sub: 'Look, edit, lint and render from the terminal' },
  { name: 'Kit', to: '/kit', sub: 'The deterministic engine, as a library' },
  { name: 'Embed', to: '/embed', sub: 'Draw .gui on any web page' },
  { name: 'Figma plugin', to: '/figma', sub: 'Move designs in and out of Figma' }
]

const open = ref(false)
const toolsOpen = ref(false)
const toolsEl = ref<HTMLElement | null>(null)
const route = useRoute()
const toolActive = computed(() => tools.some(t => route.path.startsWith(t.to)))

function close() {
  open.value = false
  toolsOpen.value = false
}

const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches

// Hover opens the menu only with a real pointer; touch and keyboard use the button.
function hoverOpen(value: boolean) {
  if (finePointer() && !open.value) toolsOpen.value = value
}

// With a mouse, hovering has already opened it: a click keeps it open rather
// than toggling it shut. Escape or a click outside closes it.
function onToolsClick() {
  if (finePointer() && !open.value && toolsOpen.value) return
  toolsOpen.value = !toolsOpen.value
}

function onDocClick(e: MouseEvent) {
  if (toolsOpen.value && toolsEl.value && !toolsEl.value.contains(e.target as Node)) toolsOpen.value = false
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') toolsOpen.value = false
}
onMounted(() => {
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onKey)
})
</script>
