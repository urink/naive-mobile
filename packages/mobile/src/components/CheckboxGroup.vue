<script setup lang="ts">
import { computed } from 'vue'
import Checkbox from './Checkbox.vue'
import type { MobileValue, SelectionOption } from '../types'

const props = defineProps<{
  value: MobileValue[]
  options: SelectionOption[]
  label?: string
  max?: number
  disabled?: boolean
}>()
const emit = defineEmits<{ 'update:value': [value: MobileValue[]] }>()
const selected = computed(() => new Set(props.value))
const full = computed(() => props.max !== undefined && props.value.length >= props.max)

function toggle(option: SelectionOption, checked: boolean) {
  const next = new Set(props.value)
  if (checked) next.add(option.value)
  else next.delete(option.value)
  const known = new Set(props.options.map(item => item.value))
  emit('update:value', [
    ...props.value.filter(item => !known.has(item)),
    ...props.options.filter(item => next.has(item.value)).map(item => item.value)
  ])
}
</script>

<template>
  <div class="nm-selection-group" role="group" :aria-label="label">
    <Checkbox v-for="option in options" :key="`${typeof option.value}:${option.value}`"
      :value="selected.has(option.value)" :label="option.label"
      :disabled="disabled || option.disabled || (full && !selected.has(option.value))"
      @update:value="toggle(option, $event)" />
  </div>
</template>
