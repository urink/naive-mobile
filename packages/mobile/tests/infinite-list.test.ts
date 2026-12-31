import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import NmInfiniteList from '../src/components/InfiniteList.vue'

enableAutoUnmount(afterEach)
afterEach(() => { vi.unstubAllGlobals() })

describe('InfiniteList', () => {
  it('coalesces loading requests until the controlled cycle finishes', async () => {
    const wrapper = mount(NmInfiniteList, { props: { loading: false, autoLoad: false } })
    const button = wrapper.get('button[aria-label="加载更多"]')
    await button.trigger('click')
    await button.trigger('click')
    expect(wrapper.emitted('load')).toEqual([[]])
    expect(wrapper.emitted('update:loading')).toEqual([[true]])
    await wrapper.setProps({ loading: true })
    await wrapper.setProps({ loading: false })
    await wrapper.get('button[aria-label="加载更多"]').trigger('click')
    expect(wrapper.emitted('load')).toHaveLength(2)
  })

  it('does not request more data when finished or disabled', async () => {
    const wrapper = mount(NmInfiniteList, { props: { loading: false, finished: true, autoLoad: false } })
    expect(wrapper.text()).toContain('没有更多了')
    expect(wrapper.find('button').exists()).toBe(false)
    await wrapper.setProps({ finished: false, disabled: true })
    await wrapper.get('button[aria-label="加载更多"]').trigger('click')
    expect(wrapper.emitted('load')).toBeUndefined()
  })

  it('exposes an error and retries only through an explicit action', async () => {
    const wrapper = mount(NmInfiniteList, { props: { loading: false, error: '加载失败', autoLoad: false } })
    expect(wrapper.get('[role="alert"]').text()).toBe('加载失败')
    expect(wrapper.emitted('load')).toBeUndefined()
    await wrapper.get('button[aria-label="重试加载"]').trigger('click')
    expect(wrapper.emitted('retry')).toEqual([[]])
    expect(wrapper.emitted('load')).toEqual([[]])
    expect(wrapper.emitted('update:loading')).toEqual([[true]])
  })

  it('coalesces automatic intersections and disconnects on unmount', async () => {
    const observers: TestObserver[] = []
    let calls = 0
    class TestObserver {
      disconnect = vi.fn()
      constructor(readonly callback: (entries: { isIntersecting: boolean }[]) => void) { observers.push(this) }
      observe() {}
      fire() { this.callback([{ isIntersecting: true }]) }
    }
    vi.stubGlobal('IntersectionObserver', TestObserver)
    const wrapper = mount(NmInfiniteList, { props: { loading: false, onLoad: () => { calls++ } } })
    observers[0]!.fire()
    observers[0]!.fire()
    expect(wrapper.emitted('load')).toHaveLength(1)
    await wrapper.setProps({ finished: true })
    observers[0]!.fire()
    expect(wrapper.emitted('load')).toHaveLength(1)
    wrapper.unmount()
    expect(observers[0]!.disconnect).toHaveBeenCalledOnce()
    observers[0]!.fire()
    expect(calls).toBe(1)
  })

  it('ignores a stale observer after automatic loading is disabled', async () => {
    const observers: TestObserver[] = []
    class TestObserver {
      constructor(readonly callback: (entries: { isIntersecting: boolean }[]) => void) { observers.push(this) }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', TestObserver)
    const wrapper = mount(NmInfiniteList, { props: { loading: false } })
    await wrapper.setProps({ autoLoad: false })
    observers[0]!.callback([{ isIntersecting: true }])
    expect(wrapper.emitted('load')).toBeUndefined()
  })
})
