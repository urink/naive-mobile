<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { resolveScrollTarget } from '../scroll-target'

const props = withDefaults(defineProps<{
  offsetTop?: number
  zIndex?: number
  scrollTarget?: HTMLElement | string
}>(), { offsetTop: 0, zIndex: 10 })
const emit = defineEmits<{ change: [fixed: boolean] }>()
const root = ref<HTMLElement>()
let fixed = false

function check() {
  if (!root.value) return
  const containerTop = resolveScrollTarget(root.value, props.scrollTarget)?.getBoundingClientRect().top ?? 0
  const next = root.value.getBoundingClientRect().top <= containerTop + props.offsetTop
  if (next === fixed) return
  fixed = next
  emit('change', next)
}
// Capture phase also catches scrolling inside nested containers, which does not bubble.
onMounted(() => window.addEventListener('scroll', check, { capture: true, passive: true }))
onBeforeUnmount(() => window.removeEventListener('scroll', check, { capture: true }))
</script>

<template>
  <div ref="root" class="nm-sticky" :style="{ top: `${offsetTop}px`, zIndex }"><slot /></div>
</template>
