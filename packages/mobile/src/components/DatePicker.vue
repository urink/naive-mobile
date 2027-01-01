<script setup lang="ts">
import { computed } from 'vue'
import Picker from './Picker.vue'
import { clampDate, dateKey, dateRange, daysInMonth, parseDateKey, todayKey } from '../date-utils'
import type { PickerColumn, PickerValue } from '../types'

const props = withDefaults(defineProps<{
  value: string | null
  min?: string
  max?: string
  defaultDate?: string
  title?: string
  showToolbar?: boolean
  disabled?: boolean
}>(), { min: '1900-01-01', max: '2100-12-31', title: '选择日期', showToolbar: true })
const emit = defineEmits<{ 'update:value': [value: string]; confirm: [value: string]; cancel: [] }>()
const bounds = computed(() => dateRange(props.min, props.max))
const displayed = computed(() => {
  // Read first so an invalid min/max throws even when value is null.
  // eslint-disable-next-line @typescript-eslint/no-unused-expressions
  bounds.value
  if (props.value !== null) {
    parseDateKey(props.value)
    if (props.value < props.min || props.value > props.max) throw new Error('[NmDatePicker] value must be within min/max')
    return props.value
  }
  return clampDate(props.defaultDate ?? todayKey(), props.min, props.max)
})
const parts = computed(() => parseDateKey(displayed.value))
const values = computed<PickerValue>(() => [parts.value.year, parts.value.month, parts.value.day])
function options(first: number, last: number, suffix: string) {
  return Array.from({ length: last - first + 1 }, (_, index) => ({ value: first + index, label: `${first + index}${suffix}` }))
}
function monthBounds(year: number) {
  return { first: year === bounds.value.first.year ? bounds.value.first.month : 1, last: year === bounds.value.last.year ? bounds.value.last.month : 12 }
}
function dayBounds(year: number, month: number) {
  const { first, last } = bounds.value
  return {
    first: year === first.year && month === first.month ? first.day : 1,
    last: year === last.year && month === last.month ? last.day : daysInMonth(year, month)
  }
}
const columns = computed<PickerColumn[]>(() => {
  const { year, month } = parts.value
  const months = monthBounds(year)
  const days = dayBounds(year, month)
  return [
    { label: '年', options: options(bounds.value.first.year, bounds.value.last.year, '年') },
    { label: '月', options: options(months.first, months.last, '月') },
    { label: '日', options: options(days.first, days.last, '日') }
  ]
})
function update(next: PickerValue) {
  if (props.disabled) return
  const [year, requestedMonth, requestedDay] = next
  if (typeof year !== 'number' || typeof requestedMonth !== 'number' || typeof requestedDay !== 'number') {
    throw new Error('[NmDatePicker] Date columns require numeric values')
  }
  const months = monthBounds(year)
  const month = Math.min(months.last, Math.max(months.first, requestedMonth))
  const days = dayBounds(year, month)
  const day = Math.min(days.last, Math.max(days.first, requestedDay))
  emit('update:value', dateKey({ year, month, day }))
}
function confirm() {
  if (props.disabled) return
  if (props.value === null) emit('update:value', displayed.value)
  emit('confirm', displayed.value)
}
</script>

<template>
  <Picker class="nm-date-picker" :value="values" :columns="columns" :title="title"
    :disabled="disabled" :show-toolbar="showToolbar" @update:value="update" @confirm="confirm" @cancel="$emit('cancel')" />
</template>
