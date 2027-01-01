<script setup lang="ts">
import { ref } from 'vue'
import { Bell, Check, Heart, Home, Mail, Plus, Search, Settings, User } from '@lucide/vue'
import {
  NmBadge, NmButton, NmCell, NmCellGroup, NmCheckbox, NmDivider,
  NmConfigProvider, NmDialogProvider, NmEmpty, NmField, NmIcon, NmLoading, NmNavBar, NmRadio, NmSearch,
  NmStepper, NmSwitch, NmTabBar, NmTag, NmToastProvider
} from 'naive-mobile'
import FeedbackDemo from './FeedbackDemo.vue'
import AdvancedDemo from './AdvancedDemo.vue'
import DataDemo from './DataDemo.vue'
import PhaseFiveDemo from './PhaseFiveDemo.vue'
import PhaseSixDemo from './PhaseSixDemo.vue'
import PhaseSevenDemo from './PhaseSevenDemo.vue'

defineProps<{ componentId: string; overlayTo?: HTMLElement }>()
const text = ref('')
const remark = ref('')
const enabled = ref(true)
const agreed = ref(false)
const radio = ref('standard')
const count = ref(1)
const tab = ref<string | number>('home')
const feedback = ref('')
const saving = ref(false)
const items = [
  { name: 'home', label: '首页', icon: Home },
  { name: 'search', label: '发现', icon: Search },
  { name: 'notifications', label: '通知', icon: Bell, badge: 3 },
  { name: 'profile', label: '我的', icon: User }
]

function save() {
  saving.value = true
  feedback.value = '正在保存…'
}
</script>

