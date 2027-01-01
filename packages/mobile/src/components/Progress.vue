<script setup lang="ts">
import { computed } from 'vue'
import { NProgress } from 'naive-ui'
import type { ProgressProps } from 'naive-ui'

const props = withDefaults(defineProps<{
  percentage: number
  label: string
  type?: 'line' | 'circle'
  status?: ProgressProps['status']
  showIndicator?: boolean
}>(), { type: 'line', status: 'default', showIndicator: true })
const value = computed(() => {
  if (!Number.isFinite(props.percentage)) throw new Error('[NmProgress] percentage must be a finite number')
  return Math.min(100, Math.max(0, props.percentage))
})
</script>

<template>
  <div class="nm-progress" :class="`nm-progress--${type}`" role="progressbar" :aria-label="label"
    aria-valuemin="0" aria-valuemax="100" :aria-valuenow="value">
    <NProgress :type="type" :percentage="value" :status="status" :show-indicator="showIndicator" />
  </div>
</template>
