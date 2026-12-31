<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import Badge from './Badge.vue'
import { useMobileTheme } from '../use-mobile-theme'
import type { MobileValue, TabsItem } from '../types'

const props = defineProps<{
  value: MobileValue
  items: TabsItem[]
  label?: string
  swipeable?: boolean
}>()
defineSlots<{ default?: (props: { name: MobileValue }) => unknown }>()
const emit = defineEmits<{ 'update:value': [value: MobileValue]; change: [value: MobileValue] }>()
const themeStyle = useMobileTheme()
const id = useId()
const list = ref<HTMLElement>()
const activeIndex = computed(() => {
  const index = props.items.findIndex(item => item.name === props.value)
  if (props.items.length && index < 0) throw new Error('[NmTabs] value must match an item name')
  return index
})
let gesture: { id: number; x: number; y: number } | undefined

function select(item: TabsItem | undefined) {
  if (!item || item.disabled || item.name === props.value) return
  emit('update:value', item.name)
  emit('change', item.name)
}
function findEnabled(start: number, step: 1 | -1, wrap: boolean) {
  const count = props.items.length
  for (let distance = 1; distance <= count; distance++) {
    let index = start + step * distance
    if (wrap) index = (index % count + count) % count
    const item = props.items[index]
    if (item && !item.disabled) return item
  }
}
function onKeydown(event: KeyboardEvent) {
  let item: TabsItem | undefined
  if (event.key === 'ArrowRight') item = findEnabled(activeIndex.value, 1, true)
  else if (event.key === 'ArrowLeft') item = findEnabled(activeIndex.value, -1, true)
  else if (event.key === 'Home') item = findEnabled(-1, 1, false)
  else if (event.key === 'End') item = findEnabled(props.items.length, -1, false)
  else return
  event.preventDefault()
  select(item)
  if (item) list.value?.querySelectorAll<HTMLElement>('[role="tab"]')[props.items.indexOf(item)]?.focus()
}
function onPointerDown(event: PointerEvent) {
  if (!props.swipeable || event.button !== 0 || event.isPrimary === false) return
  // Nested horizontal gestures and form controls keep their own dragging behaviour.
  if (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable="true"],.nm-swipe,.nm-swipe-cell')) return
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY }
}
function onPointerUp(event: PointerEvent) {
  if (!gesture || event.pointerId !== gesture.id) return
  const dx = event.clientX - gesture.x
  const dy = event.clientY - gesture.y
  gesture = undefined
  if (!props.swipeable || Math.abs(dx) < 50 || Math.abs(dx) <= Math.abs(dy)) return
  select(findEnabled(activeIndex.value, dx < 0 ? 1 : -1, false))
}
watch(() => props.value, () => nextTick(() => {
  list.value?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
}))
</script>

<template>
  <div class="nm-tabs" :style="themeStyle">
    <div ref="list" class="nm-tabs__list" role="tablist" :aria-label="label" @keydown="onKeydown">
      <button v-for="(item, index) in items" :id="`${id}-tab-${index}`" :key="item.name" type="button" role="tab"
        class="nm-tabs__tab" :aria-selected="index === activeIndex" :aria-controls="`${id}-panel`"
        :tabindex="index === activeIndex ? 0 : -1" :disabled="item.disabled" @click="select(item)">
        <Badge :value="item.badge"><span>{{ item.label }}</span></Badge>
      </button>
    </div>
    <div v-if="$slots.default && items.length" :id="`${id}-panel`" class="nm-tabs__panel"
      :class="{ 'nm-tabs__panel--swipeable': swipeable }" role="tabpanel" :aria-labelledby="`${id}-tab-${activeIndex}`"
      @pointerdown="onPointerDown" @pointerup="onPointerUp" @pointercancel="gesture = undefined">
      <div :key="value"><slot v-bind="{ name: value }" /></div>
    </div>
  </div>
</template>