<template>
  <div class="component-demo">
    <template v-if="['pull-refresh', 'infinite-list', 'upload'].includes(componentId)">
      <DataDemo :component-id="componentId" />
    </template>
    <template v-else-if="['checkbox-group', 'radio-group', 'tabs', 'swipe-cell', 'image-preview', 'time-picker'].includes(componentId)">
      <PhaseFiveDemo :component-id="componentId" :overlay-to="overlayTo" />
    </template>
    <template v-else-if="['sticky', 'index-bar', 'notice-bar', 'dropdown-menu', 'floating-button', 'number-keyboard', 'password-input', 'submit-bar'].includes(componentId)">
      <PhaseSixDemo :component-id="componentId" :overlay-to="overlayTo" />
    </template>
    <template v-else-if="['form', 'slider', 'rate', 'cascader', 'progress', 'steps', 'collapse', 'skeleton'].includes(componentId)">
      <PhaseSevenDemo :component-id="componentId" />
    </template>
    <template v-else-if="['picker', 'date-picker', 'calendar', 'swipe'].includes(componentId)">
      <AdvancedDemo :component-id="componentId" :overlay-to="overlayTo" />
    </template>
    <template v-else-if="['popup', 'action-sheet', 'dialog', 'dialog-provider', 'toast', 'toast-provider'].includes(componentId)">
      <NmToastProvider :to="overlayTo">
        <NmDialogProvider :to="overlayTo" :lock-scroll="!overlayTo">
          <FeedbackDemo :component-id="componentId" :overlay-to="overlayTo" />
        </NmDialogProvider>
      </NmToastProvider>
    </template>
    <template v-else-if="componentId === 'config-provider'">
      <NmConfigProvider>
        <NmCell title="共享主题" description="试着切换右上角的明暗模式" value="自动继承" />
        <NmButton type="primary" block @click="feedback = '主题作用域内的操作已点击'">主要操作</NmButton>
      </NmConfigProvider>
    </template>
    <template v-else-if="componentId === 'button'">
      <p class="demo-caption">语义按钮</p>
      <div class="demo-wrap">
        <NmButton type="primary" @click="feedback = '主要操作已点击'">主要按钮</NmButton>
        <NmButton @click="feedback = '默认操作已点击'">默认按钮</NmButton>
        <NmButton type="primary" secondary @click="feedback = '次要操作已点击'">次要按钮</NmButton>
        <NmButton type="error" secondary @click="feedback = '危险操作已点击'">危险操作</NmButton>
      </div>
      <p class="demo-caption">图标与状态</p>
      <div class="demo-wrap">
        <NmButton type="primary" @click="feedback = '新建操作已点击'"><template #icon><NmIcon :icon="Plus" /></template>新建</NmButton>
        <NmButton disabled>禁用状态</NmButton>
        <NmButton loading>加载中</NmButton>
      </div>
      <p class="demo-caption">块级按钮</p>
      <NmButton type="primary" block :loading="saving" @click="save">保存设置</NmButton>
      <NmButton v-if="saving" block secondary @click="saving = false; feedback = '保存完成'">模拟保存完成</NmButton>
    </template>
    <template v-else-if="componentId === 'icon'">
      <div class="demo-icons"><NmIcon v-for="(icon, index) in [Home, Heart, Bell, Search, Settings, Check]" :key="index" :icon="icon" :size="28" /></div>
      <p class="demo-caption">尺寸 16 / 24 / 32</p><div class="demo-wrap"><NmIcon v-for="size in [16, 24, 32]" :key="size" :icon="Heart" :size="size" /></div>
    </template>
    <template v-else-if="componentId === 'cell' || componentId === 'cell-group'">
      <NmCellGroup title="个人信息" description="同类信息，清晰分组">
        <NmCell title="账户设置" description="管理你的账户与安全信息" value="查看" clickable arrow @click="feedback = '账户设置已点击'"><template #icon><NmIcon :icon="User" /></template></NmCell>
        <NmCell title="消息通知" value="已开启" clickable arrow @click="feedback = '消息通知已点击'" />
        <NmCell title="当前版本" value="0.1.0" />
        <NmCell title="不可用入口" clickable disabled arrow />
      </NmCellGroup>
    </template>
    <template v-else-if="componentId === 'nav-bar'">
      <NmNavBar title="账户设置" show-back :safe-area="false" @back="feedback = '返回操作已触发'">
        <template #right><button class="demo-text-button" @click="feedback = '设置已完成'">完成</button></template>
      </NmNavBar>
      <p class="demo-caption">只有标题</p><NmNavBar title="消息中心" :safe-area="false" />
    </template>
    <template v-else-if="componentId === 'tab-bar'">
      <p class="demo-caption">当前页面：{{ items.find(item => item.name === tab)?.label }}</p>
      <NmTabBar v-model:value="tab" :items="items" :safe-area="false" />
    </template>
    <template v-else-if="componentId === 'badge'">
      <div class="demo-icons"><NmBadge :value="5"><NmIcon :icon="Bell" :size="28" /></NmBadge><NmBadge :value="120"><NmIcon :icon="Mail" :size="28" /></NmBadge><NmBadge dot><NmIcon :icon="User" :size="28" /></NmBadge></div>
      <p class="demo-caption">数字、最大值与圆点模式</p>
    </template>
    <template v-else-if="componentId === 'tag'">
      <div class="demo-wrap"><NmTag>默认</NmTag><NmTag type="primary">主要</NmTag><NmTag type="success">已完成</NmTag><NmTag type="warning">待处理</NmTag><NmTag type="error">失败</NmTag><NmTag type="info" round>信息</NmTag></div>
    </template>
    <template v-else-if="componentId === 'divider'">
      <p>以恰好的边界，让信息更清晰。</p><NmDivider>更多内容</NmDivider><p>默认居中，也支持靠左。</p><NmDivider title-placement="left" dashed>分组标题</NmDivider>
    </template>
    <template v-else-if="componentId === 'empty'">
      <NmEmpty description="还没有收藏"><template #extra><NmButton type="primary" secondary @click="feedback = '开始发现新内容'">去发现</NmButton></template></NmEmpty>
    </template>
    <template v-else-if="componentId === 'loading'">
      <div class="demo-wrap"><NmLoading /><NmLoading label="正在同步" :size="28" /></div>
    </template>
    <template v-else-if="componentId === 'search'">
      <NmSearch v-model:value="text" label="搜索组件" placeholder="搜索组件，按 Enter 确认" @search="feedback = `搜索：${$event || '全部'}`" @clear="feedback = '已清空'" />
      <p class="demo-caption">输入内容：{{ text || '尚未输入' }}</p>
    </template>
    <template v-else-if="componentId === 'field'">
      <NmField v-model:value="text" label="昵称" placeholder="输入你的昵称" required hint="2–20 个字符" />
      <NmField value="" label="手机号" placeholder="输入手机号" type="tel" error="请输入有效手机号" />
      <NmField value="Naive 用户" label="用户名" readonly />
      <NmField v-model:value="remark" label="备注" type="textarea" placeholder="写点什么…" />
    </template>
    <template v-else-if="componentId === 'switch'">
      <NmCell title="接收通知"><template #right><NmSwitch v-model:value="enabled" label="接收通知" /></template></NmCell>
      <NmCell title="禁用状态"><template #right><NmSwitch :value="false" label="禁用通知" disabled /></template></NmCell>
      <NmCell title="加载状态"><template #right><NmSwitch :value="true" label="正在同步" loading /></template></NmCell>
      <p class="demo-caption">通知{{ enabled ? '已开启' : '已关闭' }}</p>
    </template>
    <template v-else-if="componentId === 'checkbox'">
      <div class="demo-column"><NmCheckbox v-model:value="agreed" label="我已阅读并同意服务条款" /><NmCheckbox :value="true" label="已选中，禁用" disabled /><NmCheckbox :value="false" label="部分选中" indeterminate /></div>
      <p class="demo-caption">{{ agreed ? '已同意条款' : '请阅读并同意条款' }}</p>
    </template>
    <template v-else-if="componentId === 'radio'">
      <div class="demo-column"><NmRadio :value="radio === 'standard'" label="标准配送" @update:value="radio = 'standard'" /><NmRadio :value="radio === 'express'" label="快速配送" @update:value="radio = 'express'" /><NmRadio :value="false" label="不可用选项" disabled /></div>
      <p class="demo-caption">当前选择：{{ radio === 'standard' ? '标准配送' : '快速配送' }}</p>
    </template>
    <template v-else-if="componentId === 'stepper'">
      <NmCell title="数量"><template #right><NmStepper v-model:value="count" :min="0" :max="10" @invalid="feedback = '请输入有效数字'" /></template></NmCell>
      <p class="demo-caption">范围 0–10；可以直接输入数值</p>
      <NmCell title="禁用"><template #right><NmStepper :value="1" disabled /></template></NmCell>
    </template>
    <p v-if="feedback" class="demo-feedback" role="status"><NmIcon :icon="Check" :size="16" />{{ feedback }}</p>
  </div>
</template>
