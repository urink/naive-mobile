<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight, Pause, Play } from '@lucide/vue'
import Icon from './Icon.vue'
import { useMobileTheme } from '../use-mobile-theme'

const props = withDefaults(defineProps<{
  value: number
  count: number
  loop?: boolean
  autoplay?: number
  duration?: number
  showIndicators?: boolean
  disabled?: boolean
  label?: string
}>(), { loop: true, autoplay: 0, duration: 300, showIndicators: true, label: '轮播内容' })
defineSlots<{ default: (props: { index: number }) => unknown }>()
const emit = defineEmits<{ 'update:value': [value: number]; change: [value: number] }>()
const themeStyle = useMobileTheme()
const viewport = ref<HTMLElement>()
const userPaused = ref(false)
const hovered = ref(false)
const hidden = ref(false)
const reduced = ref(false)
const interacting = ref(false)
const offset = ref(0)
const horizontal = ref(false)
const announcement = ref('')
const validCount = computed(() => {
  if (!Number.isInteger(props.count) || props.count < 0) throw new Error('[NmSwipe] count must be a nonnegative integer')
  if (!Number.isInteger(props.value) || props.value < 0 || (props.count > 0 ? props.value >= props.count : props.value !== 0)) {
    throw new Error('[NmSwipe] value must be a valid slide index')
  }
  if (!Number.isFinite(props.autoplay) || props.autoplay < 0 || !Number.isFinite(props.duration) || props.duration < 0) {
    throw new Error('[NmSwipe] autoplay and duration must be nonnegative and finite')
  }
  return props.count
})
const paused = computed(() => userPaused.value || hovered.value || hidden.value || reduced.value || interacting.value || props.disabled)
let mounted = false
let timer: ReturnType<typeof setInterval> | undefined
let media: MediaQueryList | undefined
let gesture: { id: number; x: number; y: number; direction: 'pending' | 'horizontal' | 'vertical' } | undefined
let suppressUntil = 0

