import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h } from 'vue'
import { NmTabs } from '../src'

enableAutoUnmount(afterEach)
const items = [
  { name: 'a', label: '全部' },
  { name: 'b', label: '停用', disabled: true },
  { name: 'c', label: '完成' }
]
const slots = { default: ({ name }: { name: string | number }) => h('p', `面板 ${name}`) }

describe('Tabs', () => {
  it('requests a tab change and renders only the controlled panel', async () => {
    const wrapper = mount(NmTabs, { props: { value: 'a', items }, slots })
    const tabs = wrapper.findAll('[role="tab"]')
    expect(tabs.map(tab => tab.attributes('aria-selected'))).toEqual(['true', 'false', 'false'])
    await tabs[2]!.trigger('click')
    await tabs[1]!.trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([['c']])
    expect(wrapper.emitted('change')).toEqual([['c']])
    expect(wrapper.get('[role="tabpanel"]').text()).toBe('面板 a')
    expect(wrapper.get('[role="tabpanel"]').attributes('aria-labelledby')).toBe(tabs[0]!.attributes('id'))
  })

  it('moves with arrow keys, skipping disabled tabs and wrapping', async () => {
    const wrapper = mount(NmTabs, { props: { value: 'a', items } })
    await wrapper.get('[role="tablist"]').trigger('keydown', { key: 'ArrowRight' })
    await wrapper.get('[role="tablist"]').trigger('keydown', { key: 'ArrowLeft' })
    expect(wrapper.emitted('update:value')).toEqual([['c'], ['c']])
  })

  it('swipes to the next enabled tab only for horizontal gestures when swipeable', async () => {
    const wrapper = mount(NmTabs, { props: { value: 'a', items, swipeable: true }, slots })
    const panel = wrapper.get('[role="tabpanel"]')
    async function drag(x: number, y: number) {
      await panel.trigger('pointerdown', { pointerId: 1, button: 0, clientX: 200, clientY: 100 })
      await panel.trigger('pointerup', { pointerId: 1, clientX: x, clientY: y })
    }
    await drag(190, 100)
    await drag(140, 250)
    await drag(300, 100)
    expect(wrapper.emitted('update:value')).toBeUndefined()
    await drag(100, 105)
    expect(wrapper.emitted('update:value')).toEqual([['c']])
    await wrapper.setProps({ swipeable: false })
    await drag(100, 105)
    expect(wrapper.emitted('update:value')).toHaveLength(1)
  })
})
