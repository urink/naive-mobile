<script setup lang="ts">
import { NButton } from 'naive-ui'
import type { ButtonProps } from 'naive-ui'

const props = withDefaults(defineProps<{
  type?: ButtonProps['type']
  disabled?: boolean
  loading?: boolean
  block?: boolean
  secondary?: boolean
  round?: boolean
  nativeType?: 'button' | 'submit' | 'reset'
}>(), { type: 'default', nativeType: 'button' })
const emit = defineEmits<{ click: [event: MouseEvent] }>()

function onClick(event: MouseEvent) {
  if (!props.disabled && !props.loading) emit('click', event)
}
</script>

<template>
  <NButton class="nm-button" :type="type" :disabled="disabled || loading" :loading="loading"
    :block="block" :secondary="secondary" :round="round" :attr-type="nativeType" @click="onClick">
    <template v-if="$slots.icon" #icon><slot name="icon" /></template>
    <slot />
  </NButton>
</template>
