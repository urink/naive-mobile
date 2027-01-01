<script setup lang="ts">
import { NRate } from 'naive-ui'

const props = withDefaults(defineProps<{
  value: number
  label: string
  count?: number
  allowHalf?: boolean
  clearable?: boolean
  readonly?: boolean
  disabled?: boolean
}>(), { count: 5 })
const emit = defineEmits<{ 'update:value': [value: number] }>()

function update(value: number | null) {
  if (!props.readonly && !props.disabled) emit('update:value', value ?? 0)
}
function onKeydown(event: KeyboardEvent) {
  const step = props.allowHalf ? 0.5 : 1
  let next: number
  if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = props.value + step
  else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = props.value - step
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = props.count
  else return
  event.preventDefault()
  next = Math.min(props.count, Math.max(0, next))
  if (next !== props.value) update(next)
}
</script>

<template>
  <div class="nm-rate" :class="{ 'nm-rate--disabled': disabled }" role="slider" :tabindex="disabled ? -1 : 0"
    :aria-label="label" aria-valuemin="0" :aria-valuemax="count" :aria-valuenow="value"
    :aria-readonly="readonly ? 'true' : undefined" :aria-disabled="disabled ? 'true' : undefined" @keydown="onKeydown">
    <NRate :value="value" :count="count" :allow-half="allowHalf" :clearable="clearable" :readonly="readonly || disabled"
      @update:value="update" />
  </div>
</template>
