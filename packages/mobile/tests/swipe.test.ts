import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import NmSwipe from '../src/components/Swipe.vue'

enableAutoUnmount(afterEach)
afterEach(() => { vi.useRealTimers() })

describe('Swipe', () => {
  it('navigates controlled slides and excludes inactive content from focus', async () => {
    const wrapper = mount(NmSwipe, { props: { value: 0, count: 3 }, slots: {
      default: ({ index }: { index: number }) => h('button', `内容 ${index}`)
    } })
    await wrapper.get('button[aria-label="下一页"]').trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([[1]])
    expect(wrapper.props('value')).toBe(0)
    expect(wrapper.findAll('.nm-swipe__slide')[1]!.attributes('inert')).toBeDefined()
  })

  it('wraps in loop mode and respects a nonloop boundary', async () => {
    const wrapper = mount(NmSwipe, { props: { value: 2, count: 3 } })
    await wrapper.get('button[aria-label="下一页"]').trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([[0]])
    await wrapper.setProps({ loop: false })
    expect(wrapper.get('button[aria-label="下一页"]').attributes('disabled')).toBeDefined()
    await wrapper.get('button[aria-label="下一页"]').trigger('click')
    expect(wrapper.emitted('update:value')).toHaveLength(1)
  })

  it('accepts a sufficiently large horizontal gesture', async () => {
    const wrapper = mount(NmSwipe, { props: { value: 0, count: 3 } })
    const viewport = wrapper.get('.nm-swipe__viewport')
    await viewport.trigger('pointerdown', { pointerId: 1, button: 0, clientX: 200, clientY: 100 })
    await viewport.trigger('pointermove', { pointerId: 1, clientX: 140, clientY: 102 })
    await viewport.trigger('pointerup', { pointerId: 1, clientX: 140, clientY: 102 })
    expect(wrapper.emitted('update:value')).toEqual([[1]])
  })

  it.each([
    { x: 180, y: 102, cancel: false },
    { x: 140, y: 200, cancel: false },
    { x: 140, y: 102, cancel: true }
  ])('ignores a small, vertical, or cancelled gesture: %j', async ({ x, y, cancel }) => {
    const wrapper = mount(NmSwipe, { props: { value: 0, count: 3 } })
    const viewport = wrapper.get('.nm-swipe__viewport')
    await viewport.trigger('pointerdown', { pointerId: 1, button: 0, clientX: 200, clientY: 100 })
    await viewport.trigger('pointermove', { pointerId: 1, clientX: x, clientY: y })
    await viewport.trigger(cancel ? 'pointercancel' : 'pointerup', { pointerId: 1, clientX: x, clientY: y })
    expect(wrapper.emitted('update:value')).toBeUndefined()
  })

  it('supports keyboard navigation without hijacking text input', async () => {
    const wrapper = mount(NmSwipe, { props: { value: 0, count: 3 }, slots: {
      default: () => h('input')
    } })
    await wrapper.get('input').trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('update:value')).toBeUndefined()
    await wrapper.get('.nm-swipe').trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('update:value')).toEqual([[1]])
  })

  it('pauses autoplay on focus, resumes explicitly, and clears its timer', async () => {
    vi.useFakeTimers()
    const value = ref(0)
    const wrapper = mount(defineComponent({
      setup: () => () => h(NmSwipe, {
        value: value.value, count: 3, autoplay: 1000,
        'onUpdate:value': (next: number) => { value.value = next }
      })
    }))
    await vi.advanceTimersByTimeAsync(1000)
    expect(value.value).toBe(1)
    await wrapper.get('.nm-swipe').trigger('focusin')
    await vi.advanceTimersByTimeAsync(2000)
    expect(value.value).toBe(1)
    await wrapper.get('button[aria-label="继续自动播放"]').trigger('click')
    await vi.advanceTimersByTimeAsync(1000)
    expect(value.value).toBe(2)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
