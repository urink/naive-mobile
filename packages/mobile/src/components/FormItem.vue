<script setup lang="ts">
import { NFormItem } from 'naive-ui'

defineProps<{ path?: string; label?: string; required?: boolean }>()
</script>

<template>
  <NFormItem class="nm-form-item" :path="path" :label="label" :show-require-mark="required || undefined">
    <slot />
  </NFormItem>
</template>