function requestIndex(index: number, manual = true) {
  if (props.disabled || validCount.value < 2) return
  const next = props.loop ? (index % validCount.value + validCount.value) % validCount.value : index
  if (next < 0 || next >= validCount.value || next === props.value) return
  emit('update:value', next)
  emit('change', next)
  if (manual) announcement.value = `第 ${next + 1} 页，共 ${validCount.value} 页`
}
function restartTimer() {
  if (timer !== undefined) clearInterval(timer)
  timer = undefined
  if (mounted && !paused.value && props.autoplay > 0 && validCount.value > 1 && (props.loop || props.value < validCount.value - 1)) {
    timer = setInterval(() => requestIndex(props.value + 1, false), props.autoplay)
  }
}
function onPointerDown(event: PointerEvent) {
  if (props.disabled || validCount.value < 2 || event.button !== 0 || event.isPrimary === false) return
  if (event.target instanceof Element && event.target.closest('button,a,input,textarea,select,[contenteditable="true"]')) return
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, direction: 'pending' }
  interacting.value = true
}
function onPointerMove(event: PointerEvent) {
  if (!gesture || event.pointerId !== gesture.id) return
  const dx = event.clientX - gesture.x
  const dy = event.clientY - gesture.y
  if (gesture.direction === 'pending' && Math.max(Math.abs(dx), Math.abs(dy)) >= 8) {
    gesture.direction = Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical'
    if (gesture.direction === 'horizontal') viewport.value?.setPointerCapture?.(event.pointerId)
  }
  if (gesture.direction !== 'horizontal') return
  horizontal.value = true
  offset.value = !props.loop && ((props.value === 0 && dx > 0) || (props.value === props.count - 1 && dx < 0)) ? dx / 3 : dx
}
function finishGesture(event: PointerEvent, cancelled = false) {
  if (!gesture || event.pointerId !== gesture.id) return
  const dx = event.clientX - gesture.x
  const wasHorizontal = gesture.direction === 'horizontal'
  const threshold = Math.max(30, (viewport.value?.getBoundingClientRect().width ?? 0) * 0.15)
  if (viewport.value?.hasPointerCapture?.(event.pointerId)) viewport.value.releasePointerCapture(event.pointerId)
  gesture = undefined
  interacting.value = false
  horizontal.value = false
  offset.value = 0
  if (!cancelled && wasHorizontal) {
    suppressUntil = Date.now() + 250
    if (Math.abs(dx) >= threshold) requestIndex(props.value + (dx < 0 ? 1 : -1))
  }
}
function onClick(event: MouseEvent) {
  if (Date.now() < suppressUntil) { event.preventDefault(); event.stopPropagation() }
}
function onKeydown(event: KeyboardEvent) {
  if (event.isComposing || (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable="true"]'))) return
  let index: number
  if (event.key === 'ArrowLeft') index = props.value - 1
  else if (event.key === 'ArrowRight') index = props.value + 1
  else if (event.key === 'Home') index = 0
  else if (event.key === 'End') index = props.count - 1
  else return
  event.preventDefault()
  requestIndex(index)
}
function onVisibility() { hidden.value = document.hidden }
function onReducedMotion() { reduced.value = media?.matches ?? false }
watch([() => props.autoplay, () => props.value, () => props.count, () => props.loop, paused], restartTimer)
onMounted(() => {
  mounted = true
  onVisibility()
  if (typeof window.matchMedia === 'function') {
    media = window.matchMedia('(prefers-reduced-motion: reduce)')
    onReducedMotion()
    media.addEventListener('change', onReducedMotion)
  }
  document.addEventListener('visibilitychange', onVisibility)
  restartTimer()
})
onBeforeUnmount(() => {
  mounted = false
  if (timer !== undefined) clearInterval(timer)
  document.removeEventListener('visibilitychange', onVisibility)
  media?.removeEventListener('change', onReducedMotion)
})
</script>

<template>
  <div class="nm-swipe" :class="{ 'nm-swipe--dragging': horizontal }" :style="themeStyle"
    role="region" aria-roledescription="轮播" :aria-label="label" tabindex="0" @keydown="onKeydown"
    @focusin="autoplay > 0 && (userPaused = true)"
    @pointerenter="hovered = $event.pointerType === 'mouse'" @pointerleave="hovered = false">
    <div ref="viewport" class="nm-swipe__viewport" @pointerdown="onPointerDown" @pointermove="onPointerMove"
      @pointerup="finishGesture($event)" @pointercancel="finishGesture($event, true)" @click.capture="onClick">
      <div v-if="validCount" class="nm-swipe__track"
        :style="{ transform: `translateX(calc(${-value * 100}% + ${offset}px))`, transitionDuration: `${horizontal || reduced ? 0 : duration}ms` }">
        <div v-for="index in validCount" :key="index" class="nm-swipe__slide" role="group" aria-roledescription="幻灯片"
          :aria-label="`第 ${index} 页，共 ${validCount} 页`" :aria-hidden="value !== index - 1" :inert="value !== index - 1">
          <slot :index="index - 1" />
        </div>
      </div>
      <p v-else class="nm-swipe__empty">暂无内容</p>
    </div>
    <div v-if="validCount > 1" class="nm-swipe__controls">
      <button type="button" class="nm-touch-button" aria-label="上一页" :disabled="disabled || (!loop && value === 0)" @click="requestIndex(value - 1)"><Icon :icon="ChevronLeft" /></button>
      <div v-if="showIndicators" class="nm-swipe__indicators">
        <button v-for="index in validCount" :key="index" type="button" class="nm-touch-button"
          :aria-label="`转到第 ${index} 页`" :aria-pressed="value === index - 1" :disabled="disabled" @click="requestIndex(index - 1)">
          <span class="nm-swipe__dot" :class="{ 'nm-swipe__dot--active': value === index - 1 }" />
        </button>
      </div>
      <span v-else>{{ value + 1 }} / {{ validCount }}</span>
      <button type="button" class="nm-touch-button" aria-label="下一页" :disabled="disabled || (!loop && value === count - 1)" @click="requestIndex(value + 1)"><Icon :icon="ChevronRight" /></button>
    </div>
    <button v-if="autoplay > 0 && validCount > 1" type="button" class="nm-swipe__play nm-touch-button"
      :disabled="disabled || reduced" :aria-label="userPaused ? '继续自动播放' : '暂停自动播放'" @click="userPaused = !userPaused">
      <Icon :icon="userPaused || reduced ? Play : Pause" :size="16" />{{ reduced ? '减少动画：已暂停' : userPaused ? '继续播放' : '暂停播放' }}
    </button>
    <span class="nm-swipe__announcement" role="status">{{ announcement }}</span>
  </div>
</template>
