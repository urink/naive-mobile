import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NmToast, NmToastProvider, useToast } from '../src'
import type { ToastApi } from '../src'

enableAutoUnmount(afterEach)
afterEach(() => { vi.useRealTimers() })
const global = { stubs: { teleport: true } }

describe('Toast lifecycle', () => {
  it('requests close after the configured duration', async () => {
    vi.useFakeTimers()
    const wrapper = mount(NmToast, { props: { show: true, content: '保存成功', duration: 1000 }, global })
    await nextTick()
    await vi.advanceTimersByTimeAsync(999)
    expect(wrapper.emitted('update:show')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(1)
    expect(wrapper.emitted('update:show')).toEqual([[false]])
    expect(wrapper.emitted('close')).toEqual([['timeout']])
  })

  it('keeps duration=0 visible and clears timers on unmount', async () => {
    vi.useFakeTimers()
    const wrapper = mount(NmToast, { props: { show: true, content: '加载中', duration: 0 }, global })
    await nextTick()
    await vi.advanceTimersByTimeAsync(10000)
    expect(wrapper.emitted('close')).toBeUndefined()
    await wrapper.setProps({ duration: 1000 })
    expect(vi.getTimerCount()).toBe(1)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('exposes an error as an alert and supports manual dismissal', async () => {
    const wrapper = mount(NmToast, { props: {
      show: true, content: '操作失败', type: 'error', closable: true, duration: 0
    }, global })
    await nextTick()
    expect(wrapper.get('[role="alert"]').text()).toContain('操作失败')
    await wrapper.get('button[aria-label="关闭提示"]').trigger('click')
    expect(wrapper.emitted('close')).toEqual([['manual']])
  })

  it('manages multiple provider toasts and supports individual and bulk destruction', async () => {
    let api!: ToastApi
    const Consumer = defineComponent({ setup() {
      api = useToast()
      return () => h('button', '触发提示')
    } })
    mount(NmToastProvider, { slots: { default: () => h(Consumer) }, attachTo: document.body })
    await nextTick()
    const first = api.success('已保存', { duration: 0 })
    api.loading('同步中')
    await nextTick()
    await nextTick()
    expect(document.querySelectorAll('.nm-toast')).toHaveLength(2)
    first.destroy()
    await nextTick()
    expect(document.querySelectorAll('.nm-toast')).toHaveLength(1)
    api.destroyAll()
    await nextTick()
    expect(document.querySelectorAll('.nm-toast')).toHaveLength(0)
  })

  it('removes expired toasts and clears pending timers when the provider unmounts', async () => {
    vi.useFakeTimers()
    let api!: ToastApi
    const Consumer = defineComponent({ setup() {
      api = useToast()
      return () => null
    } })
    const wrapper = mount(NmToastProvider, { slots: { default: () => h(Consumer) }, attachTo: document.body })
    await nextTick()
    api.create({ content: '短提示', duration: 1000 })
    await nextTick()
    await nextTick()
    await vi.advanceTimersByTimeAsync(1000)
    expect(document.querySelectorAll('.nm-toast')).toHaveLength(0)
    api.create({ content: '等待提示', duration: 2000 })
    await nextTick()
    await nextTick()
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
    expect(() => api.success('不应重新创建')).toThrow('unmounted')
  })
})
