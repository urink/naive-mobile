<script setup lang="ts">
import { ref } from 'vue'
import {
  NmButton, NmCell, NmCheckbox, NmDropdownMenu, NmFloatingButton, NmIndexBar, NmNoticeBar,
  NmNumberKeyboard, NmPasswordInput, NmSticky, NmSubmitBar
} from 'naive-mobile'
import type { MobileValue } from 'naive-mobile'

defineProps<{ componentId: string; overlayTo?: HTMLElement }>()
const feedback = ref('')
const contacts: Record<string, string[]> = {
  A: ['安琪', '奥利', '阿明'], B: ['白露', '贝贝', '博文'], C: ['晨曦', '楚楚', '成宇'], D: ['丹丹', '大伟', '冬梅']
}
const noticeShow = ref(true)
const menu = ref<Record<string, MobileValue>>({ sort: 'default', area: 'all' })
const menuItems = [
  { name: 'sort', label: '排序', options: [{ label: '默认排序', value: 'default' }, { label: '最新发布', value: 'new' }] },
  { name: 'area', label: '地区', options: [{ label: '全部地区', value: 'all' }, { label: '上海', value: 'sh' }, { label: '北京', value: 'bj' }] }
]
const amount = ref('')
const amountShow = ref(false)
const password = ref('')
const passwordShow = ref(false)
const all = ref(true)
</script>

<template>
  <div class="advanced-demo">
    <template v-if="componentId === 'sticky'">
      <div style="height: 220px; overflow-y: auto">
        <p class="demo-caption">向下滚动</p>
        <NmSticky @change="feedback = $event ? '已吸顶' : '已离开顶部'"><NmButton type="primary" block>吸顶按钮</NmButton></NmSticky>
        <NmCell v-for="item in 10" :key="item" :title="`内容 ${item}`" />
      </div>
    </template>
    <template v-else-if="componentId === 'index-bar'">
      <NmIndexBar :indexes="Object.keys(contacts)" height="300px">
        <template #default="{ index }"><NmCell v-for="name in contacts[index]" :key="name" :title="name" /></template>
      </NmIndexBar>
    </template>
    <template v-else-if="componentId === 'notice-bar'">
      <NmNoticeBar v-model:show="noticeShow" text="系统将于今晚 23:00 至次日凌晨 1:00 进行维护，期间订单提交与支付功能暂不可用，请提前安排。" closable scrollable />
      <NmNoticeBar text="不滚动时，长文本会自动换行显示，保证内容完整可读。" />
      <NmButton v-if="!noticeShow" secondary @click="noticeShow = true">重新显示</NmButton>
    </template>
    <template v-else-if="componentId === 'dropdown-menu'">
      <div style="min-height: 220px">
        <NmDropdownMenu v-model:value="menu" :items="menuItems" />
        <p class="demo-caption">当前：{{ menu.sort }} / {{ menu.area }}</p>
      </div>
    </template>
    <template v-else-if="componentId === 'floating-button'">
      <!-- transform keeps the fixed button inside the demo area. -->
      <div style="position: relative; height: 240px; overflow: hidden; transform: translateZ(0)">
        <p class="demo-caption">点击或拖动右下角按钮</p>
        <NmFloatingButton label="新建" :bottom="16" draggable @click="feedback = '新建操作已点击'" />
      </div>
    </template>
    <template v-else-if="componentId === 'number-keyboard'">
      <NmCell title="转账金额" :value="amount || '点击输入'" clickable @click="amountShow = true" />
      <NmNumberKeyboard v-model:show="amountShow" v-model:value="amount" extra-key="." :maxlength="10" title="输入金额" :to="overlayTo" />
    </template>
    <template v-else-if="componentId === 'password-input'">
      <NmPasswordInput v-model:value="password" label="支付密码" hint="点击输入 6 位数字" @focus="passwordShow = true" @complete="feedback = '输入完成'; passwordShow = false" />
      <NmNumberKeyboard v-model:show="passwordShow" v-model:value="password" :maxlength="6" :to="overlayTo" />
      <NmButton secondary @click="password = ''; feedback = ''">清空</NmButton>
    </template>
    <template v-else-if="componentId === 'submit-bar'">
      <NmSubmitBar :price="all ? 199 : 0" button-text="结算" :disabled="!all" tip="满 199 元包邮" :safe-area="false" @submit="feedback = '订单已提交（演示）'">
        <NmCheckbox v-model:value="all" label="全选" />
      </NmSubmitBar>
    </template>
    <p v-if="feedback" class="demo-feedback" role="status">{{ feedback }}</p>
  </div>
</template>
