<script setup lang="ts">
import { onBeforeUnmount, onMounted, provide, ref, useId } from 'vue'
import Toast from './Toast.vue'
import { toastKey, validateToastDuration } from '../toast-context'
import type { ToastApi, ToastOptions, ToastPosition } from '../types'

withDefaults(defineProps<{ to?: string | HTMLElement; position?: ToastPosition; zIndex?: number }>(), {
  position: 'center', zIndex: 3000
})
const mounted = ref(false)
const stack = ref<HTMLElement>()
const items = ref<(ToastOptions & { id: string })[]>([])
const providerId = useId()
let sequence = 0
let active = true

function remove(id: string) {
  items.value = items.value.filter(item => item.id !== id)
}
function create(input: ToastOptions | string) {
  if (!active) throw new Error('[NmToastProvider] Provider is unmounted')
  const options = typeof input === 'string' ? { content: input } : input
  const duration = options.duration ?? (options.type === 'loading' ? 0 : 2000)
  validateToastDuration(duration)
  const id = `${providerId}-${++sequence}`
  items.value.push({ ...options, duration, id })
  return { id, destroy: () => remove(id) }
}
const api: ToastApi = {
  create,
  success: (content, options) => create({ ...options, content, type: 'success' }),
  error: (content, options) => create({ ...options, content, type: 'error' }),
  info: (content, options) => create({ ...options, content, type: 'info' }),
  warning: (content, options) => create({ ...options, content, type: 'warning' }),
  loading: (content, options) => create({ ...options, content, type: 'loading' }),
  destroyAll: () => { items.value = [] }
}
provide(toastKey, api)
onMounted(() => { mounted.value = true })
onBeforeUnmount(() => { active = false; items.value = [] })
</script>

<template>
  <slot />
  <Teleport v-if="mounted" :to="to || 'body'">
    <div ref="stack" class="nm-toast-stack" :class="`nm-toast-stack--${position}`" :style="{ zIndex }" />
  </Teleport>
  <template v-if="stack">
    <Toast v-for="item in items" :key="item.id" :show="true" :content="item.content" :type="item.type"
      :duration="item.duration" :closable="item.closable" :to="stack" @close="remove(item.id)" />
  </template>
</template>
