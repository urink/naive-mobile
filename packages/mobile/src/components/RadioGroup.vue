<script setup lang="ts">
import { useId } from 'vue'
import Radio from './Radio.vue'
import type { MobileValue, SelectionOption } from '../types'

const props = defineProps<{
  value: MobileValue | null
  options: SelectionOption[]
  label?: string
  name?: string
  disabled?: boolean
}>()
defineEmits<{ 'update:value': [value: MobileValue] }>()
const generatedName = useId()
</script>

<template>
  <div class="nm-selection-group" role="radiogroup" :aria-label="label">
    <Radio v-for="option in options" :key="`${typeof option.value}:${option.value}`"
      :value="props.value === option.value" :label="option.label" :name="name || generatedName"
      :disabled="disabled || option.disabled" @update:value="$emit('update:value', option.value)" />
  </div>
</template>
