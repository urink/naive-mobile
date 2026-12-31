<script setup lang="ts">
import Popup from './Popup.vue'
import Loading from './Loading.vue'
import type { ActionSheetOption, PopupCloseReason } from '../types'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  show: boolean
  actions: ActionSheetOption[]
  title?: string
  description?: string
  cancelText?: string
  closeOnSelect?: boolean
  closeOnClickMask?: boolean
  closeOnEsc?: boolean
  lockScroll?: boolean
  to?: string | HTMLElement
}>(), { cancelText: '取消', closeOnSelect: true, closeOnClickMask: true, closeOnEsc: true, lockScroll: true })
const emit = defineEmits<{
  'update:show': [show: boolean]
  select: [action: ActionSheetOption, index: number]
  cancel: [reason: PopupCloseReason | 'cancel']
}>()

function select(action: ActionSheetOption, index: number) {
  if (!props.show || action.disabled || action.loading) return
  emit('select', action, index)
  if (props.closeOnSelect) emit('update:show', false)
}
function cancel(reason: PopupCloseReason | 'cancel') {
  if (!props.show) return
  emit('cancel', reason)
  emit('update:show', false)
}
</script>

<template>
  <Popup v-bind="$attrs" :show="show" :title="title" :label="title || '操作菜单'" :closable="false"
    :to="to" :lock-scroll="lockScroll" :close-on-click-mask="closeOnClickMask" :close-on-esc="closeOnEsc"
    class="nm-action-sheet" @close="cancel">
    <p v-if="description" class="nm-action-sheet__description">{{ description }}</p>
    <button v-for="(action, index) in actions" :key="index" type="button" class="nm-action-sheet__action"
      :class="{ 'nm-action-sheet__action--danger': action.danger }" :data-action-index="index"
      :disabled="action.disabled || action.loading" :tabindex="action.disabled || action.loading ? -1 : 0" @click="select(action, index)">
      <Loading v-if="action.loading" :label="action.name" :size="18" />
      <template v-else><span>{{ action.name }}</span><span v-if="action.description" class="nm-action-sheet__detail">{{ action.description }}</span></template>
    </button>
    <button v-if="cancelText" type="button" tabindex="0" class="nm-action-sheet__cancel" data-action="cancel" @click="cancel('cancel')">{{ cancelText }}</button>
  </Popup>
</template>
