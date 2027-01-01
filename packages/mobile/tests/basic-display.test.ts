import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h } from 'vue'
import { Home } from '@lucide/vue'
import { NmBadge, NmCellGroup, NmDivider, NmEmpty, NmIcon, NmLoading, NmTag } from '../src'

enableAutoUnmount(afterEach)
const text = (value: string) => () => h('span', value)

describe('display components', () => {
  it('renders an icon that is hidden from assistive technology', () => {
    const svg = mount(NmIcon, { props: { icon: Home, size: 32 } }).get('svg')
    expect(svg.attributes('width')).toBe('32')
    expect(svg.attributes('aria-hidden')).toBe('true')
  })

  it('shows a cell group title, description and content', () => {
    const wrapper = mount(NmCellGroup, { props: { title: '账户', description: '安全设置' }, slots: { default: text('内容') } })
    expect(wrapper.text()).toContain('账户')
    expect(wrapper.text()).toContain('内容')
    expect(wrapper.text()).toContain('安全设置')
  })

  it('wraps content with a badge, tag and divider', () => {
    const badge = mount(NmBadge, { props: { value: 120 }, slots: { default: text('消息') } })
    expect(badge.text()).toContain('消息')
    expect(badge.find('sup').exists()).toBe(true)
    expect(mount(NmTag, { slots: { default: text('已完成') } }).text()).toBe('已完成')
    expect(mount(NmDivider, { slots: { default: text('更多') } }).text()).toBe('更多')
  })

  it('shows the empty description with its extra action', () => {
    const wrapper = mount(NmEmpty, { props: { description: '还没有收藏' }, slots: { extra: text('去发现') } })
    expect(wrapper.text()).toContain('还没有收藏')
    expect(wrapper.text()).toContain('去发现')
  })

  it('announces the loading label as a status', () => {
    const wrapper = mount(NmLoading, { props: { label: '正在同步' } })
    expect(wrapper.get('[role="status"]').text()).toContain('正在同步')
  })
})
