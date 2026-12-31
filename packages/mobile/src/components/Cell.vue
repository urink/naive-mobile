<script setup lang="ts">
import { ChevronRight } from '@lucide/vue'
import Icon from './Icon.vue'

const props = defineProps<{
  title?: string
  description?: string
  value?: string | number
  clickable?: boolean
  disabled?: boolean
  arrow?: boolean
}>()
const emit = defineEmits<{ click: [event: MouseEvent] }>()

function onClick(event: MouseEvent) {
  if (props.clickable && !props.disabled) emit('click', event)
}
</script>

<template>
  <component :is="clickable ? 'button' : 'div'" class="nm-cell"
    :class="{ 'nm-cell--clickable': clickable, 'nm-cell--disabled': disabled }"
    :type="clickable ? 'button' : undefined" :disabled="clickable ? disabled : undefined" @click="onClick">
    <span v-if="$slots.icon" class="nm-cell__icon"><slot name="icon" /></span>
    <span class="nm-cell__body">
      <span class="nm-cell__title"><slot>{{ title }}</slot></span>
      <span v-if="description || $slots.description" class="nm-cell__description"><slot name="description">{{ description }}</slot></span>
    </span>
    <span v-if="value !== undefined || $slots.value" class="nm-cell__value"><slot name="value">{{ value }}</slot></span>
    <slot name="right"><Icon v-if="arrow" :icon="ChevronRight" class="nm-cell__arrow" :size="18" /></slot>
  </component>
</template>
