import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { darkTheme, NConfigProvider } from 'naive-ui'
import { NmActionSheet, NmDialog, NmPopup } from '../src'

enableAutoUnmount(afterEach)
const global = { stubs: { teleport: true } }

describe('Popup and ActionSheet', () => {
  it('focuses the accessible popup surface on open', async () => {
    mount(NmPopup, {
      props: { show: true, title: '详情' }, attachTo: document.body,
      global: { stubs: { transition: false } }
    })
    await flushPromises()
    const popup = document.querySelector('.nm-popup')
    expect(popup).not.toBeNull()
    expect(popup?.contains(document.activeElement)).toBe(true)
  })

  it('requests a controlled popup close without changing its show prop', async () => {
    const wrapper = mount(NmPopup, { props: { show: true, title: '详情' }, global })
    await flushPromises()
    await wrapper.get('button[aria-label="关闭"]').trigger('click')
    expect(wrapper.emitted('update:show')).toEqual([[false]])
    expect(wrapper.emitted('close')).toEqual([['close']])
    expect(wrapper.props('show')).toBe(true)
    expect(wrapper.get('[role="dialog"]').attributes('aria-label')).toBe('详情')
  })

  it('inherits theme variables on the teleported popup surface', async () => {
    const wrapper = mount(defineComponent({
      setup: () => () => h(NConfigProvider, {
        theme: darkTheme, themeOverrides: { common: { primaryColor: '#be185d' } }
      }, { default: () => h(NmPopup, { show: true, title: '主题' }) })
    }), { global })
    await flushPromises()
    expect(wrapper.get('.nm-popup').attributes('style')).toContain('--nm-primary: #be185d')
  })

  it('selects enabled actions and closes by default', async () => {
    const action = { name: '收藏' }
    const wrapper = mount(NmActionSheet, { props: { show: true, actions: [action] }, global })
    await flushPromises()
    await wrapper.get('button[data-action-index="0"]').trigger('click')
    expect(wrapper.emitted('select')).toEqual([[action, 0]])
    expect(wrapper.emitted('update:show')).toEqual([[false]])
    expect(wrapper.emitted('cancel')).toBeUndefined()
  })

  it('keeps disabled and loading actions unavailable and supports persistent selection', async () => {
    const wrapper = mount(NmActionSheet, { props: {
      show: true, closeOnSelect: false,
      actions: [{ name: '禁用', disabled: true }, { name: '等待', loading: true }, { name: '可选' }]
    }, global })
    await flushPromises()
    for (const index of [0, 1]) {
      const button = wrapper.get(`button[data-action-index="${index}"]`)
      expect(button.attributes('disabled')).toBeDefined()
      await button.trigger('click')
    }
    expect(wrapper.emitted('select')).toBeUndefined()
    await wrapper.get('button[data-action-index="2"]').trigger('click')
    expect(wrapper.emitted('select')).toHaveLength(1)
    expect(wrapper.emitted('update:show')).toBeUndefined()
  })

  it('distinguishes cancellation from selection', async () => {
    const wrapper = mount(NmActionSheet, { props: { show: true, actions: [] }, global })
    await flushPromises()
    await wrapper.get('button[data-action="cancel"]').trigger('click')
    expect(wrapper.emitted('cancel')).toEqual([['cancel']])
    expect(wrapper.emitted('update:show')).toEqual([[false]])
  })
})

describe('Dialog async confirmation', () => {
  it('waits for confirmation and prevents duplicate confirmation or cancellation', async () => {
    let resolve!: (value: boolean) => void
    let calls = 0
    const wrapper = mount(NmDialog, { props: {
      show: true, title: '保存',
      beforeConfirm: () => {
        calls++
        return new Promise<boolean>(done => { resolve = done })
      }
    }, global })
    await flushPromises()
    await wrapper.get('button[data-action="confirm"]').trigger('click')
    await wrapper.get('button[data-action="confirm"]').trigger('click')
    await wrapper.get('button[data-action="cancel"]').trigger('click')
    expect(calls).toBe(1)
    expect(wrapper.emitted('update:show')).toBeUndefined()
    resolve(true)
    await flushPromises()
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    expect(wrapper.emitted('update:show')).toEqual([[false]])
  })

  it('keeps the dialog open when confirmation returns false', async () => {
    const wrapper = mount(NmDialog, { props: { show: true, title: '保存', beforeConfirm: () => false }, global })
    await flushPromises()
    await wrapper.get('button[data-action="confirm"]').trigger('click')
    await flushPromises()
    expect(wrapper.emitted('update:show')).toBeUndefined()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.get('button[data-action="confirm"]').attributes('disabled')).toBeUndefined()
  })

  it('shows and emits a confirmation error without closing', async () => {
    const error = new Error('保存失败，请重试')
    const wrapper = mount(NmDialog, { props: {
      show: true, title: '保存', beforeConfirm: () => Promise.reject(error)
    }, global })
    await flushPromises()
    await wrapper.get('button[data-action="confirm"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toBe(error.message)
    expect(wrapper.emitted('error')).toEqual([[error]])
    expect(wrapper.emitted('update:show')).toBeUndefined()
  })

  it('ignores a stale confirmation after the dialog is closed and reopened', async () => {
    let resolve!: (value: boolean) => void
    const wrapper = mount(NmDialog, { props: {
      show: true, title: '保存', beforeConfirm: () => new Promise<boolean>(done => { resolve = done })
    }, global })
    await flushPromises()
    await wrapper.get('button[data-action="confirm"]').trigger('click')
    await wrapper.setProps({ show: false })
    await wrapper.setProps({ show: true })
    resolve(true)
    await flushPromises()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.emitted('update:show')).toBeUndefined()
  })
})
