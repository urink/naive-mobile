<script setup lang="ts">
import { computed, onMounted, onUpdated, ref } from 'vue'
import { useMobileTheme } from '../use-mobile-theme'
import type { SwipeCellSide } from '../types'

const props = defineProps<{
  value: SwipeCellSide | null
  disabled?: boolean
  label?: string
}>()
defineSlots<{ default?: () => unknown; left?: () => unknown; right?: () => unknown }>()
const emit = defineEmits<{ 'update:value': [value: SwipeCellSide | null] }>()
const themeStyle = useMobileTheme()
const left = ref<HTMLElement>()
const right = ref<HTMLElement>()
const leftWidth = ref(0)
const rightWidth = ref(0)
const drag = ref<number>()
let gesture: { id: number; x: number; y: number; direction: 'pending' | 'horizontal' | 'vertical' } | undefined
let suppressClick = false

const resting = computed(() => props.value === 'left' ? leftWidth.value : props.value === 'right' ? -rightWidth.value : 0)
const position = computed(() => drag.value ?? resting.value)

function measure() {
  leftWidth.value = left.value?.offsetWidth ?? 0
  rightWidth.value = right.value?.offsetWidth ?? 0
}
function request(side: SwipeCellSide | null) {
  if (side !== props.value) emit('update:value', side)
}
function onPointerDown(event: PointerEvent) {
  suppressClick = false
  if (props.disabled || event.button !== 0 || event.isPrimary === false) return
  if (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable="true"]')) return
  measure()
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, direction: 'pending' }
}
function onPointerMove(event: PointerEvent) {
  if (!gesture || event.pointerId !== gesture.id) return
  const dx = event.clientX - gesture.x
  const dy = event.clientY - gesture.y
  if (gesture.direction === 'pending' && Math.max(Math.abs(dx), Math.abs(dy)) >= 8) {
    gesture.direction = Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical'
    if (gesture.direction === 'horizontal') (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
  }
  if (gesture.direction !== 'horizontal') return
  drag.value = Math.min(leftWidth.value, Math.max(-rightWidth.value, resting.value + dx))
}
function onPointerUp(event: PointerEvent, cancelled = false) {
  if (!gesture || event.pointerId !== gesture.id) return
  const dx = event.clientX - gesture.x
  const end = drag.value
  gesture = undefined
  drag.value = undefined
  if (cancelled || end === undefined) return
  suppressClick = true
  if (props.value === null) {
    if (end > 0 && end >= leftWidth.value * 0.4) request('left')
    else if (end < 0 && -end >= rightWidth.value * 0.4) request('right')
    return
  }
  const back = props.value === 'right' ? dx : -dx
  const width = props.value === 'right' ? rightWidth.value : leftWidth.value
  if (back >= width * 0.4) request(null)
}
function onClick(event: MouseEvent) {
  if (!suppressClick && props.value === null) return
  event.preventDefault()
  event.stopPropagation()
  if (!suppressClick) request(null)
  suppressClick = false
}
function onKeydown(event: KeyboardEvent) {
  if (props.disabled || (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable="true"]'))) return
  measure()
  if (event.key === 'Escape' && props.value !== null) request(null)
  else if (event.key === 'ArrowLeft' && props.value === 'left') request(null)
  else if (event.key === 'ArrowLeft' && rightWidth.value) request('right')
  else if (event.key === 'ArrowRight' && props.value === 'right') request(null)
  else if (event.key === 'ArrowRight' && leftWidth.value) request('left')
  else return
  event.preventDefault()
}
onMounted(measure)
onUpdated(measure)
</script>

<template>
  <div class="nm-swipe-cell" :class="{ 'nm-swipe-cell--dragging': drag !== undefined }" :style="themeStyle"
    role="group" :aria-label="label" @keydown="onKeydown">
    <div v-if="$slots.left" ref="left" class="nm-swipe-cell__actions nm-swipe-cell__actions--left"
      :inert="value !== 'left' || undefined" @click="request(null)"><slot name="left" /></div>
    <div v-if="$slots.right" ref="right" class="nm-swipe-cell__actions nm-swipe-cell__actions--right"
      :inert="value !== 'right' || undefined" @click="request(null)"><slot name="right" /></div>
    <div class="nm-swipe-cell__content" tabindex="0" :style="{ transform: `translateX(${position}px)` }"
      @pointerdown="onPointerDown" @pointermove="onPointerMove" @pointerup="onPointerUp($event)"
      @pointercancel="onPointerUp($event, true)" @click.capture="onClick">
      <slot />
    </div>
  </div>
</template>
