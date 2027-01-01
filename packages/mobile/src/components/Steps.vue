<script setup lang="ts">
import { NStep, NSteps } from 'naive-ui'
import type { StepsItem } from '../types'

withDefaults(defineProps<{
  items: StepsItem[]
  current: number
  direction?: 'vertical' | 'horizontal'
  status?: 'process' | 'finish' | 'error' | 'wait'
}>(), { direction: 'vertical', status: 'process' })
</script>

<template>
  <NSteps class="nm-steps" :current="current" :status="status" :vertical="direction === 'vertical'" size="small">
    <NStep v-for="(item, index) in items" :key="index" :title="item.title" :description="item.description"
      :aria-current="index + 1 === current ? 'step' : undefined" />
  </NSteps>
</template>
