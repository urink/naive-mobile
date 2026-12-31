<script setup lang="ts">
import { computed } from 'vue'
import Picker from './Picker.vue'
import type { PickerColumn, PickerValue } from '../types'

const props = withDefaults(defineProps<{
  value: string | null
  showSeconds?: boolean
  min?: string
  max?: string
  defaultTime?: string
  title?: string
  showToolbar?: boolean
  disabled?: boolean
}>(), { title: '选择时间', showToolbar: true })
const emit = defineEmits<{ 'update:value': [value: string]; confirm: [value: string]; cancel: [] }>()

function toSeconds(time: string) {
  const match = (props.showSeconds ? /^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/ : /^([01]\d|2[0-3]):([0-5]\d)$/).exec(time)
  if (!match) throw new Error(`[NmTimePicker] Time must use ${props.showSeconds ? 'HH:mm:ss' : 'HH:mm'}: ${time}`)
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3] ?? 0)
}
const pad = (part: number) => String(part).padStart(2, '0')
function format(seconds: number) {
  const parts = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60]
  if (props.showSeconds) parts.push(seconds % 60)
  return parts.map(pad).join(':')
}
const bounds = computed(() => {
  const first = props.min === undefined ? 0 : toSeconds(props.min)
  const last = props.max === undefined ? (props.showSeconds ? 86399 : 86340) : toSeconds(props.max)
  if (first > last) throw new Error('[NmTimePicker] min must not be later than max')
  return { first, last }
})
const clamp = (seconds: number) => Math.min(bounds.value.last, Math.max(bounds.value.first, seconds))
const displayed = computed(() => {
  if (props.value !== null) {
    const seconds = toSeconds(props.value)
    if (seconds < bounds.value.first || seconds > bounds.value.last) throw new Error('[NmTimePicker] value must be within min/max')
    return seconds
  }
  if (props.defaultTime !== undefined) return clamp(toSeconds(props.defaultTime))
  const now = new Date()
  return clamp(now.getHours() * 3600 + now.getMinutes() * 60 + (props.showSeconds ? now.getSeconds() : 0))
})
const values = computed<PickerValue>(() => {
  const seconds = displayed.value
  const parts = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60]
  if (props.showSeconds) parts.push(seconds % 60)
  return parts
})
function options(first: number, last: number, suffix: string) {
  return Array.from({ length: last - first + 1 }, (_, index) => ({ value: first + index, label: `${pad(first + index)}${suffix}` }))
}
// Options for one unit, limited to the part of [start, start + span) inside min/max.
function range(start: number, span: number, unit: number, suffix: string) {
  const first = Math.max(start, bounds.value.first)
  const last = Math.min(start + span - 1, bounds.value.last)
  return options(Math.floor((first - start) / unit), Math.floor((last - start) / unit), suffix)
}
const columns = computed<PickerColumn[]>(() => {
  const hour = Math.floor(displayed.value / 3600) * 3600
  const minute = Math.floor(displayed.value / 60) * 60
  const result = [
    { label: '时', options: range(0, 86400, 3600, '时') },
    { label: '分', options: range(hour, 3600, 60, '分') }
  ]
  if (props.showSeconds) result.push({ label: '秒', options: range(minute, 60, 1, '秒') })
  return result
})
function update(next: PickerValue) {
  if (props.disabled) return
  const [hour, minute, second = 0] = next
  if (typeof hour !== 'number' || typeof minute !== 'number' || typeof second !== 'number') {
    throw new Error('[NmTimePicker] Time columns require numeric values')
  }
  emit('update:value', format(clamp(hour * 3600 + minute * 60 + second)))
}
function confirm() {
  if (props.disabled) return
  const time = format(displayed.value)
  if (props.value === null) emit('update:value', time)
  emit('confirm', time)
}
</script>

<template>
  <Picker class="nm-time-picker" :value="values" :columns="columns" :title="title"
    :disabled="disabled" :show-toolbar="showToolbar" @update:value="update" @confirm="confirm" @cancel="$emit('cancel')" />
</template>
