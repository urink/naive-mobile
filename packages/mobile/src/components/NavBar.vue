<script setup lang="ts">
import { ChevronLeft } from '@lucide/vue'
import Icon from './Icon.vue'

withDefaults(defineProps<{
  title?: string
  showBack?: boolean
  backLabel?: string
  safeArea?: boolean
}>(), { backLabel: '返回', safeArea: true })
defineEmits<{ back: [event: MouseEvent] }>()
</script>

<template>
  <header class="nm-nav-bar" :class="{ 'nm-nav-bar--safe': safeArea }">
    <div class="nm-nav-bar__side">
      <slot name="left">
        <button v-if="showBack" type="button" class="nm-touch-button" :aria-label="backLabel" @click="$emit('back', $event)">
          <Icon :icon="ChevronLeft" :size="22" />
        </button>
      </slot>
    </div>
    <div class="nm-nav-bar__title"><slot>{{ title }}</slot></div>
    <div class="nm-nav-bar__side nm-nav-bar__side--right"><slot name="right" /></div>
  </header>
</template>
