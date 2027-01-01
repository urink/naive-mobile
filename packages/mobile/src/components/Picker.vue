<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import Button from './Button.vue'
import { useMobileTheme } from '../use-mobile-theme'
import type { PickerColumn, PickerValue } from '../types'

const props = withDefaults(defineProps<{
  columns: PickerColumn[]
  value: PickerValue
  title?: string
  showToolbar?: boolean
  confirmText?: string
  cancelText?: string
  disabled?: boolean
}>(), { title: '请选择', showToolbar: true, confirmText: '确认', cancelText: '取消' })
defineSlots<{ option?: (props: { option: PickerColumn['options'][number]; index: number; columnIndex: number }) => unknown }>()
const emit = defineEmits<{
  'update:value': [value: PickerValue]
  change: [value: PickerValue, columnIndex: number]
  confirm: [value: PickerValue]
  cancel: []
}>()
const themeStyle = useMobileTheme()
const root = ref<HTMLElement>()
const timers = new Map<number, ReturnType<typeof setTimeout>>()
const userScrolling = new Set<number>()
// Index under the fixed center band, per column; follows the scroll position before the value commits.
const centered = reactive<Record<number, number>>({})
const selections = computed(() => {
  if (props.value.length !== props.columns.length) throw new Error('[NmPicker] value length must match columns')
  return props.columns.map((column, index) => {
    const keys = new Set<string>()
    for (const option of column.options) {
      const key = `${typeof option.value}:${option.value}`
      if (keys.has(key)) throw new Error('[NmPicker] Option values must be unique in each column')
      keys.add(key)
    }
    const value = props.value[index]
    const selected = column.options.findIndex(option => option.value === value)
    if (value !== null && selected < 0) throw new Error(`[NmPicker] Unknown value in column ${column.label}`)
    return selected
  })
})
const complete = computed(() => !props.disabled && props.columns.length > 0 &&
  props.columns.every((column, index) => {
    const option = column.options[selections.value[index] ?? -1]
    return option !== undefined && !option.disabled
  }))

function clearTimers() {
  for (const timer of timers.values()) clearTimeout(timer)
  timers.clear()
  userScrolling.clear()
}
function syncPositions(animate = false) {
  userScrolling.clear()
  const smooth = animate && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  root.value?.querySelectorAll<HTMLElement>('.nm-picker__list').forEach((element, index) => {
    const selected = selections.value[index] ?? -1
    if (selected < 0) return
    // A hidden list cannot animate (and fires no scroll events), so jump there.
    if (smooth && element.clientHeight && element.scrollTo) element.scrollTo({ top: selected * 44, behavior: 'smooth' })
    else {
      element.scrollTop = selected * 44
      centered[index] = selected
    }
  })
}
function select(columnIndex: number, optionIndex: number) {
  const option = props.columns[columnIndex]?.options[optionIndex]
  if (props.disabled || !option || option.disabled || props.value[columnIndex] === option.value) return
  const next = [...props.value]
  next[columnIndex] = option.value
  emit('update:value', next)
  emit('change', next, columnIndex)
  nextTick(() => syncPositions(true))
}
function nearestEnabled(columnIndex: number, index: number): number {
  const options = props.columns[columnIndex]?.options ?? []
  for (let distance = 0; distance < options.length; distance++) {
    for (const candidate of [index + distance, index - distance]) {
      if (candidate >= 0 && candidate < options.length && !options[candidate]?.disabled) return candidate
    }
  }
  return -1
}
function onScroll(columnIndex: number, event: Event) {
  if (!(event.target instanceof HTMLElement)) return
  const element = event.target
  const count = props.columns[columnIndex]?.options.length ?? 0
  centered[columnIndex] = Math.min(count - 1, Math.max(0, Math.round(element.scrollTop / 44)))
  if (props.disabled || !userScrolling.has(columnIndex)) return
  const previous = timers.get(columnIndex)
  if (previous !== undefined) clearTimeout(previous)
  timers.set(columnIndex, setTimeout(() => {
    timers.delete(columnIndex)
    userScrolling.delete(columnIndex)
    const options = props.columns[columnIndex]?.options ?? []
    const index = nearestEnabled(columnIndex, Math.min(options.length - 1, Math.max(0, Math.round(element.scrollTop / 44))))
    if (index >= 0) select(columnIndex, index)
    nextTick(() => syncPositions(true))
  }, 120))
}
function onKeydown(columnIndex: number, event: KeyboardEvent) {
  const options = props.columns[columnIndex]?.options ?? []
  let index = selections.value[columnIndex] ?? -1
  let direction = 1
  if (event.key === 'ArrowDown') index++
  else if (event.key === 'ArrowUp') { index = index < 0 ? options.length - 1 : index - 1; direction = -1 }
  else if (event.key === 'Home') index = 0
  else if (event.key === 'End') { index = options.length - 1; direction = -1 }
  else return
  event.preventDefault()
  while (index >= 0 && index < options.length && options[index]?.disabled) index += direction
  if (index >= 0 && index < options.length) select(columnIndex, index)
}
watch([() => props.columns, () => props.value], () => {
  clearTimers()
  nextTick(() => syncPositions(true))
}, { deep: true, flush: 'post' })
onMounted(() => syncPositions())
onBeforeUnmount(clearTimers)
</script>

<template>
  <div ref="root" class="nm-picker" :style="themeStyle">
    <header v-if="showToolbar" class="nm-picker__toolbar">
      <Button secondary tabindex="0" data-action="cancel" @click="$emit('cancel')">{{ cancelText }}</Button>
      <span class="nm-picker__title">{{ title }}</span>
      <Button type="primary" secondary :disabled="!complete" :tabindex="complete ? 0 : -1" data-action="confirm" @click="complete && $emit('confirm', [...value])">{{ confirmText }}</Button>
    </header>
    <div class="nm-picker__columns">
      <div v-for="(column, columnIndex) in columns" :key="columnIndex" class="nm-picker__column">
        <div class="nm-picker__label">{{ column.label }}</div>
        <div class="nm-picker__wheel">
          <div class="nm-picker__list" role="listbox" :aria-label="column.label" :aria-disabled="disabled ? 'true' : undefined"
            :tabindex="disabled ? -1 : 0" @keydown="onKeydown(columnIndex, $event)"
            @pointerdown="userScrolling.add(columnIndex)" @wheel="userScrolling.add(columnIndex)" @scroll="onScroll(columnIndex, $event)">
            <button v-for="(option, index) in column.options" :key="`${typeof option.value}:${option.value}`"
              type="button" tabindex="-1" role="option" class="nm-picker__option"
              :class="{ 'nm-picker__option--center': (centered[columnIndex] ?? selections[columnIndex]) === index }" :aria-label="option.label"
              :aria-selected="selections[columnIndex] === index" :disabled="disabled || option.disabled" @click="select(columnIndex, index)">
              <slot name="option" :option="option" :index="index" :column-index="columnIndex">{{ option.label }}</slot>
            </button>
            <span v-if="!column.options.length" class="nm-picker__empty">暂无选项</span>
          </div>
          <div class="nm-picker__indicator" aria-hidden="true" />
        </div>
      </div>
    </div>
  </div>
</template>
