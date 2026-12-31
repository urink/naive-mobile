<script setup lang="ts">
import { NCheckbox } from 'naive-ui'

const props = defineProps<{ value: boolean; label: string; disabled?: boolean; indeterminate?: boolean }>()
const emit = defineEmits<{ 'update:value': [value: boolean] }>()

function update(value: boolean) {
  if (!props.disabled) emit('update:value', value)
}
</script>

<template>
  <NCheckbox class="nm-checkbox" :checked="value" :disabled="disabled" :indeterminate="indeterminate" @update:checked="update">
    <slot>{{ label }}</slot>
  </NCheckbox>
</template>
