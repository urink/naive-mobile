<script setup lang="ts">
import { ref } from 'vue'
import { NForm } from 'naive-ui'
import type { FormInst, FormRules, FormValidationError } from 'naive-ui'

defineProps<{
  model: Record<string, unknown>
  rules?: FormRules
  disabled?: boolean
}>()
const emit = defineEmits<{ submit: []; failed: [errors: FormValidationError[]] }>()
const form = ref<FormInst>()

async function check(): Promise<FormValidationError[] | undefined> {
  try {
    await form.value!.validate()
  } catch (errors) {
    // Naive UI rejects with an array of field errors; anything else is a real fault.
    if (Array.isArray(errors)) return errors as FormValidationError[]
    throw errors
  }
}
async function onSubmit(event: Event) {
  event.preventDefault()
  const errors = await check()
  if (errors) emit('failed', errors)
  else emit('submit')
}
defineExpose({
  validate: async () => !(await check()),
  restoreValidation: () => form.value?.restoreValidation()
})
</script>

<template>
  <!-- novalidate: native checks would block the submit event before the rules run. -->
  <NForm ref="form" class="nm-form" novalidate :model="model" :rules="rules" :disabled="disabled" label-placement="top" @submit="onSubmit">
    <slot />
  </NForm>
</template>
