<script setup lang="ts">
import { Search, X } from '@lucide/vue'
import { NInput } from 'naive-ui'
import Icon from './Icon.vue'

const props = withDefaults(defineProps<{
  value: string
  label?: string
  placeholder?: string
  disabled?: boolean
}>(), { label: '搜索', placeholder: '搜索' })
const emit = defineEmits<{
  'update:value': [value: string]
  search: [value: string]
  clear: []
}>()

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.isComposing && !props.disabled) {
    event.preventDefault()
    emit('search', props.value)
  }
}

function clear() {
  if (props.disabled) return
  emit('update:value', '')
  emit('clear')
}
</script>

<template>
  <div class="nm-search" role="search">
    <NInput :value="value" :placeholder="placeholder" :disabled="disabled"
      :input-props="{ 'aria-label': label, type: 'search', enterkeyhint: 'search' }"
      @update:value="$emit('update:value', $event)" @keydown="onKeydown">
      <template #prefix><Icon :icon="Search" :size="18" /></template>
      <template #suffix>
        <button v-if="value" type="button" class="nm-touch-button" aria-label="清空搜索" :disabled="disabled" @click="clear">
          <Icon :icon="X" :size="16" />
        </button>
      </template>
    </NInput>
  </div>
</template>
