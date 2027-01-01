<script setup lang="ts">
import { computed, ref } from 'vue'
import { useMobileTheme } from '../use-mobile-theme'

const props = withDefaults(defineProps<{
  indexes: string[]
  height?: string
}>(), { height: '360px' })
defineSlots<{ default: (props: { index: string }) => unknown }>()
const emit = defineEmits<{ change: [index: string] }>()
const themeStyle = useMobileTheme()
const scroller = ref<HTMLElement>()
const sections = ref<HTMLElement[]>([])
const active = ref<string>()
const list = computed(() => {
  if (new Set(props.indexes).size !== props.indexes.length) throw new Error('[NmIndexBar] indexes must be unique')
  return props.indexes
})
const current = computed(() => active.value && list.value.includes(active.value) ? active.value : list.value[0])
let jumpedTop: number | undefined

function activate(index: string) {
  if (index === current.value) return
  active.value = index
  emit('change', index)
}
function section(index: string) {
  return sections.value.find(element => element.dataset.index === index)
}
function jump(index: string | undefined) {
  const element = index === undefined ? undefined : section(index)
  if (!element || !scroller.value) return
  scroller.value.scrollTop = element.offsetTop
  // Trailing sections may not reach the top; remember where we landed so that scroll event keeps the chosen index.
  jumpedTop = scroller.value.scrollTop
  activate(element.dataset.index!)
}
function onScroll() {
  const top = scroller.value?.scrollTop ?? 0
  if (top === jumpedTop) return
  jumpedTop = undefined
  let found = list.value[0]
  for (const index of list.value) {
    const element = section(index)
    if (element && element.offsetTop <= top + 1) found = index
  }
  if (found !== undefined) activate(found)
}
// Capture starts only once the finger moves: capturing on pointerdown would retarget the click away from the key.
let drag: { y: number; captured: boolean } | undefined
function onPointerDown(event: PointerEvent) {
  drag = { y: event.clientY, captured: false }
}
function onPointerMove(event: PointerEvent) {
  if (!drag) return
  if (!drag.captured) {
    if (Math.abs(event.clientY - drag.y) < 8) return
    drag.captured = true
    ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
  }
  const target = document.elementFromPoint?.(event.clientX, event.clientY)
  if (target instanceof HTMLElement && target.dataset.target) jump(target.dataset.target)
}
</script>

<template>
  <div class="nm-index-bar" :style="[themeStyle, { height }]">
    <div ref="scroller" class="nm-index-bar__scroller" @scroll="onScroll">
      <section v-for="(index, position) in list" :key="index" ref="sections" class="nm-index-bar__section"
        :data-index="index" :data-position="position">
        <h3 class="nm-index-bar__anchor">{{ index }}</h3>
        <slot :index="index" />
      </section>
    </div>
    <nav class="nm-index-bar__nav" aria-label="索引" @pointerdown="onPointerDown" @pointermove="onPointerMove"
      @pointerup="drag = undefined" @pointercancel="drag = undefined">
      <button v-for="index in list" :key="index" type="button" class="nm-index-bar__key" :data-target="index"
        :aria-label="`跳到 ${index}`" :aria-current="current === index ? 'true' : undefined" @click="jump(index)">{{ index }}</button>
    </nav>
  </div>
</template>
