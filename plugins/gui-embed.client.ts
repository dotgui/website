/**
 * Register the <gui-embed> custom element (from @dotgui/embed) in the browser,
 * and with it @dotgui/render's <gui-canvas>. Client-only: custom elements are a
 * DOM concern. Idempotent: install() no-ops if the element is already defined.
 *
 * The renderer runs in a worker that loads its WASM module and bundled font by
 * relative URL. The site serves the published package at /render/ (see
 * nitro.publicAssets in nuxt.config.ts), so the worker is started from there
 * instead of from wherever the bundler put canvas.js.
 */
import { config, install } from '@dotgui/embed'

export default defineNuxtPlugin(() => {
  config.workerUrl = '/render/render-worker.js'
  install()
})
