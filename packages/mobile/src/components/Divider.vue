<script setup lang="ts">
import { NDivider } from 'naive-ui'
withDefaults(defineProps<{ titlePlacement?: 'left' | 'right' | 'center'; dashed?: boolean }>(), {
  titlePlacement: 'center'
})
</script>

<template>
  <NDivider :title-placement="titlePlacement" :dashed="dashed"><slot /></NDivider>
</template>
