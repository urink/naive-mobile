<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import Icon from './Icon.vue'
import Button from './Button.vue'
import { addDays, clampDate, dateKey, dateOrdinal, dateRange, daysInMonth, monthIndex, monthKey, parseDateKey, todayKey, weekday } from '../date-utils'
import { useMobileTheme } from '../use-mobile-theme'
import type { CalendarMode, CalendarValue } from '../types'

const props = withDefaults(defineProps<{
  value: CalendarValue
  mode?: CalendarMode
  month?: string
  min?: string
  max?: string
  disabled?: boolean
  disabledDate?: (date: string) => boolean
  firstDayOfWeek?: 0 | 1
  showConfirm?: boolean
}>(), { mode: 'single', min: '1900-01-01', max: '2100-12-31', firstDayOfWeek: 1 })
const emit = defineEmits<{
  'update:value': [value: CalendarValue]
  'update:month': [month: string]
  confirm: [value: CalendarValue]
  invalid: [message: string]
}>()
const themeStyle = useMobileTheme()
const root = ref<HTMLElement>()
const pendingStart = ref<string | null>(null)
const errorMessage = ref('')
const focusedDate = ref<string | null>(null)
const bounds = computed(() => {
  dateRange(props.min, props.max)
  return {
    first: monthIndex(props.min.slice(0, 7)), last: monthIndex(props.max.slice(0, 7)),
    firstDay: dateOrdinal(props.min), lastDay: dateOrdinal(props.max)
  }
})
const selected = computed<CalendarValue>(() => {
  if (props.value === null) return null
  if (props.mode === 'single' ? typeof props.value !== 'string' : !Array.isArray(props.value)) {
    throw new Error('[NmCalendar] value must match the selected mode')
  }
  const dates = typeof props.value === 'string' ? [props.value] : props.value
  if (dates.length !== (props.mode === 'single' ? 1 : 2)) throw new Error('[NmCalendar] A range requires two dates')
  for (const date of dates) {
    parseDateKey(date)
    if (date < props.min || date > props.max) throw new Error('[NmCalendar] value must be within min/max')
  }
  if (Array.isArray(props.value) && props.value[0] > props.value[1]) throw new Error('[NmCalendar] Range dates must be ordered')
  return props.value
})
function initialMonth() {
  const value = selected.value
  return clampDate(typeof value === 'string' ? value : value?.[0] ?? todayKey(), props.min, props.max).slice(0, 7)
}
const internalMonth = ref(initialMonth())
const displayedMonth = computed(() => {
  if (props.month !== undefined) {
    const index = monthIndex(props.month)
    if (index < bounds.value.first || index > bounds.value.last) throw new Error('[NmCalendar] month must intersect min/max')
    return props.month
  }
  return monthKey(Math.min(bounds.value.last, Math.max(bounds.value.first, monthIndex(internalMonth.value))))
})
const displayedIndex = computed(() => monthIndex(displayedMonth.value))
const heading = computed(() => {
  const { year, month } = parseDateKey(`${displayedMonth.value}-01`)
  return `${year}年${month}月`
})
const weekLabels = computed(() => props.firstDayOfWeek === 1 ? ['一', '二', '三', '四', '五', '六', '日'] : ['日', '一', '二', '三', '四', '五', '六'])
const weeks = computed(() => {
  const first = `${displayedMonth.value}-01`
  const { year, month } = parseDateKey(first)
  const offset = (weekday(first) - props.firstDayOfWeek + 7) % 7
  const days: (string | null)[] = Array(offset).fill(null)
  for (let day = 1; day <= daysInMonth(year, month); day++) days.push(dateKey({ year, month, day }))
  while (days.length % 7) days.push(null)
  return Array.from({ length: days.length / 7 }, (_, index) => days.slice(index * 7, index * 7 + 7))
})
function isDisabled(date: string) {
  return props.disabled || date < props.min || date > props.max || props.disabledDate?.(date) === true
}
function isSelected(date: string) {
  if (pendingStart.value !== null) return date === pendingStart.value
  const value = selected.value
  return Array.isArray(value) ? date >= value[0] && date <= value[1] : value === date
}
const tabDate = computed(() => {
  if (focusedDate.value?.startsWith(displayedMonth.value) && !isDisabled(focusedDate.value)) return focusedDate.value
  const value = pendingStart.value ?? (typeof selected.value === 'string' ? selected.value : selected.value?.[0])
  if (value?.startsWith(displayedMonth.value) && !isDisabled(value)) return value
  return weeks.value.flat().find(date => date !== null && !isDisabled(date)) ?? null
})
const confirmable = computed(() => !props.disabled && pendingStart.value === null && selected.value !== null &&
  (typeof selected.value === 'string' ? !isDisabled(selected.value) : !rangeBlocked(selected.value[0], selected.value[1])))

