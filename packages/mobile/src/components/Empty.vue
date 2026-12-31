<script setup lang="ts">
import { Inbox } from '@lucide/vue'
import { NEmpty } from 'naive-ui'
import Icon from './Icon.vue'
withDefaults(defineProps<{ description?: string }>(), { description: '暂无数据' })
</script>

<template>
  <NEmpty class="nm-empty" :description="description">
    <template #icon><slot name="icon"><Icon :icon="Inbox" :size="40" /></slot></template>
    <template v-if="$slots.extra" #extra><slot name="extra" /></template>
  </NEmpty>
</template>
