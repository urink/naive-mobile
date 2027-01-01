import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, reactive, ref } from 'vue'
import { NSlider } from 'naive-ui'
import { NmForm, NmFormItem, NmRate, NmSlider, NmField } from '../src'

enableAutoUnmount(afterEach)

describe('Form', () => {
  function create() {
    const model = reactive({ name: '' })
    const form = ref<InstanceType<typeof NmForm>>()
    const wrapper = mount(defineComponent({
      setup: () => () => h(NmForm, { ref: form, model, rules: { name: { required: true, message: '请输入姓名' } } }, {
        default: () => h(NmFormItem, { path: 'name', label: '姓名' }, { default: () => h('input') })
      })
    }))
    return { model, form, wrapper }
  }

  it('reports failures on native submit and submits once valid', async () => {
    const { model, wrapper } = create()
    const form = wrapper.getComponent(NmForm)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    await vi.waitFor(() => expect(wrapper.text()).toContain('请输入姓名'))
    expect(form.emitted('submit')).toBeUndefined()
    expect(form.emitted('failed')).toHaveLength(1)
    model.name = '张三'
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(form.emitted('submit')).toHaveLength(1)
  })

  it('exposes validation results', async () => {
    const { model, form } = create()
    expect(await form.value!.validate()).toBe(false)
    model.name = '张三'
    expect(await form.value!.validate()).toBe(true)
  })
})

describe('Field inside Form', () => {
  it('validates on a button click even when a field is natively required', async () => {
    const wrapper = mount(defineComponent({
      setup: () => () => h(NmForm, { model: { name: '' }, rules: { name: { required: true, message: '请输入姓名' } } }, {
        default: () => [h(NmField, { path: 'name', label: '姓名', value: '', required: true }), h('button', { type: 'submit' }, '提交')]
      })
    }), { attachTo: document.body })
    wrapper.get('button').element.click()
    await vi.waitFor(() => expect(wrapper.getComponent(NmForm).emitted('failed')).toHaveLength(1))
  })

  it('shows rule errors in its own message and clears them once valid', async () => {
    const model = reactive({ name: '' })
    const form = ref<InstanceType<typeof NmForm>>()
    const wrapper = mount(defineComponent({
      setup: () => () => h(NmForm, { ref: form, model, rules: { name: { required: true, message: '请输入姓名', trigger: 'input' } } }, {
        default: () => h(NmField, { path: 'name', label: '姓名', hint: '真实姓名', value: model.name, 'onUpdate:value': (value: string) => { model.name = value } })
      })
    }))
    expect(await form.value!.validate()).toBe(false)
    await flushPromises()
    const input = wrapper.get('input')
    const message = wrapper.get('.nm-field__message')
    expect(message.text()).toBe('请输入姓名')
    expect(message.attributes('role')).toBe('alert')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-describedby')).toBe(message.attributes('id'))
    await input.setValue('张三')
    await vi.waitFor(() => expect(wrapper.get('.nm-field__message').text()).toBe('真实姓名'))
    expect(wrapper.get('input').attributes('aria-invalid')).toBeUndefined()
  })
})

describe('Slider', () => {
  it('names each handle', async () => {
    const wrapper = mount(NmSlider, { props: { value: [20, 60], range: true, label: '价格' } })
    const names = () => wrapper.findAll('[role="slider"]').map(handle => handle.attributes('aria-label'))
    expect(names()).toEqual(['价格最小值', '价格最大值'])
    await wrapper.setProps({ value: 30, range: false })
    expect(names()).toEqual(['价格'])
  })

  it('forwards controlled updates and shows the current range', () => {
    const wrapper = mount(NmSlider, { props: { value: [20, 60], range: true, label: '价格', showValue: true } })
    expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe('价格')
    expect(wrapper.text()).toContain('20 – 60')
    wrapper.getComponent(NSlider).vm.$emit('update:value', [30, 60])
    expect(wrapper.emitted('update:value')).toEqual([[[30, 60]]])
  })

  it('rejects a value that does not match range mode', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(() => mount(NmSlider, { props: { value: 10, range: true, label: '价格' } })).toThrow('[NmSlider]')
  })
})

describe('Rate', () => {
  it('changes by keyboard within bounds', async () => {
    const wrapper = mount(NmRate, { props: { value: 4, label: '评分' } })
    const slider = wrapper.get('[role="slider"]')
    expect(slider.attributes('aria-valuenow')).toBe('4')
    await slider.trigger('keydown', { key: 'ArrowRight' })
    await slider.trigger('keydown', { key: 'Home' })
    await wrapper.setProps({ value: 5 })
    await slider.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('update:value')).toEqual([[5], [0]])
  })

  it('steps by halves and ignores input when readonly or disabled', async () => {
    const wrapper = mount(NmRate, { props: { value: 2, allowHalf: true, label: '评分' } })
    const slider = wrapper.get('[role="slider"]')
    await slider.trigger('keydown', { key: 'ArrowLeft' })
    await wrapper.setProps({ readonly: true })
    await slider.trigger('keydown', { key: 'ArrowLeft' })
    await wrapper.setProps({ readonly: false, disabled: true })
    await slider.trigger('keydown', { key: 'ArrowLeft' })
    expect(wrapper.emitted('update:value')).toEqual([[1.5]])
    expect(slider.attributes('tabindex')).toBe('-1')
  })
})
