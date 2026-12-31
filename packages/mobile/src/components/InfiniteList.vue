<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Button from './Button.vue'
import Loading from './Loading.vue'
import { resolveScrollTarget } from '../scroll-target'
import { useMobileTheme } from '../use-mobile-theme'

const props = withDefaults(defineProps<{
  loading: boolean
  finished?: boolean
  error?: string
  disabled?: boolean
  autoLoad?: boolean
  offset?: number
  scrollTarget?: HTMLElement | string
  loadingText?: string
  finishedText?: string
}>(), { autoLoad: true, offset: 100, loadingText: '加载中', finishedText: '没有更多了' })
const emit = defineEmits<{ 'update:loading': [value: boolean]; load: []; retry: [] }>()
const themeStyle = useMobileTheme()
const root = ref<HTMLElement>()
const sentinel = ref<HTMLElement>()
const requested = ref(false)
let observer: IntersectionObserver | undefined
let target: HTMLElement | null = null
let mounted = false
let generation = 0

function requestLoad(retry = false) {
  if (!mounted || props.loading || requested.value || props.finished || props.disabled || (props.error && !retry)) return
  requested.value = true
  if (retry) emit('retry')
  emit('update:loading', true)
  emit('load')
}
function recheck() {
  if (!mounted || !props.autoLoad || !observer || !sentinel.value || !sentinel.value.getClientRects().length) return
  const box = sentinel.value.getBoundingClientRect()
  const bounds = target?.getBoundingClientRect()
  if (bounds && bounds.height <= 0) return
  if (box.top <= (bounds?.bottom ?? window.innerHeight) + props.offset && box.bottom >= (bounds?.top ?? 0)) requestLoad()
}
function bindObserver() {
  observer?.disconnect()
  observer = undefined
  const current = ++generation
  if (!Number.isFinite(props.offset) || props.offset < 0) throw new Error('[NmInfiniteList] offset must be nonnegative and finite')
  if (!root.value || !sentinel.value) return
  target = resolveScrollTarget(root.value, props.scrollTarget)
  if (!props.autoLoad || typeof IntersectionObserver === 'undefined') return
  observer = new IntersectionObserver(entries => {
    if (mounted && current === generation && entries.some(entry => entry.isIntersecting)) requestLoad()
  }, { root: target, rootMargin: `0px 0px ${props.offset}px 0px` })
  observer.observe(sentinel.value)
}
watch([() => props.autoLoad, () => props.offset, () => props.scrollTarget], () => { if (mounted) bindObserver() }, { flush: 'post' })
watch([() => props.loading, () => props.finished, () => props.error, () => props.disabled], () => {
  requested.value = false
  nextTick(recheck)
}, { flush: 'post' })
onMounted(() => { mounted = true; bindObserver() })
onBeforeUnmount(() => { mounted = false; generation++; observer?.disconnect() })
defineExpose({ check: recheck })
</script>

<template>
  <div ref="root" class="nm-infinite-list" :style="themeStyle" :aria-busy="loading || requested ? 'true' : undefined">
    <slot />
    <div ref="sentinel" class="nm-infinite-list__sentinel" aria-hidden="true" />
    <div class="nm-infinite-list__footer">
      <Loading v-if="loading || requested" :label="loadingText" :size="18" />
      <template v-else-if="error">
        <p class="nm-data-error" role="alert">{{ error }}</p>
        <Button secondary :disabled="disabled || finished" aria-label="重试加载" @click="requestLoad(true)">重试</Button>
      </template>
      <span v-else-if="finished" class="nm-infinite-list__finished" role="status">{{ finishedText }}</span>
      <Button v-else secondary :disabled="disabled" aria-label="加载更多" @click="requestLoad()">加载更多</Button>
    </div>
  </div>
</template>
