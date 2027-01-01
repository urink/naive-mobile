<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import {
  NmActionSheet, NmButton, NmCheckbox, NmDialog, NmField, NmPopup, NmToast, useNmDialog, useToast
} from 'naive-mobile'
import type { PopupPlacement, ToastHandle } from 'naive-mobile'

defineProps<{ componentId: string; overlayTo?: HTMLElement }>()
const toast = useToast()
const dialog = useNmDialog()
async function confirmRemove() {
  const confirmed = await dialog.confirm({ title: '删除订单？', content: '删除后无法恢复' })
  feedback.value = confirmed ? '已删除（演示）' : '已取消删除'
}
const popupShow = ref(false)
const placement = ref<PopupPlacement>('bottom')
const name = ref('')
const sheetShow = ref(false)
const dialogShow = ref(false)
const fail = ref(false)
const toastShow = ref(false)
const feedback = ref('')
const loadingToast = ref<ToastHandle>()
const actions = [
  { name: '收藏', description: '保存到你的收藏夹' },
  { name: '分享' },
  { name: '删除', danger: true },
  { name: '暂不可用', disabled: true },
  { name: '正在同步', loading: true }
]
let cancelPending: (() => void) | undefined

function openPopup(next: PopupPlacement) {
  placement.value = next
  popupShow.value = true
}
function beforeConfirm() {
  const shouldFail = fail.value
  return new Promise<boolean>((resolve, reject) => {
    const timer = setTimeout(() => {
      cancelPending = undefined
      if (shouldFail) reject(new Error('保存失败，请重试或取消“模拟保存失败”'))
      else resolve(true)
    }, 800)
    cancelPending = () => { clearTimeout(timer); resolve(false) }
  })
}
function startLoading() {
  loadingToast.value?.destroy()
  loadingToast.value = toast.loading('正在同步…', { closable: true })
}
function finishLoading() {
  loadingToast.value?.destroy()
  loadingToast.value = undefined
  toast.success('同步完成')
}
onBeforeUnmount(() => { cancelPending?.(); loadingToast.value?.destroy() })
</script>

<template>
  <div class="feedback-demo">
    <template v-if="componentId === 'popup'">
      <p class="demo-caption">五种弹出位置</p>
      <div class="demo-wrap">
        <NmButton v-for="item in [{ value: 'bottom', label: '底部' }, { value: 'top', label: '顶部' }, { value: 'left', label: '左侧' }, { value: 'right', label: '右侧' }, { value: 'center', label: '居中' }] as const"
          :key="item.value" :type="item.value === 'bottom' ? 'primary' : 'default'" @click="openPopup(item.value)">{{ item.label }}弹出</NmButton>
      </div>
      <NmPopup v-model:show="popupShow" title="编辑个人信息" :placement="placement" :to="overlayTo" :lock-scroll="!overlayTo"
        @close="feedback = `关闭方式：${$event}`">
        <NmField v-model:value="name" label="昵称" placeholder="输入你的昵称" />
        <template #footer><NmButton type="primary" block @click="popupShow = false; feedback = '设置已保存'">保存并关闭</NmButton></template>
      </NmPopup>
    </template>
    <template v-else-if="componentId === 'action-sheet'">
      <p class="demo-caption">普通、危险、禁用与加载选项</p>
      <NmButton type="primary" @click="sheetShow = true">打开操作菜单</NmButton>
      <NmActionSheet v-model:show="sheetShow" title="选择操作" description="选择你想执行的操作" :actions="actions"
        :to="overlayTo" :lock-scroll="!overlayTo" @select="feedback = `已选择：${$event.name}`" @cancel="feedback = `已取消：${$event}`" />
    </template>
    <template v-else-if="componentId === 'dialog'">
      <p class="demo-caption">异步确认需要约 800ms；等待时禁止重复操作</p>
      <div class="demo-column"><NmCheckbox v-model:value="fail" label="模拟保存失败" /><NmButton type="primary" @click="dialogShow = true">打开确认对话框</NmButton></div>
      <NmDialog v-model:show="dialogShow" title="保存设置" content="确认保存当前修改？" :before-confirm="beforeConfirm"
        :to="overlayTo" :lock-scroll="!overlayTo" @confirm="feedback = '设置保存成功'" @cancel="feedback = '已取消保存'" />
    </template>
    <template v-else-if="componentId === 'dialog-provider'">
      <p class="demo-caption">通过 useNmDialog 调用，结果由 Promise 返回</p>
      <div class="demo-wrap">
        <NmButton type="primary" @click="confirmRemove">确认框</NmButton>
        <NmButton @click="dialog.alert({ title: '提示', content: '订单已提交' })">提示框</NmButton>
      </div>
    </template>
    <template v-else-if="componentId === 'toast'">
      <p class="demo-caption">受控组件：3 秒后关闭，也可手动关闭</p>
      <NmButton type="primary" @click="toastShow = true">显示 Toast</NmButton>
      <NmToast v-model:show="toastShow" content="设置已保存" type="success" :duration="3000" closable :to="overlayTo"
        @close="feedback = `提示关闭：${$event}`" />
    </template>
    <template v-else-if="componentId === 'toast-provider'">
      <p class="demo-caption">通过 useToast 调用，多条提示独立管理</p>
      <div class="demo-wrap">
        <NmButton @click="toast.create('这是一条普通提示')">普通提示</NmButton>
        <NmButton type="primary" @click="toast.success('保存成功')">成功提示</NmButton>
        <NmButton type="error" secondary @click="toast.error('操作失败，请重试')">错误提示</NmButton>
        <NmButton @click="toast.info('有新版本可用')">信息提示</NmButton>
        <NmButton @click="toast.warning('余额不足')">警告提示</NmButton>
        <NmButton @click="startLoading">开始加载</NmButton>
        <NmButton @click="finishLoading">结束加载</NmButton>
        <NmButton @click="toast.success('第一条提示', { duration: 3500 }); toast.create('第二条提示')">多条提示</NmButton>
        <NmButton @click="toast.destroyAll()">清空提示</NmButton>
      </div>
    </template>
    <p v-if="feedback" class="demo-feedback" role="status">{{ feedback }}</p>
  </div>
</template>
