<script setup lang="ts">
import { ref } from 'vue'
import { Plus } from '@lucide/vue'
import Icon from './Icon.vue'
import { useMobileTheme } from '../use-mobile-theme'

const props = withDefaults(defineProps<{
  label: string
  placement?: 'bottom-right' | 'bottom-left'
  gap?: number
  bottom?: number
  draggable?: boolean
  disabled?: boolean
  zIndex?: number
}>(), { placement: 'bottom-right', gap: 16, bottom: 80, zIndex: 50 })
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const themeStyle = useMobileTheme()
const position = ref({ x: 0, y: 0 })
let gesture: { id: number; x: number; y: number; startX: number; startY: number; rect: DOMRect; moved: boolean } | undefined
let suppressClick = false

function onPointerDown(event: PointerEvent) {
  suppressClick = false
  if (!props.draggable || props.disabled || event.button !== 0 || event.isPrimary === false) return
  const element = event.currentTarget as HTMLElement
  gesture = {
    id: event.pointerId, x: event.clientX, y: event.clientY, startX: position.value.x, startY: position.value.y,
    rect: element.getBoundingClientRect(), moved: false
  }
}
function onPointerMove(event: PointerEvent) {
  if (!gesture || event.pointerId !== gesture.id) return
  const dx = event.clientX - gesture.x
  const dy = event.clientY - gesture.y
  if (!gesture.moved) {
    if (Math.hypot(dx, dy) < 8) return
    gesture.moved = true
    ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
  }
  const { rect } = gesture
  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
  position.value = {
    x: gesture.startX + clamp(dx, -rect.left, window.innerWidth - rect.right),
    y: gesture.startY + clamp(dy, -rect.top, window.innerHeight - rect.bottom)
  }
}
function onPointerUp(event: PointerEvent) {
  if (!gesture || event.pointerId !== gesture.id) return
  suppressClick = gesture.moved
  gesture = undefined
}
function onClick(event: MouseEvent) {
  if (suppressClick) { suppressClick = false; return }
  if (!props.disabled) emit('click', event)
}
</script>

<template>
  <button type="button" class="nm-floating-button" :class="{ 'nm-floating-button--draggable': draggable }"
    :aria-label="label" :disabled="disabled"
    :style="[themeStyle, {
      [placement === 'bottom-left' ? 'left' : 'right']: `calc(${gap}px + env(safe-area-inset-${placement === 'bottom-left' ? 'left' : 'right'}, 0px))`,
      bottom: `calc(${bottom}px + env(safe-area-inset-bottom, 0px))`,
      transform: `translate(${position.x}px, ${position.y}px)`, zIndex
    }]"
    @pointerdown="onPointerDown" @pointermove="onPointerMove" @pointerup="onPointerUp" @pointercancel="onPointerUp" @click="onClick">
    <slot><Icon :icon="Plus" :size="24" /></slot>
  </button>
</template>
