import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NmDropdownMenu, NmFloatingButton, NmSubmitBar } from '../src'

enableAutoUnmount(afterEach)

describe('DropdownMenu', () => {
  const items = [
    { name: 'sort', label: '排序', options: [{ label: '默认', value: 'default' }, { label: '最新', value: 'new' }] },
    { name: 'area', label: '地区', options: [{ label: '全部', value: 0 }], disabled: true }
  ]
  const create = () => mount(NmDropdownMenu, { props: { items, value: { sort: 'default', area: 0 } }, attachTo: document.body })

  it('opens one menu and requests the selected option without mutating value', async () => {
    const wrapper = create()
    const [sort, area] = wrapper.findAll('.nm-dropdown-menu__title')
    expect(sort!.text()).toContain('默认')
    await area!.trigger('click')
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
    await sort!.trigger('click')
    expect(sort!.attributes('aria-expanded')).toBe('true')
    await wrapper.findAll('[role="option"]')[1]!.trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([[{ sort: 'new', area: 0 }]])
    expect(wrapper.emitted('change')).toEqual([['sort', 'new']])
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
  })

  it('closes on Escape and on an outside press', async () => {
    const wrapper = create()
    const sort = wrapper.get('.nm-dropdown-menu__title')
    await sort.trigger('click')
    await wrapper.trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
    await sort.trigger('click')
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
  })
})

describe('FloatingButton', () => {
  async function drag(wrapper: ReturnType<typeof mount>, x: number, y: number) {
    await wrapper.trigger('pointerdown', { pointerId: 1, button: 0, clientX: 300, clientY: 300 })
    await wrapper.trigger('pointermove', { pointerId: 1, clientX: x, clientY: y })
    await wrapper.trigger('pointerup', { pointerId: 1, clientX: x, clientY: y })
    await wrapper.trigger('click')
  }

  it('clicks normally but not after being dragged', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 300, top: 300, right: 356, bottom: 356 } as DOMRect)
    const wrapper = mount(NmFloatingButton, { props: { label: '新建', draggable: true } })
    expect(wrapper.attributes('aria-label')).toBe('新建')
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
    await drag(wrapper, 250, 260)
    expect(wrapper.emitted('click')).toHaveLength(1)
    expect(wrapper.attributes('style')).toContain('translate(-50px, -40px)')
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(2)
  })

  it('stays inside the viewport and ignores drags unless draggable', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 300, top: 300, right: 356, bottom: 356 } as DOMRect)
    const wrapper = mount(NmFloatingButton, { props: { label: '新建', draggable: true } })
    await drag(wrapper, -900, 300)
    expect(wrapper.attributes('style')).toContain('translate(-300px, 0px)')
    const fixed = mount(NmFloatingButton, { props: { label: '新建' } })
    await drag(fixed, 100, 100)
    expect(fixed.attributes('style')).toContain('translate(0px, 0px)')
    expect(fixed.emitted('click')).toHaveLength(1)
  })
})

describe('SubmitBar', () => {
  it('formats the total and submits only when available', async () => {
    const wrapper = mount(NmSubmitBar, { props: { price: 1234.5, buttonText: '结算' } })
    expect(wrapper.text()).toContain('¥1234.50')
    const button = wrapper.get('button')
    await button.trigger('click')
    await wrapper.setProps({ disabled: true })
    await button.trigger('click')
    await wrapper.setProps({ disabled: false, loading: true })
    await button.trigger('click')
    expect(wrapper.emitted('submit')).toHaveLength(1)
  })

  it('rejects a non-finite price', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(() => mount(NmSubmitBar, { props: { price: Number.NaN } })).toThrow('[NmSubmitBar]')
  })
})
