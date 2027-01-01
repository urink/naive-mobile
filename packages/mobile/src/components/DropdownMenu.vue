<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { Check, ChevronDown, ChevronUp } from '@lucide/vue'
import Icon from './Icon.vue'
import { useMobileTheme } from '../use-mobile-theme'
import type { DropdownMenuItem, MobileValue } from '../types'

const props = withDefaults(defineProps<{
  items: DropdownMenuItem[]
  value: Record<string, MobileValue>
  zIndex?: number
}>(), { zIndex: 20 })
const emit = defineEmits<{
  'update:value': [value: Record<string, MobileValue>]
  change: [name: string, value: MobileValue]
}>()
const themeStyle = useMobileTheme()
const id = useId()
const root = ref<HTMLElement>()
const opened = ref<string>()

const selectedLabel = (item: DropdownMenuItem) =>
  item.options.find(option => option.value === props.value[item.name])?.label ?? item.label
function toggle(item: DropdownMenuItem) {
  if (!item.disabled) opened.value = opened.value === item.name ? undefined : item.name
}
function select(item: DropdownMenuItem, value: MobileValue) {
  opened.value = undefined
  if (props.value[item.name] === value) return
  emit('update:value', { ...props.value, [item.name]: value })
  emit('change', item.name, value)
}
function onOutside(event: Event) {
  if (opened.value !== undefined && event.target instanceof Node && !root.value?.contains(event.target)) opened.value = undefined
}
function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || opened.value === undefined) return
  event.stopPropagation()
  const index = props.items.findIndex(item => item.name === opened.value)
  opened.value = undefined
  root.value?.querySelectorAll<HTMLElement>('.nm-dropdown-menu__title')[index]?.focus()
}
onMounted(() => document.addEventListener('pointerdown', onOutside))
onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutside))
</script>

<template>
  <div ref="root" class="nm-dropdown-menu" :style="[themeStyle, opened !== undefined ? { zIndex } : {}]" @keydown="onKeydown">
    <div class="nm-dropdown-menu__bar">
      <button v-for="(item, index) in items" :key="item.name" type="button" class="nm-dropdown-menu__title"
        :disabled="item.disabled" aria-haspopup="listbox" :aria-expanded="opened === item.name"
        :aria-controls="`${id}-${index}`" :aria-label="`${item.label}：${selectedLabel(item)}`" @click="toggle(item)">
        <span>{{ selectedLabel(item) }}</span><Icon :icon="opened === item.name ? ChevronUp : ChevronDown" :size="14" />
      </button>
    </div>
    <template v-for="(item, index) in items" :key="item.name">
      <div v-if="opened === item.name" class="nm-dropdown-menu__overlay">
        <div :id="`${id}-${index}`" class="nm-dropdown-menu__panel" role="listbox" :aria-label="item.label">
          <button v-for="option in item.options" :key="`${typeof option.value}:${option.value}`" type="button" role="option"
            class="nm-dropdown-menu__option" :aria-selected="value[item.name] === option.value" :disabled="option.disabled"
            @click="select(item, option.value)">
            <span>{{ option.label }}</span><Icon v-if="value[item.name] === option.value" :icon="Check" :size="16" />
          </button>
        </div>
        <div class="nm-dropdown-menu__mask" @click="opened = undefined" />
      </div>
    </template>
  </div>
</template>
