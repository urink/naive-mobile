import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { NmNumberKeyboard, NmPasswordInput } from '../src'

enableAutoUnmount(afterEach)
const global = { stubs: { teleport: true } }

describe('NumberKeyboard', () => {
  const create = (props: Record<string, unknown> = {}) =>
    mount(NmNumberKeyboard, { props: { show: true, value: '12', ...props }, global })
  const press = (wrapper: ReturnType<typeof create>, label: string) => wrapper.get(`button[aria-label="${label}"]`).trigger('click')

  it('appends, deletes and requests close', async () => {
    const wrapper = create({ extraKey: '.' })
    await press(wrapper, '3')
    await press(wrapper, '.')
    await press(wrapper, '删除')
    await press(wrapper, '完成')
    expect(wrapper.emitted('update:value')).toEqual([['123'], ['12.'], ['1']])
    expect(wrapper.emitted('update:show')).toEqual([[false]])
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('respects maxlength and renders nothing while hidden', async () => {
    const wrapper = create({ maxlength: 2 })
    await press(wrapper, '3')
    expect(wrapper.emitted('update:value')).toBeUndefined()
    await wrapper.setProps({ show: false })
    expect(wrapper.find('button').exists()).toBe(false)
  })
})

describe('PasswordInput', () => {
  it('masks entered digits and announces progress', async () => {
    const wrapper = mount(NmPasswordInput, { props: { value: '12', label: '支付密码' } })
    const cells = wrapper.findAll('.nm-password-input__cell')
    expect(cells).toHaveLength(6)
    expect(cells.map(cell => cell.text()).join('')).toBe('●●')
    expect(wrapper.get('[role="textbox"]').attributes('aria-label')).toBe('支付密码，已输入 2 / 6 位')
    await wrapper.setProps({ mask: false })
    expect(cells.map(cell => cell.text()).join('')).toBe('12')
  })

  it('accepts physical keys and reports completion once', async () => {
    const wrapper = mount(NmPasswordInput, { props: { value: '123', length: 4 } })
    const box = wrapper.get('[role="textbox"]')
    await box.trigger('keydown', { key: '4' })
    await box.trigger('keydown', { key: 'a' })
    await box.trigger('keydown', { key: 'Backspace' })
    expect(wrapper.emitted('update:value')).toEqual([['1234'], ['12']])
    await wrapper.setProps({ value: '1234' })
    expect(wrapper.emitted('complete')).toEqual([['1234']])
    await box.trigger('keydown', { key: '5' })
    expect(wrapper.emitted('update:value')).toHaveLength(2)
  })
})
