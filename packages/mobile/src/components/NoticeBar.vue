<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Volume2, X } from '@lucide/vue'
import Icon from './Icon.vue'
import { useMobileTheme } from '../use-mobile-theme'

const props = withDefaults(defineProps<{
  text: string
  show?: boolean
  closable?: boolean
  scrollable?: boolean
  speed?: number
}>(), { show: true, speed: 50 })
const emit = defineEmits<{ 'update:show': [show: boolean]; close: [] }>()
const themeStyle = useMobileTheme()
const viewport = ref<HTMLElement>()
const content = ref<HTMLElement>()
const duration = ref(0)

async function measure() {
  duration.value = 0
  // Wait until the marquee padding is removed, otherwise it counts as text width.
  await nextTick()
  if (!props.scrollable || !viewport.value || !content.value) return
  const width = content.value.scrollWidth
  const visible = viewport.value.clientWidth
  if (width > visible) duration.value = (width + visible) / Math.max(1, props.speed)
}
function close() {
  emit('update:show', false)
  emit('close')
}
watch([() => props.text, () => props.show, () => props.scrollable, () => props.speed], measure, { flush: 'post' })
onMounted(() => {
  measure()
  window.addEventListener('resize', measure)
})
onBeforeUnmount(() => window.removeEventListener('resize', measure))
</script>

<template>
  <div v-if="show" class="nm-notice-bar" :style="themeStyle">
    <slot name="icon"><Icon :icon="Volume2" :size="18" /></slot>
    <div ref="viewport" class="nm-notice-bar__viewport" role="status">
      <span ref="content" class="nm-notice-bar__text"
        :class="{ 'nm-notice-bar__text--moving': duration, 'nm-notice-bar__text--wrap': !scrollable }"
        :style="duration ? { animationDuration: `${duration}s` } : undefined">{{ text }}</span>
    </div>
    <button v-if="closable" type="button" class="nm-touch-button" aria-label="关闭通知" @click="close"><Icon :icon="X" :size="18" /></button>
  </div>
</template>
