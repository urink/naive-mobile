<script setup lang="ts">
import type { MobileValue, TabBarItem } from '../types'
import Icon from './Icon.vue'
import Badge from './Badge.vue'

withDefaults(defineProps<{
  value: MobileValue
  items: TabBarItem[]
  label?: string
  safeArea?: boolean
}>(), { label: '底部导航', safeArea: true })
const emit = defineEmits<{ 'update:value': [value: MobileValue]; change: [value: MobileValue] }>()

function select(item: TabBarItem) {
  if (item.disabled) return
  emit('update:value', item.name)
  emit('change', item.name)
}
</script>

<template>
  <nav class="nm-tab-bar" :class="{ 'nm-tab-bar--safe': safeArea }" :aria-label="label">
    <button v-for="item in items" :key="item.name" type="button" class="nm-tab-bar__item"
      :class="{ 'nm-tab-bar__item--active': value === item.name }" :disabled="item.disabled"
      :aria-current="value === item.name ? 'page' : undefined" @click="select(item)">
      <Badge :value="item.badge">
        <Icon v-if="item.icon" :icon="item.icon" :size="22" />
      </Badge>
      <span>{{ item.label }}</span>
    </button>
  </nav>
</template>
