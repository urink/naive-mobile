<script setup lang="ts">
import { ref } from 'vue'
import { Code, Layers, Smartphone } from '@lucide/vue'
import { NmButton, NmCalendar, NmDatePicker, NmIcon, NmPicker, NmPopup, NmSwipe } from 'naive-mobile'
import type { CalendarValue, PickerColumn, PickerValue } from 'naive-mobile'

defineProps<{ componentId: string; overlayTo?: HTMLElement }>()
const pickerValue = ref<PickerValue>(['sh', 'standard'])
const savedPicker = ref<PickerValue>(['sh', 'standard'])
const pickerShow = ref(false)
const columns: PickerColumn[] = [
  { label: '城市', options: [{ label: '上海', value: 'sh' }, { label: '北京', value: 'bj' }, { label: '深圳', value: 'sz' }, { label: '暂不可选', value: 'disabled', disabled: true }] },
  { label: '配送', options: [{ label: '标准配送', value: 'standard' }, { label: '快速配送', value: 'express' }] }
]
const date = ref<string | null>('2024-02-29')
const savedDate = ref<string | null>('2024-02-29')
const dateShow = ref(false)
const switchMode = ref<'month' | 'year-month' | 'none'>('month')
const switchModes = [{ value: 'month', label: '按月' }, { value: 'year-month', label: '按年月' }, { value: 'none', label: '平铺' }] as const
const calendarValue = ref<CalendarValue>('2026-12-31')
const rangeValue = ref<CalendarValue>(null)
const month = ref('2026-12')
const rangeMonth = ref('2027-01')
const swipeValue = ref(0)
const autoEnabled = ref(false)
const feedback = ref('')
const cards = [
  { title: '触控优先', description: '为移动端设计的点击区域与安全区。', icon: Smartphone },
  { title: '同一套主题', description: '与 Naive UI 共享熟悉的色彩语言。', icon: Layers },
  { title: '类型友好', description: '清晰的受控 API 与 TypeScript 声明。', icon: Code }
]
function describePicker(value: PickerValue) {
  return columns.map((column, index) => column.options.find(option => option.value === value[index])?.label ?? '未选择').join(' · ')
}
function confirmPicker(value: PickerValue) {
  savedPicker.value = [...value]
  pickerShow.value = false
  feedback.value = `已确认：${describePicker(value)}`
}
function cancelPicker() {
  pickerValue.value = [...savedPicker.value]
  pickerShow.value = false
  feedback.value = '已取消修改'
}
function confirmDate(value: string) {
  savedDate.value = value
  dateShow.value = false
  feedback.value = `已确认：${value}`
}
function cancelDate() {
  date.value = savedDate.value
  dateShow.value = false
  feedback.value = '已取消日期修改'
}
function formatCalendar(value: CalendarValue) {
  return Array.isArray(value) ? value.join(' 至 ') : value ?? '尚未选择'
}
</script>

<template>
  <div class="advanced-demo">
    <template v-if="componentId === 'picker'">
      <p class="demo-caption">点击、滚动或使用方向键选择</p>
      <NmPicker v-model:value="pickerValue" :columns="columns" title="选择配送" @confirm="confirmPicker" @cancel="cancelPicker" />
      <p class="demo-caption">候选：{{ describePicker(pickerValue) }}</p>
      <NmButton type="primary" @click="pickerValue = [...savedPicker]; pickerShow = true">弹层选择</NmButton>
      <NmPopup v-model:show="pickerShow" label="配送选择" :closable="false" :to="overlayTo" :lock-scroll="!overlayTo">
        <NmPicker v-model:value="pickerValue" :columns="columns" title="选择配送" @confirm="confirmPicker" @cancel="cancelPicker" />
      </NmPopup>
    </template>
    <template v-else-if="componentId === 'date-picker'">
      <p class="demo-caption">尝试将 2024 年的闰日切换至 2023 年</p>
      <NmDatePicker v-model:value="date" min="2023-01-01" max="2025-12-31" default-date="2024-02-29" @confirm="confirmDate" @cancel="cancelDate" />
      <p class="demo-caption">候选：{{ date || '未选择，显示默认候选日期' }}</p>
      <div class="demo-wrap">
        <NmButton type="primary" @click="date = savedDate; dateShow = true">弹层选择日期</NmButton>
        <NmButton @click="date = null">重置为空</NmButton>
      </div>
      <NmPopup v-model:show="dateShow" label="日期选择" :closable="false" :to="overlayTo" :lock-scroll="!overlayTo">
        <NmDatePicker v-model:value="date" min="2023-01-01" max="2025-12-31" default-date="2024-02-29" @confirm="confirmDate" @cancel="cancelDate" />
      </NmPopup>
    </template>
    <template v-else-if="componentId === 'calendar'">
      <p class="demo-caption">单选：2026-12-01 至 2027-03-31</p>
      <div class="demo-wrap">
        <NmButton v-for="item in switchModes" :key="item.value" :type="switchMode === item.value ? 'primary' : 'default'"
          :aria-pressed="switchMode === item.value" @click="switchMode = item.value">{{ item.label }}</NmButton>
      </div>
      <NmCalendar v-model:value="calendarValue" v-model:month="month" :switch-mode="switchMode" min="2026-12-01" max="2027-03-31" />
      <p class="demo-caption">已选择：{{ formatCalendar(calendarValue) }}</p>
      <p class="demo-caption">范围选择：1 月 15 日不可选</p>
      <NmCalendar v-model:value="rangeValue" v-model:month="rangeMonth" mode="range" min="2027-01-01" max="2027-01-31"
        :disabled-date="value => value === '2027-01-15'" show-confirm @confirm="feedback = `已确认：${formatCalendar($event)}`" />
      <p class="demo-caption">已选择范围：{{ formatCalendar(rangeValue) }}</p>
    </template>
    <template v-else-if="componentId === 'swipe'">
      <p class="demo-caption">水平拖动、方向键或点击指示器</p>
      <NmSwipe v-model:value="swipeValue" :count="cards.length" :autoplay="autoEnabled ? 1500 : 0">
        <template #default="{ index }">
          <div v-if="cards[index]" class="advanced-slide" :class="`advanced-slide--${index}`">
            <NmIcon :icon="cards[index].icon" :size="30" />
            <h3>{{ cards[index].title }}</h3>
            <p>{{ cards[index].description }}</p>
          </div>
        </template>
      </NmSwipe>
      <p class="demo-caption">当前第 {{ swipeValue + 1 }} 页 / {{ cards.length }} 页</p>
      <NmButton secondary @click="autoEnabled = !autoEnabled">{{ autoEnabled ? '关闭自动播放' : '开启自动播放' }}</NmButton>
      <p class="demo-caption">自动播放默认关闭；开启后每 1.5 秒切换。聚焦会暂停，需显式继续。减少动画偏好下不播放。</p>
    </template>
    <p v-if="feedback" class="demo-feedback" role="status">{{ feedback }}</p>
  </div>
</template>
