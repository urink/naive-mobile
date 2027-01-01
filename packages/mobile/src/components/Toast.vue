<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { CircleCheck, CircleX, Info, LoaderCircle, TriangleAlert, X } from '@lucide/vue'
import Icon from './Icon.vue'
import { useMobileTheme } from '../use-mobile-theme'
import { validateToastDuration } from '../toast-context'
import type { ToastPosition, ToastType } from '../types'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  show: boolean
  content: string
  type?: ToastType
  duration?: number
  position?: ToastPosition
  closable?: boolean
  to?: string | HTMLElement
  zIndex?: number
}>(), { type: 'default', duration: 2000, position: 'center', zIndex: 3000 })
const emit = defineEmits<{
  'update:show': [show: boolean]
  close: [reason: 'timeout' | 'manual']
}>()
const themeStyle = useMobileTheme()
const mounted = ref(false)
const icon = computed(() => ({ default: Info, success: CircleCheck, error: CircleX, info: Info, warning: TriangleAlert, loading: LoaderCircle })[props.type])
let timer: ReturnType<typeof setTimeout> | undefined
let closing = false

function clearTimer() {
  if (timer !== undefined) clearTimeout(timer)
  timer = undefined
}
function close(reason: 'timeout' | 'manual') {
  if (!props.show || closing) return
  closing = true
  clearTimer()
  emit('update:show', false)
  emit('close', reason)
}
function restart() {
  clearTimer()
  validateToastDuration(props.duration)
  closing = false
  if (mounted.value && props.show && props.duration > 0) timer = setTimeout(() => close('timeout'), props.duration)
}
watch([() => props.show, () => props.duration], restart, { immediate: true })
onMounted(() => { mounted.value = true; restart() })
onBeforeUnmount(clearTimer)
</script>

<template>
  <Teleport v-if="mounted" :to="to || 'body'">
    <Transition name="nm-toast">
      <div v-if="show" class="nm-toast-container" :class="`nm-toast-container--${position}`" :style="{ zIndex }">
        <div v-bind="$attrs" class="nm-toast" :class="`nm-toast--${type}`" :style="themeStyle"
          :role="type === 'error' ? 'alert' : 'status'" aria-atomic="true">
          <Icon :icon="icon" :size="22" :class="{ 'nm-loading__icon': type === 'loading' }" />
          <span class="nm-toast__content">{{ content }}</span>
          <button v-if="closable" type="button" class="nm-touch-button" aria-label="关闭提示" @click="close('manual')"><Icon :icon="X" :size="18" /></button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
