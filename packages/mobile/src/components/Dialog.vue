<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import Popup from './Popup.vue'
import Button from './Button.vue'
import type { PopupCloseReason } from '../types'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  show: boolean
  title?: string
  content?: string
  confirmText?: string
  cancelText?: string
  showCancel?: boolean
  loading?: boolean
  closeOnClickMask?: boolean
  closeOnEsc?: boolean
  lockScroll?: boolean
  beforeConfirm?: () => boolean | void | Promise<boolean | void>
  to?: string | HTMLElement
}>(), { confirmText: '确认', cancelText: '取消', showCancel: true, closeOnClickMask: false, closeOnEsc: true, lockScroll: true })
const emit = defineEmits<{
  'update:show': [show: boolean]
  confirm: []
  cancel: [reason: PopupCloseReason | 'cancel']
  error: [error: unknown]
}>()
const confirming = ref(false)
const errorMessage = ref('')
const busy = computed(() => confirming.value || props.loading)
let attempt = 0
watch(() => props.show, () => {
  attempt++
  confirming.value = false
  errorMessage.value = ''
})
onBeforeUnmount(() => { attempt++ })

async function confirm() {
  if (!props.show || busy.value) return
  const currentAttempt = ++attempt
  confirming.value = true
  errorMessage.value = ''
  try {
    const accepted = await props.beforeConfirm?.()
    if (currentAttempt !== attempt || !props.show || accepted === false) return
    emit('confirm')
    emit('update:show', false)
  } catch (error) {
    if (currentAttempt !== attempt || !props.show) return
    errorMessage.value = error instanceof Error && error.message ? error.message : '操作失败，请重试'
    emit('error', error)
  } finally {
    if (currentAttempt === attempt) confirming.value = false
  }
}
function cancel(reason: PopupCloseReason | 'cancel') {
  if (!props.show || busy.value) return
  emit('cancel', reason)
  emit('update:show', false)
}
</script>

<template>
  <Popup v-bind="$attrs" :show="show" :title="title" :label="title || '对话框'" placement="center" :closable="false"
    :to="to" :lock-scroll="lockScroll" :close-on-click-mask="closeOnClickMask && !busy" :close-on-esc="closeOnEsc && !busy"
    class="nm-dialog" :aria-busy="busy ? 'true' : undefined" @close="cancel">
    <div class="nm-dialog__content"><slot>{{ content }}</slot></div>
    <p v-if="errorMessage" class="nm-dialog__error" role="alert">{{ errorMessage }}</p>
    <template #footer>
      <div class="nm-dialog__actions">
        <Button v-if="showCancel" :disabled="busy" :tabindex="busy ? -1 : 0" block data-action="cancel" @click="cancel('cancel')">{{ cancelText }}</Button>
        <Button type="primary" :loading="busy" :tabindex="busy ? -1 : 0" block data-action="confirm" @click="confirm">{{ confirmText }}</Button>
      </div>
    </template>
  </Popup>
</template>
