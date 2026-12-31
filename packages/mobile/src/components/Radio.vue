<script setup lang="ts">
import { NRadio } from 'naive-ui'

const props = defineProps<{ value: boolean; label: string; disabled?: boolean; name?: string }>()
const emit = defineEmits<{ 'update:value': [value: boolean] }>()

function update(value: boolean) {
  if (!props.disabled) emit('update:value', value)
}
</script>

<template>
  <NRadio class="nm-radio" :checked="value" :disabled="disabled" :name="name" @update:checked="update">
    <slot>{{ label }}</slot>
  </NRadio>
</template>
