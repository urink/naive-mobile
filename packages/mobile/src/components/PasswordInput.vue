<script setup lang="ts">
import { computed, useId, watch } from 'vue'
import { useMobileTheme } from '../use-mobile-theme'

const props = withDefaults(defineProps<{
  value: string
  length?: number
  mask?: boolean
  label?: string
  error?: string
  hint?: string
  disabled?: boolean
}>(), { length: 6, mask: true, label: '密码' })
const emit = defineEmits<{ 'update:value': [value: string]; complete: [value: string]; focus: []; blur: [] }>()
const themeStyle = useMobileTheme()
const messageId = useId()
const cells = computed(() => {
  if (!Number.isInteger(props.length) || props.length < 1) throw new Error('[NmPasswordInput] length must be a positive integer')
  return Array.from({ length: props.length }, (_, index) => {
    const char = props.value[index]
    return char === undefined ? '' : props.mask ? '●' : char
  })
})

function onKeydown(event: KeyboardEvent) {
  if (props.disabled || event.ctrlKey || event.metaKey || event.altKey) return
  if (/^\d$/.test(event.key)) {
    event.preventDefault()
    if (props.value.length < props.length) emit('update:value', props.value + event.key)
  } else if (event.key === 'Backspace') {
    event.preventDefault()
    if (props.value) emit('update:value', props.value.slice(0, -1))
  }
}
watch(() => props.value, (value, previous) => {
  if (value.length === props.length && previous.length < props.length) emit('complete', value)
})
</script>

<template>
  <div class="nm-password-input" :class="{ 'nm-password-input--error': error }" :style="themeStyle">
    <div class="nm-password-input__cells" role="textbox" aria-readonly="true" :tabindex="disabled ? -1 : 0"
      :aria-label="`${label}，已输入 ${Math.min(value.length, length)} / ${length} 位`" :aria-disabled="disabled ? 'true' : undefined"
      :aria-invalid="error ? 'true' : undefined" :aria-describedby="error || hint ? messageId : undefined"
      @keydown="onKeydown" @focus="$emit('focus')" @blur="$emit('blur')">
      <span v-for="(cell, index) in cells" :key="index" class="nm-password-input__cell"
        :class="{ 'nm-password-input__cell--active': !disabled && index === value.length }" aria-hidden="true">{{ cell }}</span>
    </div>
    <p v-if="error || hint" :id="messageId" class="nm-password-input__message" :role="error ? 'alert' : undefined">{{ error || hint }}</p>
  </div>
</template>
