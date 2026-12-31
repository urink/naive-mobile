import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { NmCheckboxGroup, NmRadioGroup } from '../src'

enableAutoUnmount(afterEach)
const options = [
  { label: '苹果', value: 'apple' },
  { label: '香蕉', value: 'banana' },
  { label: '樱桃', value: 'cherry' },
  { label: '缺货', value: 'none', disabled: true }
]
const boxes = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('[role="checkbox"]')

describe('CheckboxGroup', () => {
  it('adds and removes values in option order without mutating the prop', async () => {
    const value = ['cherry']
    const wrapper = mount(NmCheckboxGroup, { props: { value, options, label: '水果' } })
    await boxes(wrapper)[0]!.trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([[['apple', 'cherry']]])
    await boxes(wrapper)[2]!.trigger('click')
    expect(wrapper.emitted('update:value')![1]).toEqual([[]])
    expect(value).toEqual(['cherry'])
    expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe('水果')
  })

  it('blocks selections beyond max but still allows unchecking', async () => {
    const wrapper = mount(NmCheckboxGroup, { props: { value: ['apple'], options, max: 1 } })
    await boxes(wrapper)[1]!.trigger('click')
    expect(wrapper.emitted('update:value')).toBeUndefined()
    await boxes(wrapper)[0]!.trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([[[]]])
  })

  it('ignores disabled options and a disabled group', async () => {
    const wrapper = mount(NmCheckboxGroup, { props: { value: [], options } })
    await boxes(wrapper)[3]!.trigger('click')
    await wrapper.setProps({ disabled: true })
    await boxes(wrapper)[0]!.trigger('click')
    expect(wrapper.emitted('update:value')).toBeUndefined()
  })
})

describe('RadioGroup', () => {
  it('requests the chosen value and shares one native name', async () => {
    const wrapper = mount(NmRadioGroup, { props: { value: 'apple', options, label: '水果' } })
    const inputs = wrapper.findAll('input[type="radio"]')
    expect(new Set(inputs.map(input => input.attributes('name'))).size).toBe(1)
    expect(inputs[0]!.attributes('name')).toBeTruthy()
    await inputs[1]!.setValue(true)
    expect(wrapper.emitted('update:value')).toEqual([['banana']])
    expect(wrapper.get('[role="radiogroup"]').attributes('aria-label')).toBe('水果')
  })

  it('disables the whole group', () => {
    const wrapper = mount(NmRadioGroup, { props: { value: null, options, disabled: true } })
    expect(wrapper.findAll('input[type="radio"]').every(input => input.attributes('disabled') !== undefined)).toBe(true)
  })
})
