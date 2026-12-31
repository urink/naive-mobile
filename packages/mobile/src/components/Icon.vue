<script setup lang="ts">
import type { Component } from 'vue'
withDefaults(defineProps<{ icon: Component; size?: number; strokeWidth?: number }>(), {
  size: 20, strokeWidth: 1.75
})
</script>

<template>
  <component :is="icon" class="nm-icon" :size="size" :stroke-width="strokeWidth" aria-hidden="true" />
</template>
