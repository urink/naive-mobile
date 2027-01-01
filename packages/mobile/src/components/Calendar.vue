<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from '@lucide/vue'
import Icon from './Icon.vue'
import Button from './Button.vue'
import { addDays, clampDate, dateKey, dateOrdinal, dateRange, daysInMonth, monthIndex, monthKey, parseDateKey, todayKey, weekday } from '../date-utils'
import { useMobileTheme } from '../use-mobile-theme'
import type { CalendarMode, CalendarSwitchMode, CalendarValue } from '../types'

const props = withDefaults(defineProps<{
  value: CalendarValue
  mode?: CalendarMode
  switchMode?: CalendarSwitchMode
  month?: string
  min?: string
  max?: string
  height?: string
  disabled?: boolean
  disabledDate?: (date: string) => boolean
  firstDayOfWeek?: 0 | 1
  showConfirm?: boolean
}>(), { mode: 'single', switchMode: 'month', height: '360px', firstDayOfWeek: 1 })
const emit = defineEmits<{
  'update:value': [value: CalendarValue]
  'update:month': [month: string]
  confirm: [value: CalendarValue]
  invalid: [message: string]
}>()
const themeStyle = useMobileTheme()
const root = ref<HTMLElement>()
const viewport = ref<HTMLElement>()
const pendingStart = ref<string | null>(null)
const errorMessage = ref('')
const focusedDate = ref<string | null>(null)
const flat = computed(() => props.switchMode === 'none')