function rangeBlocked(first: string, last: string) {
  for (let date = first; ; date = addDays(date, 1)) {
    if (isDisabled(date)) return true
    if (date === last) return false
  }
}
function select(date: string) {
  if (isDisabled(date)) return
  focusedDate.value = date
  errorMessage.value = ''
  if (props.mode === 'single') emit('update:value', date)
  else if (pendingStart.value === null) pendingStart.value = date
  else {
    const range: [string, string] = date < pendingStart.value ? [date, pendingStart.value] : [pendingStart.value, date]
    if (rangeBlocked(range[0], range[1])) {
      errorMessage.value = '所选范围包含不可选日期，请重新选择结束日期'
      emit('invalid', errorMessage.value)
      return
    }
    pendingStart.value = null
    emit('update:value', range)
  }
}
function navigateMonth(index: number) {
  if (props.disabled || index < bounds.value.first || index > bounds.value.last) return
  const next = monthKey(index)
  if (props.month === undefined) internalMonth.value = next
  emit('update:month', next)
}
function onDayKeydown(event: KeyboardEvent, date: string) {
  if (event.isComposing || props.disabled) return
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    select(date)
    return
  }
  let amount: number
  if (event.key === 'ArrowLeft') amount = -1
  else if (event.key === 'ArrowRight') amount = 1
  else if (event.key === 'ArrowUp') amount = -7
  else if (event.key === 'ArrowDown') amount = 7
  else if (event.key === 'Home') amount = -((weekday(date) - props.firstDayOfWeek + 7) % 7)
  else if (event.key === 'End') amount = 6 - ((weekday(date) - props.firstDayOfWeek + 7) % 7)
  else return
  event.preventDefault()
  if (amount === 0 || (amount < 0 && date === props.min) || (amount > 0 && date === props.max)) return
  const targetDay = dateOrdinal(date) + amount
  if (targetDay < bounds.value.firstDay || targetDay > bounds.value.lastDay) return
  let next = addDays(date, amount)
  if (next < props.min || next > props.max) return
  while (isDisabled(next)) {
    if (amount < 0 ? next === props.min : next === props.max) return
    next = addDays(next, amount < 0 ? -1 : 1)
  }
  focusedDate.value = next
  if (next.slice(0, 7) !== displayedMonth.value) navigateMonth(monthIndex(next.slice(0, 7)))
  nextTick(() => root.value?.querySelector<HTMLButtonElement>(`button[data-date="${next}"]`)?.focus())
}
watch([() => props.value, () => props.mode], () => {
  pendingStart.value = null
  errorMessage.value = ''
  focusedDate.value = null
  if (props.month === undefined) internalMonth.value = initialMonth()
}, { deep: true })
</script>

<template>
  <div ref="root" class="nm-calendar" :style="themeStyle">
    <header class="nm-calendar__header">
      <button type="button" class="nm-touch-button" aria-label="上个月" :tabindex="disabled || displayedIndex <= bounds.first ? -1 : 0" :disabled="disabled || displayedIndex <= bounds.first" @click="navigateMonth(displayedIndex - 1)"><Icon :icon="ChevronLeft" /></button>
      <span class="nm-calendar__month" aria-live="polite">{{ heading }}</span>
      <button type="button" class="nm-touch-button" aria-label="下个月" :tabindex="disabled || displayedIndex >= bounds.last ? -1 : 0" :disabled="disabled || displayedIndex >= bounds.last" @click="navigateMonth(displayedIndex + 1)"><Icon :icon="ChevronRight" /></button>
    </header>
    <div role="grid" :aria-label="heading" class="nm-calendar__grid">
      <div role="row" class="nm-calendar__week"><span v-for="label in weekLabels" :key="label" role="columnheader">{{ label }}</span></div>
      <div v-for="(week, index) in weeks" :key="index" role="row" class="nm-calendar__week">
        <template v-for="(date, column) in week" :key="column">
          <button v-if="date" type="button" role="gridcell" class="nm-calendar__day" :data-date="date"
            :class="{ 'nm-calendar__day--selected': isSelected(date), 'nm-calendar__day--today': date === todayKey() }"
            :aria-label="date" :aria-selected="isSelected(date)" :disabled="isDisabled(date)"
            :tabindex="date === tabDate ? 0 : -1" @click="select(date)" @keydown="onDayKeydown($event, date)">{{ Number(date.slice(8)) }}</button>
          <span v-else role="gridcell" aria-disabled="true" />
        </template>
      </div>
    </div>
    <p v-if="pendingStart" class="nm-calendar__hint" role="status">已选择 {{ pendingStart }}，请选择结束日期</p>
    <p v-if="errorMessage" class="nm-calendar__error" role="alert">{{ errorMessage }}</p>
    <Button v-if="showConfirm" type="primary" block :disabled="!confirmable" :tabindex="confirmable ? 0 : -1" class="nm-calendar__confirm"
      @click="confirmable && $emit('confirm', selected)">确认日期</Button>
  </div>
</template>
