<script setup lang="ts">
import { NModal } from 'naive-ui'
import { ref, watch } from 'vue'
import { X } from '@lucide/vue'
import Icon from './Icon.vue'
import { useMobileTheme } from '../use-mobile-theme'
import type { PopupCloseReason, PopupPlacement } from '../types'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  show: boolean
  title?: string
  label?: string
  placement?: PopupPlacement
  closable?: boolean
  closeOnClickMask?: boolean
  closeOnEsc?: boolean
  lockScroll?: boolean
  safeArea?: boolean
  to?: string | HTMLElement
  zIndex?: number
}>(), {
  placement: 'bottom', closable: true, closeOnClickMask: true,
  closeOnEsc: true, lockScroll: true, safeArea: true
})
const emit = defineEmits<{
  'update:show': [show: boolean]
  close: [reason: PopupCloseReason]
  afterEnter: []
  afterLeave: []
}>()
const themeStyle = useMobileTheme()
const surface = ref<HTMLElement>()
watch([() => props.show, surface], ([show, element]) => {
  if (show && element) element.focus({ preventScroll: true })
}, { flush: 'post' })
let dismissReason: PopupCloseReason = 'mask'

function close(reason: PopupCloseReason) {
  if (!props.show) return
  emit('update:show', false)
  emit('close', reason)
}
function updateShow(show: boolean) {
  if (!show) close(dismissReason)
}
function onMaskClick() { dismissReason = 'mask' }
function onEsc() { dismissReason = 'esc' }
</script>

<template>
  <NModal :show="show" :to="to" :z-index="zIndex" :mask-closable="closeOnClickMask"
    :close-on-esc="closeOnEsc" :block-scroll="lockScroll" :auto-focus="false" transform-origin="center"
    @mask-click="onMaskClick" @esc="onEsc" @update:show="updateShow"
    @after-enter="$emit('afterEnter')" @after-leave="$emit('afterLeave')">
    <!-- NModal's focus trap requires a div root and explicit tabindex on buttons. -->
    <div ref="surface" v-bind="$attrs" class="nm-popup" :class="[`nm-popup--${placement}`, { 'nm-popup--safe': safeArea }]"
      :style="themeStyle" role="dialog" aria-modal="true" :aria-label="label || title || '弹出层'" tabindex="-1">
      <header v-if="title || $slots.title || closable" class="nm-popup__header">
        <div class="nm-popup__title"><slot name="title">{{ title }}</slot></div>
        <button v-if="closable" type="button" tabindex="0" class="nm-touch-button" aria-label="关闭" @click="close('close')"><Icon :icon="X" /></button>
      </header>
      <div class="nm-popup__content"><slot /></div>
      <footer v-if="$slots.footer" class="nm-popup__footer"><slot name="footer" /></footer>
    </div>
  </NModal>
</template>
