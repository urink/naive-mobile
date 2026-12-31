import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { NmSwipeCell } from '../src'

enableAutoUnmount(afterEach)
const slots = {
  default: () => h('span', '订单'),
  left: () => h('button', '置顶'),
  right: () => h('button', '删除')
}
function create(props: Record<string, unknown> = {}, custom: Record<string, () => unknown> = slots) {
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(80)
  return mount(NmSwipeCell, { props: { value: null, ...props }, slots: custom })
}
async function drag(wrapper: ReturnType<typeof create>, dx: number, dy = 0) {
  const content = wrapper.get('.nm-swipe-cell__content')
  await content.trigger('pointerdown', { pointerId: 1, button: 0, clientX: 200, clientY: 100 })
  await content.trigger('pointermove', { pointerId: 1, clientX: 200 + dx, clientY: 100 + dy })
  await content.trigger('pointerup', { pointerId: 1, clientX: 200 + dx, clientY: 100 + dy })
}

describe('SwipeCell', () => {
  it('requests the side revealed by a sufficient horizontal drag', async () => {
    const wrapper = create()
    await drag(wrapper, -60)
    await drag(wrapper, 60)
    expect(wrapper.emitted('update:value')).toEqual([['right'], ['left']])
  })

  it('ignores short, vertical, disabled and action-less drags', async () => {
    const wrapper = create()
    await drag(wrapper, -20)
    await drag(wrapper, -60, 120)
    await wrapper.setProps({ disabled: true })
    await drag(wrapper, -60)
    expect(wrapper.emitted('update:value')).toBeUndefined()
    const bare = create({}, { default: slots.default })
    await drag(bare, -60)
    expect(bare.emitted('update:value')).toBeUndefined()
  })

  it('keeps closed actions inert and closes after an action click', async () => {
    const wrapper = create()
    const right = wrapper.get('.nm-swipe-cell__actions--right')
    expect(right.attributes('inert')).toBeDefined()
    await wrapper.setProps({ value: 'right' })
    expect(right.attributes('inert')).toBeUndefined()
    expect(wrapper.get('.nm-swipe-cell__content').attributes('style')).toContain('translateX(-80px)')
    await right.get('button').trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([[null]])
  })

  it('opens and closes from the keyboard', async () => {
    const wrapper = create()
    const content = wrapper.get('.nm-swipe-cell__content')
    await content.trigger('keydown', { key: 'ArrowLeft' })
    await wrapper.setProps({ value: 'right' })
    await content.trigger('keydown', { key: 'Escape' })
    expect(wrapper.emitted('update:value')).toEqual([['right'], [null]])
  })
})
