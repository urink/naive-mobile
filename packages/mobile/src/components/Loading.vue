<script setup lang="ts">
import { LoaderCircle } from '@lucide/vue'
import Icon from './Icon.vue'
withDefaults(defineProps<{ label?: string; size?: number }>(), { label: '加载中', size: 22 })
</script>

<template>
  <span class="nm-loading" role="status">
    <Icon :icon="LoaderCircle" :size="size" class="nm-loading__icon" />
    <span><slot>{{ label }}</slot></span>
  </span>
</template>
