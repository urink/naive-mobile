<script setup lang="ts">
import { NSkeleton } from 'naive-ui'

withDefaults(defineProps<{
  loading: boolean
  rows?: number
  avatar?: boolean
  title?: boolean
  label?: string
}>(), { rows: 3, title: true, label: '内容加载中' })
</script>

<template>
  <div v-if="loading" class="nm-skeleton" role="status" aria-busy="true" :aria-label="label">
    <NSkeleton v-if="avatar" class="nm-skeleton__avatar" circle :width="44" :height="44" />
    <div class="nm-skeleton__body">
      <NSkeleton v-if="title" text width="40%" />
      <NSkeleton v-if="rows > 0" text :repeat="rows" />
    </div>
  </div>
  <slot v-else />
</template>
