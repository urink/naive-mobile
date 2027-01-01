<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import type { Component, InputHTMLAttributes } from 'vue'
import { NFormItem, NInput } from 'naive-ui'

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
  path?: string
}>(), { type: 'text' })
const generatedId = useId()
// number/tel stay text inputs so the value is kept exactly as typed; only the keyboard changes.
const inputmodes = { number: 'decimal', tel: 'tel' } as const
defineEmits<{ 'update:value': [value: string]; blur: [event: FocusEvent] }>()

// NFormItem has no public API for its messages; form-wrappers.test.ts guards this property.
const formItem = ref<{ renderExplains?: { key: string; render: Component }[] }>()
const ruleErrors = computed(() => (props.path ? formItem.value?.renderExplains : undefined) ?? [])
const invalid = computed(() => !!props.error || ruleErrors.value.length > 0)
</script>

<template>
  <div class="nm-field" :class="{ 'nm-field--error': invalid }">
    <label class="nm-field__label" :for="id || generatedId">
      {{ label }}<span v-if="required" class="nm-field__required" aria-hidden="true"> *</span>
    </label>
    <div class="nm-field__control">
      <component :is="path ? NFormItem : 'div'" ref="formItem" v-bind="path ? { path, showLabel: false, showFeedback: false } : {}">
        <NInput :value="value" :type="type === 'textarea' || type === 'password' ? type : 'text'" :placeholder="placeholder" :disabled="disabled || undefined" :readonly="readonly"
          :status="error ? 'error' : undefined"
          :input-props="{ inputmode: type === 'number' || type === 'tel' ? inputmodes[type] : undefined, ...props.inputProps, id: id || generatedId, required, 'aria-invalid': invalid ? 'true' : undefined, 'aria-describedby': (invalid || hint) ? `${id || generatedId}-message` : undefined }"
          @update:value="$emit('update:value', $event)" @blur="$emit('blur', $event)">
          <template v-if="$slots.prefix" #prefix><slot name="prefix" /></template>
          <template v-if="$slots.suffix" #suffix><slot name="suffix" /></template>
        </NInput>
      </component>
      <p v-if="invalid || hint" :id="`${id || generatedId}-message`" class="nm-field__message" :role="invalid ? 'alert' : undefined">
        <template v-if="error">{{ error }}</template>
        <template v-else-if="ruleErrors.length"><component :is="entry.render" v-for="entry in ruleErrors" :key="entry.key" /></template>
        <template v-else>{{ hint }}</template>
      </p>
    </div>
  </div>
</template>
