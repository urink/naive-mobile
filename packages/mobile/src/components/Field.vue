<script setup lang="ts">
import { useId } from 'vue'
import type { InputHTMLAttributes } from 'vue'
import { NInput } from 'naive-ui'

const props = withDefaults(defineProps<{
  value: string
  label: string
  id?: string
  type?: 'text' | 'password' | 'textarea' | 'number' | 'tel'
  placeholder?: string
  disabled?: boolean
  readonly?: boolean
  required?: boolean
  error?: string
  hint?: string
  inputProps?: InputHTMLAttributes
}>(), { type: 'text' })
const generatedId = useId()
// number/tel stay text inputs so the value is kept exactly as typed; only the keyboard changes.
const inputmodes = { number: 'decimal', tel: 'tel' } as const
defineEmits<{ 'update:value': [value: string]; blur: [event: FocusEvent] }>()
</script>

<template>
  <div class="nm-field" :class="{ 'nm-field--error': error }">
    <label class="nm-field__label" :for="id || generatedId">
      {{ label }}<span v-if="required" class="nm-field__required" aria-hidden="true"> *</span>
    </label>
    <div class="nm-field__control">
      <NInput :value="value" :type="type === 'textarea' || type === 'password' ? type : 'text'" :placeholder="placeholder" :disabled="disabled" :readonly="readonly"
        :status="error ? 'error' : undefined"
        :input-props="{ inputmode: type === 'number' || type === 'tel' ? inputmodes[type] : undefined, ...props.inputProps, id: id || generatedId, required, 'aria-invalid': error ? 'true' : undefined, 'aria-describedby': (error || hint) ? `${id || generatedId}-message` : undefined }"
        @update:value="$emit('update:value', $event)" @blur="$emit('blur', $event)">
        <template v-if="$slots.prefix" #prefix><slot name="prefix" /></template>
        <template v-if="$slots.suffix" #suffix><slot name="suffix" /></template>
      </NInput>
      <p v-if="error || hint" :id="`${id || generatedId}-message`" class="nm-field__message" :role="error ? 'alert' : undefined">{{ error || hint }}</p>
    </div>
  </div>
</template>
