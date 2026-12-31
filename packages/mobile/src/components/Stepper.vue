<script setup lang="ts">
import { computed } from 'vue'
import { Minus, Plus } from '@lucide/vue'
import Icon from './Icon.vue'

const props = withDefaults(defineProps<{
  value: number
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  readonly?: boolean
  label?: string
}>(), { min: 0, max: Infinity, step: 1, label: '数量' })
const emit = defineEmits<{ 'update:value': [value: number]; invalid: [input: string] }>()
const limits = computed(() => {
  if (!Number.isFinite(props.value)) throw new Error('[NmStepper] value must be finite')
  if (!Number.isFinite(props.step) || props.step <= 0) throw new Error('[NmStepper] step must be positive and finite')
  if (Number.isNaN(props.min) || Number.isNaN(props.max) || props.min > props.max ||
    props.min === Infinity || props.max === -Infinity) {
    throw new Error('[NmStepper] invalid min/max range')
  }
  return { min: props.min, max: props.max }
})

function update(value: number) {
  if (props.disabled || props.readonly) return
  const next = Math.min(limits.value.max, Math.max(limits.value.min, value))
  if (!Number.isFinite(next)) {
    emit('invalid', String(next))
    return
  }
  if (next !== props.value) emit('update:value', next)
}

function stepBy(direction: number) {
  update(Number((props.value + direction * props.step).toPrecision(15)))
}

function onChange(event: Event) {
  const input = event.target
  if (!(input instanceof HTMLInputElement)) return
  const value = input.value.trim()
  if (!value || !Number.isFinite(Number(value))) emit('invalid', input.value)
  else update(Number(value))
  input.value = String(props.value)
}
</script>

<template>
  <div class="nm-stepper">
    <button type="button" class="nm-touch-button" :aria-label="`减少${label}`"
      :disabled="disabled || readonly || value <= limits.min" @click="stepBy(-1)">
      <Icon :icon="Minus" :size="16" />
    </button>
    <input class="nm-stepper__input" role="spinbutton" inputmode="decimal" :aria-label="label"
      :aria-valuenow="value" :aria-valuemin="Number.isFinite(min) ? min : undefined"
      :aria-valuemax="Number.isFinite(max) ? max : undefined"
      :value="value" :disabled="disabled" :readonly="readonly" @change="onChange"
      @keydown.up.prevent="stepBy(1)" @keydown.down.prevent="stepBy(-1)" />
    <button type="button" class="nm-touch-button" :aria-label="`增加${label}`"
      :disabled="disabled || readonly || value >= limits.max" @click="stepBy(1)">
      <Icon :icon="Plus" :size="16" />
    </button>
  </div>
</template>
