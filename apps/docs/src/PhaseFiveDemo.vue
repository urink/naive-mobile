<script setup lang="ts">
import { ref } from 'vue'
import {
  NmButton, NmCell, NmCheckboxGroup, NmImagePreview, NmRadioGroup, NmSwipeCell, NmTabs, NmTimePicker
} from 'naive-mobile'
import type { SwipeCellSide } from 'naive-mobile'

defineProps<{ componentId: string; overlayTo?: HTMLElement }>()
const fruits = ref<(string | number)[]>(['apple'])
const fruitOptions = [{ label: '苹果', value: 'apple' }, { label: '香蕉', value: 'banana' }, { label: '樱桃', value: 'cherry' }, { label: '暂时缺货', value: 'none', disabled: true }]
const delivery = ref<string | number>('standard')
const deliveryOptions = [{ label: '标准配送', value: 'standard' }, { label: '快速配送', value: 'express' }]
const tab = ref<string | number>('all')
const tabs = [{ name: 'all', label: '全部' }, { name: 'todo', label: '待处理', badge: 3 }, { name: 'done', label: '已完成' }]
const open = ref<SwipeCellSide | null>(null)
const previewShow = ref(false)
const previewIndex = ref(0)
const images = ['#18a058', '#2563eb', '#be185d'].map((color, index) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="${color}"/><text x="300" y="420" fill="#fff" font-size="96" text-anchor="middle">${index + 1}</text></svg>`)}`)
const time = ref<string | null>('09:30')
const feedback = ref('')
</script>

<template>
  <div class="advanced-demo">
    <template v-if="componentId === 'checkbox-group'">
      <NmCheckboxGroup v-model:value="fruits" :options="fruitOptions" :max="2" label="水果" />
      <p class="demo-caption">最多选 2 项；已选：{{ fruits.join('、') || '无' }}</p>
    </template>
    <template v-else-if="componentId === 'radio-group'">
      <NmRadioGroup v-model:value="delivery" :options="deliveryOptions" label="配送方式" />
      <p class="demo-caption">当前选择：{{ delivery }}</p>
    </template>
    <template v-else-if="componentId === 'tabs'">
      <NmTabs v-model:value="tab" :items="tabs" label="订单状态" swipeable>
        <template #default="{ name }"><p class="demo-caption">“{{ tabs.find(item => item.name === name)?.label }}”内容，左右滑动切换</p></template>
      </NmTabs>
    </template>
    <template v-else-if="componentId === 'swipe-cell'">
      <NmSwipeCell v-model:value="open" label="订单">
        <NmCell title="订单 1024" description="左右滑动，或聚焦后按方向键" />
        <template #left><NmButton type="primary" @click="feedback = '已置顶'">置顶</NmButton></template>
        <template #right><NmButton type="error" @click="feedback = '已删除（演示）'">删除</NmButton></template>
      </NmSwipeCell>
    </template>
    <template v-else-if="componentId === 'image-preview'">
      <NmButton type="primary" @click="previewIndex = 0; previewShow = true">预览图片</NmButton>
      <NmImagePreview v-model:show="previewShow" v-model:index="previewIndex" :images="images" :to="overlayTo" :lock-scroll="!overlayTo" />
    </template>
    <template v-else-if="componentId === 'time-picker'">
      <NmTimePicker v-model:value="time" min="09:00" max="18:30" @confirm="feedback = `已确认：${$event}`" @cancel="time = '09:30'; feedback = '已取消'" />
      <p class="demo-caption">可选范围 09:00–18:30；当前：{{ time }}</p>
    </template>
    <p v-if="feedback" class="demo-feedback" role="status">{{ feedback }}</p>
  </div>
</template>
