<script setup lang="ts">
import { onBeforeUnmount, provide, ref, shallowRef } from 'vue'
import Dialog from './Dialog.vue'
import { dialogKey } from '../dialog-context'
import type { DialogApi, DialogOptions } from '../types'

const props = withDefaults(defineProps<{ to?: string | HTMLElement; lockScroll?: boolean }>(), { lockScroll: true })

interface Entry {
  id: number
  options: DialogOptions
  showCancel: boolean
  resolve: (confirmed: boolean) => void
}
const current = shallowRef<Entry>()
const visible = ref(false)
const queue: Entry[] = []
let sequence = 0
let active = true

function showNext() {
  current.value = queue.shift()
  visible.value = !!current.value
}
function open(input: DialogOptions | string, showCancel: boolean) {
  if (!active) return Promise.reject(new Error('[NmDialogProvider] Provider is unmounted'))
  const options = typeof input === 'string' ? { content: input } : input
  return new Promise<boolean>(resolve => {
    queue.push({ id: ++sequence, options, showCancel, resolve })
    // A dialog that is still leaving hands over in afterLeave.
    if (!current.value) showNext()
  })
}
// The dialog stays mounted until its leave transition ends.
function settle(confirmed: boolean) {
  if (!visible.value) return
  visible.value = false
  current.value!.resolve(confirmed)
}
function destroyAll() {
  settle(false)
  for (const entry of queue.splice(0)) entry.resolve(false)
}
const api: DialogApi = {
  confirm: options => open(options, true),
  alert: options => open(options, false).then(() => undefined),
  destroyAll
}
provide(dialogKey, api)
onBeforeUnmount(() => { active = false; destroyAll() })
</script>

<template>
  <slot />
  <Dialog v-if="current" :key="current.id" v-bind="current.options" :show="visible" :show-cancel="current.showCancel"
    :to="props.to" :lock-scroll="props.lockScroll" @confirm="settle(true)" @cancel="settle(false)" @after-leave="showNext" />
</template>
