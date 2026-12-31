<script setup lang="ts">
import { useMobileTheme } from '../use-mobile-theme'

const style = useMobileTheme()
</script>

<template>
  <div class="nm-config-provider" :style="style"><slot /></div>
</template>
