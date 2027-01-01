<script setup lang="ts">
import { computed, ref, shallowReactive, shallowRef, toRaw, watch } from 'vue'
import { Check, ChevronRight } from '@lucide/vue'
import Icon from './Icon.vue'
import Loading from './Loading.vue'
import Button from './Button.vue'
import { useMobileTheme } from '../use-mobile-theme'
import type { CascaderOption, MobileValue } from '../types'

const props = withDefaults(defineProps<{
  options: CascaderOption[]
  value: MobileValue[]
  placeholder?: string
  load?: (option: CascaderOption, path: CascaderOption[]) => Promise<CascaderOption[]>
}>(), { placeholder: '请选择' })
const emit = defineEmits<{
  'update:value': [value: MobileValue[]]
  change: [path: MobileValue[]]
  finish: [value: MobileValue[], options: CascaderOption[]]
  loadError: [error: unknown, option: CascaderOption]
}>()
const themeStyle = useMobileTheme()

// Loaded children are cached here so the options prop is never mutated.
const loaded = shallowReactive(new Map<CascaderOption, CascaderOption[]>())
const childrenOf = (option: CascaderOption) => option.children ?? loaded.get(toRaw(option))
function isLeaf(option: CascaderOption) {
  const children = childrenOf(option)
  return children ? !children.length : !props.load || !!option.leaf
}

// Resolves as far as the known data reaches; deeper levels may still need loading.
function resolve(path: MobileValue[]) {
  let level: CascaderOption[] | undefined = props.options
  const result: CascaderOption[] = []
  for (const value of path) {
    if (!level) break
    const option: CascaderOption | undefined = level.find(item => item.value === value)
    if (!option || (result.length && isLeaf(result[result.length - 1]!))) {
      throw new Error(`[NmCascader] Unknown value in path: ${value}`)
    }
    result.push(option)
    level = childrenOf(option)
  }
  return result
}

// The browsing path can differ from value until a leaf is chosen.
const path = ref<MobileValue[]>([])
const depth = ref(0)
const failed = shallowRef<CascaderOption>()
let generation = 0

// Resolves to true only if the children are available and the user has not moved on meanwhile.
async function ensureChildren(option: CascaderOption) {
  const token = generation
  failed.value = undefined
  if (childrenOf(option)) return true
  const source = props.options
  try {
    const children = await props.load!(option, [...chosen.value.slice(0, depth.value - 1), option])
    if (source === props.options) loaded.set(toRaw(option), children)
    return token === generation
  } catch (error) {
    emit('loadError', error, option)
    if (token === generation) failed.value = option
    return false
  }
}
function commit(next: MobileValue[]) {
  emit('update:value', next)
  emit('finish', next, resolve(next))
}
// Shows the level under the current option; an empty load result turns that option into the selection.
async function openLevel(option: CascaderOption) {
  if (!await ensureChildren(option) || !isLeaf(option)) return
  depth.value--
  commit(path.value.slice(0, depth.value + 1))
}

const chosen = computed(() => resolve(path.value))

// Points the view at value, loading any levels along a preselected path.
// Not async, so an invalid value still throws synchronously.
function settle() {
  const known = resolve(path.value)
  const last = known[known.length - 1]
  depth.value = last && isLeaf(last) ? known.length - 1 : known.length
  if (!last || isLeaf(last) || childrenOf(last)) return
  void ensureChildren(last).then(ready => { if (ready && path.value.length > known.length) settle() })
}
function reset() {
  generation++
  path.value = [...props.value]
  settle()
}
reset()
watch(() => JSON.stringify(props.value), reset)
watch(() => props.options, () => { loaded.clear(); reset() })

const tabs = computed(() => {
  const labels = chosen.value.map(option => option.label)
  const last = chosen.value[chosen.value.length - 1]
  if (!last || !isLeaf(last)) labels.push(props.placeholder)
  return labels
})
const parent = computed(() => depth.value === 0 ? undefined : chosen.value[depth.value - 1])
const current = computed(() => parent.value ? childrenOf(parent.value) : props.options)

function select(option: CascaderOption) {
  if (option.disabled) return
  generation++
  const next = [...path.value.slice(0, depth.value), option.value]
  path.value = next
  emit('change', next)
  if (isLeaf(option)) return commit(next)
  depth.value++
  void openLevel(option)
}
function showLevel(index: number) {
  generation++
  depth.value = index
  failed.value = undefined
  if (parent.value && !childrenOf(parent.value)) void openLevel(parent.value)
}
</script>

<template>
  <div class="nm-cascader" :style="themeStyle">
    <div class="nm-cascader__tabs">
      <button v-for="(label, index) in tabs" :key="index" type="button" class="nm-cascader__tab"
        :aria-current="depth === index ? 'step' : undefined" @click="showLevel(index)">{{ label }}</button>
    </div>
    <div class="nm-cascader__list" role="listbox" :aria-label="tabs[depth]" :aria-busy="!current && !failed ? 'true' : undefined">
      <template v-if="current">
        <button v-for="option in current" :key="`${typeof option.value}:${option.value}`" type="button" role="option"
          class="nm-cascader__option" :aria-selected="path[depth] === option.value" :disabled="option.disabled" @click="select(option)">
          <span>{{ option.label }}</span>
          <Icon v-if="!isLeaf(option)" :icon="ChevronRight" :size="16" />
          <Icon v-else-if="path[depth] === option.value" :icon="Check" :size="16" />
        </button>
        <p v-if="!current.length" class="nm-cascader__empty">暂无选项</p>
      </template>
      <div v-else-if="failed" class="nm-cascader__empty" role="alert">
        <p>加载失败</p>
        <Button secondary class="nm-cascader__retry" @click="openLevel(failed)">重试</Button>
      </div>
      <div v-else class="nm-cascader__empty"><Loading label="加载中" /></div>
    </div>
  </div>
</template>
