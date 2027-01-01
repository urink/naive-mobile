<script setup lang="ts">
import { computed } from 'vue'
import { Delete } from '@lucide/vue'
import Icon from './Icon.vue'
import { useMobileTheme } from '../use-mobile-theme'

const props = withDefaults(defineProps<{
  show: boolean
  value: string
  extraKey?: string
  maxlength?: number
  title?: string
  closeText?: string
  to?: string | HTMLElement
  zIndex?: number
}>(), { closeText: '完成', to: 'body', zIndex: 2000 })
const emit = defineEmits<{
  'update:value': [value: string]
  'update:show': [show: boolean]
  input: [key: string]
  delete: []
  close: []
}>()
const themeStyle = useMobileTheme()
const keys = computed(() => ['1', '2', '3', '4', '5', '6', '7', '8', '9', props.extraKey ?? '', '0', 'delete'])

function press(key: string) {
  if (props.maxlength !== undefined && props.value.length >= props.maxlength) return
  // A decimal point may appear only once.
  if (key === '.' && props.value.includes('.')) return
  emit('update:value', props.value + key)
  emit('input', key)
}
function remove() {
  if (!props.value) return
  emit('update:value', props.value.slice(0, -1))
  emit('delete')
}
function close() {
  emit('update:show', false)
  emit('close')
}
</script>

<template>
  <Teleport :to="to">
    <!-- pointerdown is cancelled so pressing a key keeps focus on the field being edited. -->
    <div v-if="show" class="nm-number-keyboard" :style="[themeStyle, { zIndex }]" role="group" :aria-label="title || '数字键盘'"
      @pointerdown.prevent>
      <div class="nm-number-keyboard__header">
        <span>{{ title }}</span>
        <button type="button" class="nm-touch-button nm-number-keyboard__close" :aria-label="closeText" @click="close">{{ closeText }}</button>
      </div>
      <div class="nm-number-keyboard__keys">
        <template v-for="key in keys" :key="key">
          <span v-if="!key" />
          <button v-else-if="key === 'delete'" type="button" class="nm-number-keyboard__key" aria-label="删除" @click="remove"><Icon :icon="Delete" :size="22" /></button>
          <button v-else type="button" class="nm-number-keyboard__key" :aria-label="key" @click="press(key)">{{ key }}</button>
        </template>
      </div>
    </div>
  </Teleport>
</template>
