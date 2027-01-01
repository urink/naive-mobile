<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Check, ChevronRight } from '@lucide/vue'
import Icon from './Icon.vue'
import { useMobileTheme } from '../use-mobile-theme'
import type { CascaderOption, MobileValue } from '../types'

const props = withDefaults(defineProps<{
  options: CascaderOption[]
  value: MobileValue[]
  placeholder?: string
}>(), { placeholder: '请选择' })
const emit = defineEmits<{
  'update:value': [value: MobileValue[]]
  change: [path: MobileValue[]]
  finish: [value: MobileValue[], options: CascaderOption[]]
}>()
const themeStyle = useMobileTheme()

function resolve(path: MobileValue[]) {
  let level = props.options
  return path.map(value => {
    const option = level.find(item => item.value === value)
    if (!option) throw new Error(`[NmCascader] Unknown value in path: ${value}`)
    level = option.children ?? []
    return option
  })
}
const selected = computed(() => resolve(props.value))

// The browsing path can differ from value until a leaf is chosen.
const path = ref<MobileValue[]>([])
const depth = ref(0)
function reset() {
  path.value = [...props.value]
  const last = selected.value[selected.value.length - 1]
  depth.value = last && !last.children?.length ? props.value.length - 1 : props.value.length
}
reset()
watch(() => JSON.stringify(props.value), reset)

const chosen = computed(() => resolve(path.value))
const tabs = computed(() => {
  const labels = chosen.value.map(option => option.label)
  const last = chosen.value[chosen.value.length - 1]
  if (!last || last.children?.length) labels.push(props.placeholder)
  return labels
})
const current = computed(() => depth.value === 0 ? props.options : chosen.value[depth.value - 1]?.children ?? [])

function select(option: CascaderOption) {
  if (option.disabled) return
  const next = [...path.value.slice(0, depth.value), option.value]
  path.value = next
  emit('change', next)
  if (option.children?.length) {
    depth.value++
    return
  }
  emit('update:value', next)
  emit('finish', next, resolve(next))
}
</script>

<template>
  <div class="nm-cascader" :style="themeStyle">
    <div class="nm-cascader__tabs">
      <button v-for="(label, index) in tabs" :key="index" type="button" class="nm-cascader__tab"
        :aria-current="depth === index ? 'step' : undefined" @click="depth = index">{{ label }}</button>
    </div>
    <div class="nm-cascader__list" role="listbox" :aria-label="tabs[depth]">
      <button v-for="option in current" :key="`${typeof option.value}:${option.value}`" type="button" role="option"
        class="nm-cascader__option" :aria-selected="path[depth] === option.value" :disabled="option.disabled" @click="select(option)">
        <span>{{ option.label }}</span>
        <Icon v-if="option.children?.length" :icon="ChevronRight" :size="16" />
        <Icon v-else-if="path[depth] === option.value" :icon="Check" :size="16" />
      </button>
      <p v-if="!current.length" class="nm-cascader__empty">暂无选项</p>
    </div>
  </div>
</template>