// A flat list renders every month, so its default range is short (today to six months ahead) and widens to fit value.
const limits = computed(() => {
  if (!flat.value) return { min: props.min ?? '1900-01-01', max: props.max ?? '2100-12-31' }
  const dates = (Array.isArray(props.value) ? props.value : [props.value]).filter((date): date is string => !!date)
  const today = todayKey()
  const min = props.min ?? [today, ...dates, ...(props.max ? [props.max] : [])].sort()[0]!
  const { year, month } = parseDateKey(`${monthKey(monthIndex(min.slice(0, 7)) + 6)}-01`)
  const max = props.max ?? [dateKey({ year, month, day: daysInMonth(year, month) }), ...dates].sort().at(-1)!
  return { min, max }
})
const bounds = computed(() => {
  const { min, max } = limits.value
  dateRange(min, max)
  return {
    first: monthIndex(min.slice(0, 7)), last: monthIndex(max.slice(0, 7)),
    firstDay: dateOrdinal(min), lastDay: dateOrdinal(max)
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
    if (date < limits.value.min || date > limits.value.max) throw new Error('[NmCalendar] value must be within min/max')
  }
  if (Array.isArray(props.value) && props.value[0] > props.value[1]) throw new Error('[NmCalendar] Range dates must be ordered')
  return props.value
})
function initialMonth() {
  const value = selected.value
  return clampDate(typeof value === 'string' ? value : value?.[0] ?? todayKey(), limits.value.min, limits.value.max).slice(0, 7)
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
// In a flat list the month scrolled into view may differ from the month prop.
const visibleMonth = ref(displayedMonth.value)
function monthTitle(key: string) {
  const { year, month } = parseDateKey(`${key}-01`)
  return `${year}年${month}月`
}
const heading = computed(() => monthTitle(flat.value ? visibleMonth.value : displayedMonth.value))
const weekLabels = computed(() => props.firstDayOfWeek === 1 ? ['一', '二', '三', '四', '五', '六', '日'] : ['日', '一', '二', '三', '四', '五', '六'])
function weeksOf(key: string) {
  const first = `${key}-01`
  const { year, month } = parseDateKey(first)
  const offset = (weekday(first) - props.firstDayOfWeek + 7) % 7
  const days: (string | null)[] = Array(offset).fill(null)
  for (let day = 1; day <= daysInMonth(year, month); day++) days.push(dateKey({ year, month, day }))
  while (days.length % 7) days.push(null)
  return Array.from({ length: days.length / 7 }, (_, index) => days.slice(index * 7, index * 7 + 7))
}
const months = computed(() => {
  const keys = flat.value
    ? Array.from({ length: bounds.value.last - bounds.value.first + 1 }, (_, index) => monthKey(bounds.value.first + index))
    : [displayedMonth.value]
  return keys.map(key => ({ key, title: monthTitle(key), weeks: weeksOf(key) }))
})
function isDisabled(date: string) {
  return props.disabled || date < limits.value.min || date > limits.value.max || props.disabledDate?.(date) === true
}
function isSelected(date: string) {
  if (pendingStart.value !== null) return date === pendingStart.value
  const value = selected.value
  return Array.isArray(value) ? date >= value[0] && date <= value[1] : value === date
}
const tabDate = computed(() => {
  const shown = (date: string) => flat.value || date.startsWith(displayedMonth.value)
  if (focusedDate.value && shown(focusedDate.value) && !isDisabled(focusedDate.value)) return focusedDate.value
  const value = pendingStart.value ?? (typeof selected.value === 'string' ? selected.value : selected.value?.[0])
  if (value && shown(value) && !isDisabled(value)) return value
  return months.value.flatMap(month => month.weeks.flat()).find(date => date !== null && !isDisabled(date)) ?? null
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
const offset = ref(0)
const slide = ref<'next' | 'previous'>()
let gesture: { id: number; x: number; y: number; direction: 'pending' | 'horizontal' | 'vertical' } | undefined
let suppressUntil = 0
watch(displayedIndex, (index, previous) => { slide.value = flat.value ? undefined : index > previous ? 'next' : 'previous' })
function stepYear(years: number) {
  navigateMonth(Math.min(bounds.value.last, Math.max(bounds.value.first, displayedIndex.value + years * 12)))
}
function monthElement(key: string) {
  return viewport.value?.querySelector<HTMLElement>(`[data-month="${key}"]`)
}
// The last months may not reach the top; ignore the scroll event caused by our own jump.
let jumpedTop: number | undefined
function scrollToMonth(key: string) {
  visibleMonth.value = key
  const element = monthElement(key)
  if (!viewport.value || !element) return
  viewport.value.scrollTop = element.offsetTop
  jumpedTop = viewport.value.scrollTop
}
function onScroll() {
  if (!flat.value || !viewport.value) return
  const top = viewport.value.scrollTop
  if (top === jumpedTop) return
  jumpedTop = undefined
  let found = months.value[0]!.key
  for (const { key } of months.value) {
    const element = monthElement(key)
    if (element && element.offsetTop <= top + 1) found = key
  }
  if (found === visibleMonth.value) return
  visibleMonth.value = found
  if (props.month === undefined) internalMonth.value = found
  emit('update:month', found)
}
// Scroll only for month changes that did not come from the user's own scrolling.
watch(() => props.month, month => { if (flat.value && month && month !== visibleMonth.value) nextTick(() => scrollToMonth(month)) })
watch(flat, isFlat => {
  slide.value = undefined
  if (isFlat) nextTick(() => scrollToMonth(displayedMonth.value))
})
onMounted(() => { if (flat.value) scrollToMonth(displayedMonth.value) })
function onPointerDown(event: PointerEvent) {
  if (flat.value || props.disabled || event.button !== 0 || event.isPrimary === false) return
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, direction: 'pending' }
}
function onPointerMove(event: PointerEvent) {
  if (!gesture || event.pointerId !== gesture.id) return
  const dx = event.clientX - gesture.x
  const dy = event.clientY - gesture.y
  if (gesture.direction === 'pending' && Math.max(Math.abs(dx), Math.abs(dy)) >= 8) {
    gesture.direction = Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical'
    if (gesture.direction === 'horizontal') (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
  }
  if (gesture.direction !== 'horizontal') return
  const blocked = (dx > 0 && displayedIndex.value <= bounds.value.first) || (dx < 0 && displayedIndex.value >= bounds.value.last)
  offset.value = blocked ? dx / 4 : dx
}
function onPointerUp(event: PointerEvent, cancelled = false) {
  if (!gesture || event.pointerId !== gesture.id) return
  const dx = event.clientX - gesture.x
  const horizontal = gesture.direction === 'horizontal'
  gesture = undefined
  offset.value = 0
  if (cancelled || !horizontal) return
  suppressUntil = Date.now() + 250
  if (Math.abs(dx) >= 50) navigateMonth(displayedIndex.value + (dx < 0 ? 1 : -1))
}
// A swipe must not also select the day it started on.
function onClick(event: MouseEvent) {
  if (Date.now() < suppressUntil) { event.preventDefault(); event.stopPropagation() }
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
  if (amount === 0 || (amount < 0 && date === limits.value.min) || (amount > 0 && date === limits.value.max)) return
  const targetDay = dateOrdinal(date) + amount
  if (targetDay < bounds.value.firstDay || targetDay > bounds.value.lastDay) return
  let next = addDays(date, amount)
  if (next < limits.value.min || next > limits.value.max) return
  while (isDisabled(next)) {
    if (amount < 0 ? next === limits.value.min : next === limits.value.max) return
    next = addDays(next, amount < 0 ? -1 : 1)
  }
  focusedDate.value = next
  // A flat list scrolls to the day when it receives focus.
  if (!flat.value && next.slice(0, 7) !== displayedMonth.value) navigateMonth(monthIndex(next.slice(0, 7)))
  nextTick(() => root.value?.querySelector<HTMLButtonElement>(`button[data-date="${next}"]`)?.focus())
}
watch([() => props.value, () => props.mode], () => {
  pendingStart.value = null
  errorMessage.value = ''
  focusedDate.value = null
  // A flat list stays where the user scrolled it.
  if (props.month === undefined && !flat.value) internalMonth.value = initialMonth()
}, { deep: true })
</script>

<template>
  <div ref="root" class="nm-calendar" :style="themeStyle">
    <header class="nm-calendar__header" :class="{ 'nm-calendar__header--flat': flat }">
      <div v-if="!flat" class="nm-calendar__nav">
        <button v-if="switchMode === 'year-month'" type="button" class="nm-touch-button" aria-label="上一年" :disabled="disabled || displayedIndex <= bounds.first" @click="stepYear(-1)"><Icon :icon="ChevronsLeft" /></button>
        <button type="button" class="nm-touch-button" aria-label="上个月" :tabindex="disabled || displayedIndex <= bounds.first ? -1 : 0" :disabled="disabled || displayedIndex <= bounds.first" @click="navigateMonth(displayedIndex - 1)"><Icon :icon="ChevronLeft" /></button>
      </div>
      <span class="nm-calendar__month" aria-live="polite">{{ heading }}</span>
      <div v-if="!flat" class="nm-calendar__nav">
        <button type="button" class="nm-touch-button" aria-label="下个月" :tabindex="disabled || displayedIndex >= bounds.last ? -1 : 0" :disabled="disabled || displayedIndex >= bounds.last" @click="navigateMonth(displayedIndex + 1)"><Icon :icon="ChevronRight" /></button>
        <button v-if="switchMode === 'year-month'" type="button" class="nm-touch-button" aria-label="下一年" :disabled="disabled || displayedIndex >= bounds.last" @click="stepYear(1)"><Icon :icon="ChevronsRight" /></button>
      </div>
    </header>
    <div role="grid" :aria-label="heading" class="nm-calendar__grid">
      <div role="row" class="nm-calendar__week"><span v-for="label in weekLabels" :key="label" role="columnheader">{{ label }}</span></div>
      <div ref="viewport" class="nm-calendar__viewport" :class="{ 'nm-calendar__viewport--flat': flat }"
        :style="flat ? { height } : undefined" @scroll="onScroll">
        <div :key="flat ? 'list' : displayedMonth" class="nm-calendar__body"
          :class="[slide && `nm-calendar__body--${slide}`, { 'nm-calendar__body--paged': !flat, 'nm-calendar__body--dragging': offset }]"
          :style="offset ? { transform: `translateX(${offset}px)` } : undefined"
          @pointerdown="onPointerDown" @pointermove="onPointerMove" @pointerup="onPointerUp($event)"
          @pointercancel="onPointerUp($event, true)" @click.capture="onClick">
          <div v-for="month in months" :key="month.key" role="rowgroup" :aria-label="month.title" class="nm-calendar__section" :data-month="month.key">
            <div v-if="flat" class="nm-calendar__title" aria-hidden="true">{{ month.title }}</div>
            <div v-for="(week, index) in month.weeks" :key="index" role="row" class="nm-calendar__week">
              <template v-for="(date, column) in week" :key="column">
                <button v-if="date" type="button" role="gridcell" class="nm-calendar__day" :data-date="date"
                  :class="{ 'nm-calendar__day--selected': isSelected(date), 'nm-calendar__day--today': date === todayKey() }"
                  :aria-label="date" :aria-selected="isSelected(date)" :disabled="isDisabled(date)"
                  :tabindex="date === tabDate ? 0 : -1" @click="select(date)" @keydown="onDayKeydown($event, date)">{{ Number(date.slice(8)) }}</button>
                <span v-else role="gridcell" aria-disabled="true" />
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>
    <p v-if="pendingStart" class="nm-calendar__hint" role="status">已选择 {{ pendingStart }}，请选择结束日期</p>
    <p v-if="errorMessage" class="nm-calendar__error" role="alert">{{ errorMessage }}</p>
    <Button v-if="showConfirm" type="primary" block :disabled="!confirmable" :tabindex="confirmable ? 0 : -1" class="nm-calendar__confirm"
      @click="confirmable && $emit('confirm', selected)">确认日期</Button>
  </div>
</template>
