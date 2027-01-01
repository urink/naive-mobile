<script setup lang="ts">
import { NCollapse, NCollapseItem } from 'naive-ui'
import type { CollapseItem, MobileValue } from '../types'

const props = defineProps<{
  items: CollapseItem[]
  value: MobileValue[]
  accordion?: boolean
}>()
defineSlots<{ default: (props: { name: MobileValue }) => unknown }>()
const emit = defineEmits<{ 'update:value': [value: MobileValue[]] }>()

function toggle(item: CollapseItem) {
  if (item.disabled) return
  const open = props.value.includes(item.name)
  if (props.accordion) emit('update:value', open ? [] : [item.name])
  else emit('update:value', open ? props.value.filter(name => name !== item.name) : [...props.value, item.name])
}
</script>

<template>
  <!-- Headers are native buttons, so toggling is handled here rather than by NCollapse. -->
  <NCollapse class="nm-collapse" :expanded-names="value">
    <NCollapseItem v-for="item in items" :key="item.name" :name="item.name" :disabled="item.disabled">
      <template #header>
        <button type="button" class="nm-collapse__header" :disabled="item.disabled"
          :aria-expanded="value.includes(item.name)" @click.stop="toggle(item)">{{ item.title }}</button>
      </template>
      <slot v-bind="{ name: item.name }" />
    </NCollapseItem>
  </NCollapse>
</template>
