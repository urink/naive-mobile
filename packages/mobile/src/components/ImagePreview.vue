<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from '@lucide/vue'
import Popup from './Popup.vue'
import Icon from './Icon.vue'

const MAX_SCALE = 3

const props = withDefaults(defineProps<{
  show: boolean
  images: string[]
  index: number
  loop?: boolean
  closeOnEsc?: boolean
  to?: string | HTMLElement
  zIndex?: number
  lockScroll?: boolean
}>(), { loop: true, closeOnEsc: true, lockScroll: true })
const emit = defineEmits<{ 'update:show': [show: boolean]; 'update:index': [index: number] }>()
const stage = ref<HTMLElement>()
const scale = ref(1)
const offset = ref({ x: 0, y: 0 })
const swipe = ref(0)
const failed = ref(false)
const pointers = new Map<number, { x: number; y: number }>()
let start = { x: 0, y: 0, offsetX: 0, offsetY: 0, distance: 0, scale: 1 }
let multiTouch = false
let lastTap = 0

const current = computed(() => {
  if (props.images.length && (!Number.isInteger(props.index) || props.index < 0 || props.index >= props.images.length)) {
    throw new Error('[NmImagePreview] index must be a valid image index')
  }
  return props.images[props.index]
})

function reset() {
  scale.value = 1
  offset.value = { x: 0, y: 0 }
  swipe.value = 0
  pointers.clear()
  multiTouch = false
}
function go(step: number) {
  const count = props.images.length
  if (count < 2) return
  const next = props.loop ? (props.index + step + count) % count : props.index + step
  if (next >= 0 && next < count) emit('update:index', next)
}
function zoom(next: number) {
  scale.value = Math.min(MAX_SCALE, Math.max(1, next))
  pan(offset.value.x, offset.value.y)
}
function pan(x: number, y: number) {
  const maxX = (scale.value - 1) * (stage.value?.clientWidth ?? 0) / 2
  const maxY = (scale.value - 1) * (stage.value?.clientHeight ?? 0) / 2
  offset.value = { x: Math.min(maxX, Math.max(-maxX, x)), y: Math.min(maxY, Math.max(-maxY, y)) }
}
function distance() {
  const [a, b] = [...pointers.values()]
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
}
function onPointerDown(event: PointerEvent) {
  if (event.button !== 0 || pointers.size >= 2) return
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  stage.value?.setPointerCapture?.(event.pointerId)
  if (pointers.size === 2) {
    multiTouch = true
    swipe.value = 0
    start = { ...start, distance: distance(), scale: scale.value }
  } else {
    start = { ...start, x: event.clientX, y: event.clientY, offsetX: offset.value.x, offsetY: offset.value.y }
  }
}
function onPointerMove(event: PointerEvent) {
  if (!pointers.has(event.pointerId)) return
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  if (pointers.size === 2) {
    if (start.distance) zoom(start.scale * distance() / start.distance)
  } else if (!multiTouch) {
    const dx = event.clientX - start.x
    if (scale.value > 1) pan(start.offsetX + dx, start.offsetY + event.clientY - start.y)
    else swipe.value = dx
  }
}
function onPointerUp(event: PointerEvent, cancelled = false) {
  if (!pointers.delete(event.pointerId)) return
  if (pointers.size) return
  const dx = event.clientX - start.x
  const dy = event.clientY - start.y
  const wasMultiTouch = multiTouch
  multiTouch = false
  swipe.value = 0
  if (cancelled || wasMultiTouch) return
  if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
    if (Date.now() - lastTap < 300) {
      zoom(scale.value > 1 ? 1 : 2)
      lastTap = 0
    } else lastTap = Date.now()
  } else if (scale.value === 1 && Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy)) {
    go(dx < 0 ? 1 : -1)
  }
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowLeft') go(-1)
  else if (event.key === 'ArrowRight') go(1)
  else return
  event.preventDefault()
}
watch([() => props.show, () => props.index, current], () => {
  reset()
  failed.value = false
})
</script>

<template>
  <Popup class="nm-image-preview" :show="show" placement="center" label="图片预览" :closable="false"
    :safe-area="false" :close-on-esc="closeOnEsc" :lock-scroll="lockScroll" :to="to" :z-index="zIndex"
    @update:show="$emit('update:show', $event)" @keydown="onKeydown">
    <div class="nm-image-preview__bar">
      <span role="status">{{ images.length ? index + 1 : 0 }} / {{ images.length }}</span>
      <div>
        <button type="button" tabindex="0" class="nm-touch-button" :aria-label="scale > 1 ? '缩小' : '放大'"
          :disabled="!current" @click="zoom(scale > 1 ? 1 : 2)"><Icon :icon="scale > 1 ? ZoomOut : ZoomIn" /></button>
        <button type="button" tabindex="0" class="nm-touch-button" aria-label="关闭" @click="$emit('update:show', false)"><Icon :icon="X" /></button>
      </div>
    </div>
    <div ref="stage" class="nm-image-preview__stage" @pointerdown="onPointerDown" @pointermove="onPointerMove"
      @pointerup="onPointerUp($event)" @pointercancel="onPointerUp($event, true)">
      <p v-if="!current">暂无图片</p>
      <p v-else-if="failed" role="alert">图片加载失败</p>
      <img v-else :key="current" :src="current" :alt="`第 ${index + 1} 张图片`" draggable="false"
        :style="{ transform: `translate(${offset.x + swipe}px, ${offset.y}px) scale(${scale})` }" @error="failed = true">
    </div>
    <div v-if="images.length > 1" class="nm-image-preview__bar">
      <button type="button" tabindex="0" class="nm-touch-button" aria-label="上一张" :disabled="!loop && index === 0" @click="go(-1)"><Icon :icon="ChevronLeft" /></button>
      <button type="button" tabindex="0" class="nm-touch-button" aria-label="下一张" :disabled="!loop && index === images.length - 1" @click="go(1)"><Icon :icon="ChevronRight" /></button>
    </div>
  </Popup>
</template>
