<script setup lang="ts">
import { computed, onMounted, onUpdated, ref } from 'vue'
import { NSlider } from 'naive-ui'
import { useMobileTheme } from '../use-mobile-theme'

const props = withDefaults(defineProps<{
  value: number | [number, number]
  label: string
  min?: number
  max?: number
  step?: number
  range?: boolean
  disabled?: boolean
  showValue?: boolean
}>(), { min: 0, max: 100, step: 1 })
defineEmits<{ 'update:value': [value: number | [number, number]] }>()
const themeStyle = useMobileTheme()
const text = computed(() => {
  if (Array.isArray(props.value) !== props.range) throw new Error('[NmSlider] value must be a pair when range is set, otherwise a number')
  return Array.isArray(props.value) ? props.value.join(' – ') : String(props.value)
})
const root = ref<HTMLElement>()
// NSlider offers no way to name its handles, so label them after rendering.
function nameHandles() {
  const names = props.range ? [`${props.label}最小值`, `${props.label}最大值`] : [props.label]
  root.value?.querySelectorAll('[role="slider"]').forEach((handle, index) => handle.setAttribute('aria-label', names[index] ?? props.label))
}
onMounted(nameHandles)
onUpdated(nameHandles)
</script>

<template>
  <div ref="root" class="nm-slider" :style="themeStyle" role="group" :aria-label="label">
    <NSlider :value="value" :min="min" :max="max" :step="step" :range="range" :disabled="disabled"
      @update:value="$emit('update:value', $event as number | [number, number])" />
    <!-- v-show still evaluates text, so the value check runs even when hidden. -->
    <output v-show="showValue" class="nm-slider__value">{{ text }}</output>
  </div>
</template>
