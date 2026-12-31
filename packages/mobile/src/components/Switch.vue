<script setup lang="ts">
import { NSwitch } from 'naive-ui'

const props = defineProps<{ value: boolean; label: string; disabled?: boolean; loading?: boolean }>()
const emit = defineEmits<{ 'update:value': [value: boolean] }>()

function update(value: boolean) {
  if (!props.disabled && !props.loading) emit('update:value', value)
}
</script>

<template>
  <span class="nm-switch">
    <NSwitch :value="value" :disabled="disabled" :loading="loading" :aria-label="label"
      :aria-disabled="disabled || loading ? 'true' : undefined" @update:value="update" />
  </span>
</template>
