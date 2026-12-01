<template>
  <div ref="host" class="gui-live" />
</template>

<script setup lang="ts">
/**
 * Draws a .gui string live with <gui-embed> (registered by
 * plugins/gui-embed.client.ts). The markup goes in a
 * <script type="application/gui"> child, built here because Vue templates do
 * not render <script> tags.
 */
const props = withDefaults(defineProps<{ code: string; zoom?: boolean }>(), { zoom: false })
const host = ref<HTMLElement | null>(null)

onMounted(() => {
  if (!host.value) return
  const embed = document.createElement('gui-embed')
  if (!props.zoom) embed.setAttribute('zoom', 'false')
  embed.style.cssText = 'display:block;width:100%;height:100%'
  const script = document.createElement('script')
  script.type = 'application/gui'
  script.textContent = props.code
  embed.appendChild(script)
  host.value.appendChild(embed)
})
</script>

<style scoped>
.gui-live { width: 100%; height: 100%; }
</style>
