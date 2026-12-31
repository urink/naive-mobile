import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { darkTheme, NConfigProvider } from 'naive-ui'
import { Home, Settings } from '@lucide/vue'
import { describe, expect, it } from 'vitest'
import {
  NmConfigProvider, NmButton, NmCell, NmNavBar, NmTabBar, NmField,
  NmSearch, NmSwitch, NmCheckbox, NmRadio, NmStepper
} from '../src'

describe('mobile interactions', () => {
  it.each([{ disabled: true }, { loading: true }])('blocks button clicks when %j', async (props) => {
    const wrapper = mount(NmButton, { props, slots: { default: '保存' } })
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('click')).toBeUndefined()
  })

  it('keeps a disabled cell noninteractive', async () => {
    const wrapper = mount(NmCell, { props: { title: '设置', clickable: true, disabled: true } })
    expect(wrapper.get('button').attributes('disabled')).toBeDefined()
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('click')).toBeUndefined()
  })

  it('emits back only from the accessible navigation button', async () => {
    const wrapper = mount(NmNavBar, { props: { title: '设置', showBack: true } })
    await wrapper.get('button[aria-label="返回"]').trigger('click')
    expect(wrapper.emitted('back')).toHaveLength(1)
  })

  it('selects a tab without mutating its controlled value and ignores disabled items', async () => {
    const wrapper = mount(NmTabBar, {
      props: { value: 'home', items: [
        { name: 'home', label: '首页', icon: Home },
        { name: 'settings', label: '设置', icon: Settings },
        { name: 'disabled', label: '禁用', disabled: true }
      ] }
    })
    const tabs = wrapper.findAll('button')
    await tabs[1]!.trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([['settings']])
    expect(tabs[0]!.attributes('aria-current')).toBe('page')
    await tabs[2]!.trigger('click')
    expect(wrapper.emitted('update:value')).toHaveLength(1)
  })

  it('links a field label and error to its input and emits input updates', async () => {
    const wrapper = mount(NmField, { props: { label: '昵称', value: '', error: '请输入昵称' } })
    const input = wrapper.get('input')
    expect(wrapper.get('label').attributes('for')).toBe(input.attributes('id'))
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(wrapper.get(`#${input.attributes('aria-describedby')}`).text()).toBe('请输入昵称')
    await input.setValue('Naive')
    expect(wrapper.emitted('update:value')).toEqual([['Naive']])
  })

  it.each([['number', 'decimal'], ['tel', 'tel']] as const)('requests the %s keyboard while keeping a string value', async (type, inputmode) => {
    const wrapper = mount(NmField, { props: { label: '号码', value: '', type } })
    const input = wrapper.get('input')
    expect(input.attributes('inputmode')).toBe(inputmode)
    await input.setValue('007')
    expect(wrapper.emitted('update:value')).toEqual([['007']])
  })

  it('searches the latest controlled value on Enter and emits clear', async () => {
    const wrapper = mount(NmSearch, { props: { value: '组件', label: '搜索组件' } })
    await wrapper.get('input').trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('search')).toEqual([['组件']])
    await wrapper.get('button[aria-label="清空搜索"]').trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([['']])
    expect(wrapper.emitted('clear')).toHaveLength(1)
  })

  it('does not search during IME composition', async () => {
    const wrapper = mount(NmSearch, { props: { value: '中文' } })
    await wrapper.get('input').trigger('keydown', { key: 'Enter', isComposing: true })
    expect(wrapper.emitted('search')).toBeUndefined()
  })

  it.each([NmSwitch, NmCheckbox])('supports controlled boolean values', async (component) => {
    const value = ref(false)
    const Host = defineComponent({
      setup: () => () => h(component, {
        value: value.value,
        label: '接收通知',
        'onUpdate:value': (next: boolean) => { value.value = next }
      })
    })
    const wrapper = mount(Host)
    await wrapper.get('[role]').trigger('click')
    await nextTick()
    expect(value.value).toBe(true)
    expect(wrapper.get('[role]').attributes('aria-checked')).toBe('true')
  })

  it('supports a controlled radio through its native input', async () => {
    const value = ref(false)
    const wrapper = mount(defineComponent({
      setup: () => () => h(NmRadio, {
        value: value.value, label: '标准配送',
        'onUpdate:value': (next: boolean) => { value.value = next }
      })
    }))
    await wrapper.get('input[type="radio"]').setValue(true)
    expect(value.value).toBe(true)
    expect(wrapper.get('input').element.checked).toBe(true)
  })

  it('does not update a disabled native radio', async () => {
    const wrapper = mount(NmRadio, { props: { value: false, label: '禁用', disabled: true } })
    await wrapper.get('input').setValue(true)
    expect(wrapper.emitted('update:value')).toBeUndefined()
  })

  it.each([NmSwitch, NmCheckbox])('does not update disabled boolean controls', async (component) => {
    const wrapper = mount(component, { props: { value: false, label: '禁用', disabled: true } })
    await wrapper.get('[role]').trigger('click')
    expect(wrapper.emitted('update:value')).toBeUndefined()
  })

  it.each([{ disabled: true }, { loading: true }])('exposes unavailable switches to assistive technology when %j', (props) => {
    const wrapper = mount(NmSwitch, { props: { ...props, value: false, label: '接收通知' } })
    expect(wrapper.get('[role="switch"]').attributes('aria-disabled')).toBe('true')
  })

  it('steps decimals exactly and clamps to limits', async () => {
    const wrapper = mount(NmStepper, { props: { value: 0.2, step: 0.1, min: 0, max: 0.3, label: '数量' } })
    await wrapper.get('button[aria-label="增加数量"]').trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([[0.3]])
    await wrapper.setProps({ value: 0.3 })
    expect(wrapper.get('button[aria-label="增加数量"]').attributes('disabled')).toBeDefined()
    await wrapper.get('button[aria-label="增加数量"]').trigger('click')
    expect(wrapper.emitted('update:value')).toHaveLength(1)
  })

  it('clamps manual stepper input and explicitly rejects invalid numbers', async () => {
    const wrapper = mount(NmStepper, { props: { value: 1, min: 0, max: 5, label: '数量' } })
    await wrapper.get('input').setValue('20')
    await wrapper.get('input').trigger('change')
    expect(wrapper.emitted('update:value')).toEqual([[5]])
    await wrapper.get('input').setValue('')
    await wrapper.get('input').trigger('change')
    expect(wrapper.emitted('invalid')).toEqual([['']])
    expect(wrapper.get('input').element.value).toBe('1')
  })

  it('reports numeric overflow instead of emitting a nonfinite value', async () => {
    const wrapper = mount(NmStepper, { props: { value: Number.MAX_VALUE, step: Number.MAX_VALUE } })
    await wrapper.get('button[aria-label="增加数量"]').trigger('click')
    expect(wrapper.emitted('update:value')).toBeUndefined()
    expect(wrapper.emitted('invalid')).toEqual([['Infinity']])
  })
})

describe('theme integration', () => {
  it('inherits outer NConfigProvider common variables and reacts to theme changes', async () => {
    const dark = ref(false)
    const Host = defineComponent({
      setup: () => () => h(NConfigProvider, {
        theme: dark.value ? darkTheme : null,
        themeOverrides: { common: { primaryColor: '#be185d' } }
      }, { default: () => h(NmConfigProvider, {}, { default: () => h(NmCell, { title: '主题' }) }) })
    })
    const wrapper = mount(Host)
    const provider = wrapper.get('.nm-config-provider')
    expect(provider.attributes('style')).toContain('--nm-primary: #be185d')
    const original = provider.attributes('style')
    dark.value = true
    await nextTick()
    expect(provider.attributes('style')).not.toBe(original)
    expect(provider.attributes('style')).toContain('--nm-primary: #be185d')
  })
})
