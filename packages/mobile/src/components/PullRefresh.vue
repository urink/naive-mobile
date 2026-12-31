<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Loading from './Loading.vue'
import { resolveScrollTarget } from '../scroll-target'
import { useMobileTheme } from '../use-mobile-theme'

const props = withDefaults(defineProps<{
  refreshing: boolean
  threshold?: number
  disabled?: boolean
  error?: string
  scrollTarget?: HTMLElement | string
  pullingText?: string
  loosingText?: string
  loadingText?: string
}>(), { threshold: 60, pullingText: '下拉刷新', loosingText: '释放立即刷新', loadingText: '刷新中' })
defineSlots<{ default?: () => unknown; head?: (props: { distance: number; refreshing: boolean; ready: boolean }) => unknown }>()
const emit = defineEmits<{ 'update:refreshing': [value: boolean]; refresh: [] }>()
const themeStyle = useMobileTheme()
const root = ref<HTMLElement>()
const distance = ref(0)
const dragging = ref(false)
const threshold = computed(() => {
  if (!Number.isFinite(props.threshold) || props.threshold <= 0) throw new Error('[NmPullRefresh] threshold must be positive and finite')
  return props.threshold
})
const ready = computed(() => distance.value >= threshold.value)
const displayedDistance = computed(() => props.refreshing ? 60 : distance.value)
let scrollTarget: HTMLElement | null = null
let gesture: { id: number; x: number; y: number; source: 'pointer' | 'touch'; direction: 'pending' | 'pull' | 'other' } | undefined
let suppressUntil = 0
let mounted = false

function readTop() {
  return scrollTarget ? scrollTarget.scrollTop : window.scrollY || document.scrollingElement?.scrollTop || 0
}
function bindScrollTarget() {
  if (!root.value) return
  scrollTarget = resolveScrollTarget(root.value, props.scrollTarget)
}
function begin(id: number, x: number, y: number, source: 'pointer' | 'touch', target: EventTarget | null) {
  if (props.disabled || props.refreshing || readTop() > 1) return
  if (target instanceof Element && target.closest('input,textarea,select,[contenteditable="true"]')) return
  gesture = { id, x, y, source, direction: 'pending' }
}
function move(id: number, x: number, y: number) {
  if (!gesture || gesture.id !== id || props.disabled || props.refreshing || readTop() > 1) return false
  const dx = x - gesture.x
  const dy = y - gesture.y
  if (gesture.direction === 'pending' && Math.max(Math.abs(dx), Math.abs(dy)) >= 8) {
    gesture.direction = dy > 0 && Math.abs(dy) > Math.abs(dx) ? 'pull' : 'other'
    if (gesture.direction === 'pull' && gesture.source === 'pointer') root.value?.setPointerCapture?.(id)
  }
  if (gesture.direction === 'other') return false
  if (dy > 0 && Math.abs(dy) > Math.abs(dx)) {
    dragging.value = true
    distance.value = Math.min(threshold.value * 2, dy * 0.5)
    return true
  }
  return false
}
function finish(cancelled = false) {
  if (!gesture) return
  const shouldRefresh = !cancelled && !props.disabled && !props.refreshing && ready.value && readTop() <= 1 && gesture.direction === 'pull'
  if (gesture.source === 'pointer' && root.value?.hasPointerCapture?.(gesture.id)) root.value.releasePointerCapture(gesture.id)
  if (distance.value > 0) suppressUntil = Date.now() + 250
  gesture = undefined
  dragging.value = false
  distance.value = 0
  if (shouldRefresh) requestRefresh()
}
function requestRefresh() {
  if (props.disabled || props.refreshing) return
  emit('update:refreshing', true)
  emit('refresh')
}
function onKeydown(event: KeyboardEvent) {
  if (event.target !== event.currentTarget || event.isComposing || event.repeat || !['Enter', ' '].includes(event.key)) return
  event.preventDefault()
  requestRefresh()
}
function onPointerDown(event: PointerEvent) {
  if (event.pointerType === 'touch' || event.button !== 0 || event.isPrimary === false) return
  begin(event.pointerId, event.clientX, event.clientY, 'pointer', event.target)
}
function onPointerMove(event: PointerEvent) {
  if (gesture?.source === 'pointer' && move(event.pointerId, event.clientX, event.clientY)) event.preventDefault()
}
function onPointerEnd(event: PointerEvent, cancelled = false) {
  if (gesture?.source === 'pointer' && gesture.id === event.pointerId) finish(cancelled)
}
function onTouchStart(event: TouchEvent) {
  if (event.touches.length !== 1) { finish(true); return }
  const touch = event.touches[0]
  if (touch) begin(touch.identifier, touch.clientX, touch.clientY, 'touch', event.target)
}
function onTouchMove(event: TouchEvent) {
  if (gesture?.source !== 'touch') return
  if (event.touches.length !== 1) { finish(true); return }
  const touch = event.touches[0]
  if (touch && move(touch.identifier, touch.clientX, touch.clientY) && event.cancelable) event.preventDefault()
}
function onTouchEnd(event: TouchEvent) {
  if (gesture?.source === 'touch' && Array.from(event.changedTouches).some(touch => touch.identifier === gesture?.id)) finish()
}
function onClick(event: MouseEvent) {
  if (Date.now() < suppressUntil) { event.preventDefault(); event.stopPropagation() }
}
watch(() => props.scrollTarget, () => { if (mounted) { finish(true); bindScrollTarget() } }, { flush: 'post' })
watch([() => props.refreshing, () => props.disabled], () => { finish(true) })
onMounted(() => {
  mounted = true
  bindScrollTarget()
  // Cancel only downward touch moves so upward scrolling retains native momentum.
  root.value?.addEventListener('touchmove', onTouchMove, { passive: false })
})
onBeforeUnmount(() => {
  mounted = false
  finish(true)
  root.value?.removeEventListener('touchmove', onTouchMove)
})
</script>

<template>
  <div ref="root" class="nm-pull-refresh" :class="{ 'nm-pull-refresh--dragging': dragging }" :style="themeStyle"
    role="region" aria-label="下拉刷新区域" :tabindex="disabled ? -1 : 0" @keydown="onKeydown"
    :aria-busy="refreshing ? 'true' : undefined" @pointerdown="onPointerDown" @pointermove="onPointerMove"
    @pointerup="onPointerEnd($event)" @pointercancel="onPointerEnd($event, true)"
    @touchstart="onTouchStart" @touchend="onTouchEnd" @touchcancel="finish(true)" @click.capture="onClick">
    <p v-if="error" class="nm-data-error" role="alert">{{ error }}</p>
    <div class="nm-pull-refresh__track" :style="{ transform: `translateY(${displayedDistance}px)` }">
      <div class="nm-pull-refresh__head" :aria-hidden="displayedDistance === 0">
        <slot name="head" :distance="displayedDistance" :refreshing="refreshing" :ready="ready">
          <Loading v-if="refreshing" :label="loadingText" :size="18" />
          <span v-else role="status">{{ ready ? loosingText : pullingText }}</span>
        </slot>
      </div>
      <slot />
    </div>
  </div>
</template>
