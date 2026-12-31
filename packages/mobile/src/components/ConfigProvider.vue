<script setup lang="ts">
import { NConfigProvider } from 'naive-ui'
import type { GlobalTheme, GlobalThemeOverrides } from 'naive-ui'
import ThemeScope from './ThemeScope.vue'

defineProps<{
  theme?: GlobalTheme | null
  themeOverrides?: GlobalThemeOverrides | null
}>()
</script>

<template>
  <NConfigProvider :theme="theme" :theme-overrides="themeOverrides" abstract>
    <ThemeScope><slot /></ThemeScope>
  </NConfigProvider>
</template>
