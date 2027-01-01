<script setup lang="ts">
import { computed } from 'vue'
import Button from './Button.vue'
import { useMobileTheme } from '../use-mobile-theme'

const props = withDefaults(defineProps<{
  price?: number
  label?: string
  currency?: string
  decimals?: number
  buttonText?: string
  tip?: string
  disabled?: boolean
  loading?: boolean
  safeArea?: boolean
}>(), { label: '合计：', currency: '¥', decimals: 2, buttonText: '提交订单', safeArea: true })
defineEmits<{ submit: [] }>()
const themeStyle = useMobileTheme()
const total = computed(() => {
  if (props.price === undefined) return undefined
  if (!Number.isFinite(props.price)) throw new Error('[NmSubmitBar] price must be a finite number')
  return props.price.toFixed(props.decimals)
})
</script>

<template>
  <div class="nm-submit-bar" :class="{ 'nm-submit-bar--safe': safeArea }" :style="themeStyle">
    <p v-if="tip || $slots.tip" class="nm-submit-bar__tip"><slot name="tip">{{ tip }}</slot></p>
    <div class="nm-submit-bar__body">
      <slot />
      <div v-if="total !== undefined" class="nm-submit-bar__total">
        <span>{{ label }}</span><strong class="nm-submit-bar__price">{{ currency }}{{ total }}</strong>
      </div>
      <Button type="primary" :disabled="disabled" :loading="loading" @click="$emit('submit')">{{ buttonText }}</Button>
    </div>
  </div>
</template>
