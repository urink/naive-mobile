<script setup lang="ts">
import { NBadge } from 'naive-ui'
withDefaults(defineProps<{ value?: string | number; dot?: boolean; max?: number; showZero?: boolean }>(), {
  max: 99, showZero: false
})
</script>

<template>
  <NBadge :value="value" :dot="dot" :max="max" :show-zero="showZero"><slot /></NBadge>
</template>
