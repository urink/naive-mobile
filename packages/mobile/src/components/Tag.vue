<script setup lang="ts">
import { NTag } from 'naive-ui'
import type { TagProps } from 'naive-ui'
withDefaults(defineProps<{ type?: TagProps['type']; round?: boolean; bordered?: boolean }>(), {
  type: 'default', bordered: false
})
</script>

<template>
  <NTag :type="type" :round="round" :bordered="bordered"><slot /></NTag>
</template>
