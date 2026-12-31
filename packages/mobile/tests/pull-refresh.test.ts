import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h } from 'vue'
import NmPullRefresh from '../src/components/PullRefresh.vue'

enableAutoUnmount(afterEach)

describe('PullRefresh', () => {
  it('requests a controlled refresh at the damped threshold', async () => {
    const wrapper = mount(NmPullRefresh, { props: { refreshing: false } })
    const root = wrapper.get('.nm-pull-refresh')
    await root.trigger('pointerdown', { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 100, clientY: 100 })
    await root.trigger('pointermove', { pointerId: 1, clientX: 100, clientY: 220 })
    expect(wrapper.text()).toContain('释放立即刷新')
    await root.trigger('pointerup', { pointerId: 1, clientX: 100, clientY: 220 })
    expect(wrapper.emitted('update:refreshing')).toEqual([[true]])
    expect(wrapper.emitted('refresh')).toEqual([[]])
    expect(wrapper.props('refreshing')).toBe(false)
  })

  it.each([
    { x: 100, y: 180, cancel: false },
    { x: 240, y: 130, cancel: false },
    { x: 100, y: 80, cancel: false },
    { x: 100, y: 240, cancel: true }
  ])('ignores short, horizontal, upward, or cancelled drags: %j', async ({ x, y, cancel }) => {
    const wrapper = mount(NmPullRefresh, { props: { refreshing: false } })
    const root = wrapper.get('.nm-pull-refresh')
    await root.trigger('pointerdown', { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 100, clientY: 100 })
    await root.trigger('pointermove', { pointerId: 1, clientX: x, clientY: y })
    await root.trigger(cancel ? 'pointercancel' : 'pointerup', { pointerId: 1, clientX: x, clientY: y })
    expect(wrapper.emitted('refresh')).toBeUndefined()
  })

  it('does not pull while the scroll target is away from the top', async () => {
    const target = document.createElement('div')
    target.scrollTop = 20
    const wrapper = mount(NmPullRefresh, { props: { refreshing: false, scrollTarget: target } })
    const root = wrapper.get('.nm-pull-refresh')
    await root.trigger('pointerdown', { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 100, clientY: 100 })
    await root.trigger('pointermove', { pointerId: 1, clientX: 100, clientY: 260 })
    await root.trigger('pointerup', { pointerId: 1, clientX: 100, clientY: 260 })
    expect(wrapper.emitted('refresh')).toBeUndefined()
  })

  it('prevents a downward touch but leaves upward native scrolling alone', async () => {
    const wrapper = mount(NmPullRefresh, { props: { refreshing: false } })
    const root = wrapper.get('.nm-pull-refresh')
    await root.trigger('touchstart', { touches: [{ identifier: 1, clientX: 100, clientY: 100 }] })
    const downward = new Event('touchmove', { bubbles: true, cancelable: true })
    Object.defineProperty(downward, 'touches', { value: [{ identifier: 1, clientX: 100, clientY: 240 }] })
    root.element.dispatchEvent(downward)
    expect(downward.defaultPrevented).toBe(true)
    await root.trigger('touchcancel')
    await root.trigger('touchstart', { touches: [{ identifier: 2, clientX: 100, clientY: 100 }] })
    const upward = new Event('touchmove', { bubbles: true, cancelable: true })
    Object.defineProperty(upward, 'touches', { value: [{ identifier: 2, clientX: 100, clientY: 60 }] })
    root.element.dispatchEvent(upward)
    expect(upward.defaultPrevented).toBe(false)
    expect(wrapper.emitted('refresh')).toBeUndefined()
  })

  it('shows an explicit refresh error without a success-shaped message', async () => {
    const wrapper = mount(NmPullRefresh, { props: { refreshing: true } })
    await wrapper.setProps({ refreshing: false, error: '刷新失败，请重试' })
    expect(wrapper.get('[role="alert"]').text()).toBe('刷新失败，请重试')
    expect(wrapper.text()).not.toContain('刷新完成')
  })

  it('uses the actual scroll position after a programmatic return to the top', async () => {
    const target = document.createElement('div')
    target.scrollTop = 20
    const wrapper = mount(NmPullRefresh, { props: { refreshing: false, scrollTarget: target } })
    target.scrollTop = 0
    const root = wrapper.get('.nm-pull-refresh')
    await root.trigger('pointerdown', { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 100, clientY: 100 })
    await root.trigger('pointermove', { pointerId: 1, clientX: 100, clientY: 240 })
    await root.trigger('pointerup', { pointerId: 1, clientX: 100, clientY: 240 })
    expect(wrapper.emitted('refresh')).toEqual([[]])
  })

  it('offers keyboard refresh without intercepting descendant inputs', async () => {
    const wrapper = mount(NmPullRefresh, { props: { refreshing: false }, slots: { default: () => h('input') } })
    await wrapper.get('input').trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('refresh')).toBeUndefined()
    await wrapper.get('.nm-pull-refresh').trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('refresh')).toEqual([[]])
    await wrapper.setProps({ refreshing: true })
    await wrapper.get('.nm-pull-refresh').trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })
})
