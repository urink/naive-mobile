import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import NmPicker from '../src/components/Picker.vue'
import NmDatePicker from '../src/components/DatePicker.vue'

enableAutoUnmount(afterEach)
afterEach(() => { vi.useRealTimers() })

describe('Picker', () => {
  const columns = [
    { label: '城市', options: [{ label: '上海', value: 'sh' }, { label: '北京', value: 'bj' }, { label: '禁用', value: 'disabled', disabled: true }] },
    { label: '配送', options: [{ label: '标准', value: 1 }, { label: '快速', value: 2 }] }
  ]

  it('updates one column without mutating the controlled values', async () => {
    const value = ['sh', 1]
    const wrapper = mount(NmPicker, { props: { columns, value } })
    await wrapper.get('button[aria-label="北京"]').trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([[['bj', 1]]])
    expect(value).toEqual(['sh', 1])
    expect(wrapper.get('button[aria-label="上海"]').attributes('aria-selected')).toBe('true')
  })

  it('skips disabled options when navigating by keyboard', async () => {
    const wrapper = mount(NmPicker, { props: { columns, value: ['bj', 1] } })
    await wrapper.get('[role="listbox"][aria-label="城市"]').trigger('keydown', { key: 'End' })
    expect(wrapper.emitted('update:value')).toBeUndefined()
    await wrapper.get('[role="listbox"][aria-label="城市"]').trigger('keydown', { key: 'Home' })
    expect(wrapper.emitted('update:value')).toEqual([[['sh', 1]]])
    await wrapper.get('button[aria-label="禁用"]').trigger('click')
    expect(wrapper.emitted('update:value')).toHaveLength(1)
  })

  it('does not confirm empty or unavailable selections and allows cancellation', async () => {
    const wrapper = mount(NmPicker, { props: { columns: [{ label: '空列', options: [] }], value: [null] } })
    expect(wrapper.get('button[data-action="confirm"]').attributes('disabled')).toBeDefined()
    await wrapper.get('button[data-action="confirm"]').trigger('click')
    expect(wrapper.emitted('confirm')).toBeUndefined()
    await wrapper.get('button[data-action="cancel"]').trigger('click')
    expect(wrapper.emitted('cancel')).toEqual([[]])
    expect(wrapper.text()).toContain('暂无选项')
  })

  it('emits confirmed values only when all selections are available', async () => {
    const wrapper = mount(NmPicker, { props: { columns, value: ['sh', 2] } })
    await wrapper.get('button[data-action="confirm"]').trigger('click')
    expect(wrapper.emitted('confirm')).toEqual([[['sh', 2]]])
    expect(wrapper.emitted('update:value')).toBeUndefined()
  })

  it('keeps the highlight at the center while the options scroll past', async () => {
    vi.useFakeTimers()
    const wrapper = mount(NmPicker, { props: { columns, value: ['sh', 1] } })
    const list = wrapper.get('[role="listbox"][aria-label="城市"]')
    const center = () => list.findAll('.nm-picker__option--center').map(item => item.text())
    expect(center()).toEqual(['上海'])
    await list.trigger('wheel')
    list.element.scrollTop = 40
    await list.trigger('scroll')
    expect(center()).toEqual(['北京'])
    expect(wrapper.emitted('update:value')).toBeUndefined()
  })

  it('rolls to a newly selected value instead of jumping', async () => {
    const scrollTo = vi.fn()
    HTMLElement.prototype.scrollTo = scrollTo
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(220)
    const wrapper = mount(NmPicker, { props: { columns, value: ['sh', 1] } })
    expect(scrollTo).not.toHaveBeenCalled()
    await wrapper.setProps({ value: ['bj', 1] })
    await flushPromises()
    expect(scrollTo).toHaveBeenCalledWith({ top: 44, behavior: 'smooth' })
    delete (HTMLElement.prototype as Partial<HTMLElement>).scrollTo
  })

  it('commits a user scroll only after settling and clears pending timers on unmount', async () => {
    vi.useFakeTimers()
    const wrapper = mount(NmPicker, { props: { columns, value: ['sh', 1] } })
    const list = wrapper.get('[role="listbox"][aria-label="城市"]')
    await list.trigger('wheel')
    list.element.scrollTop = 44
    await list.trigger('scroll')
    await vi.advanceTimersByTimeAsync(119)
    expect(wrapper.emitted('update:value')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(1)
    expect(wrapper.emitted('update:value')).toEqual([[['bj', 1]]])
    await list.trigger('wheel')
    await list.trigger('scroll')
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('DatePicker', () => {
  it('clamps a leap day when changing the year', async () => {
    const wrapper = mount(NmDatePicker, { props: { value: '2024-02-29', min: '2023-01-01', max: '2024-12-31' } })
    await wrapper.get('button[aria-label="2023年"]').trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([['2023-02-28']])
    expect(wrapper.props('value')).toBe('2024-02-29')
  })

  it('clamps dependent days to the minimum boundary', async () => {
    const wrapper = mount(NmDatePicker, { props: { value: '2024-03-05', min: '2024-02-10', max: '2024-03-05' } })
    await wrapper.get('button[aria-label="2月"]').trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([['2024-02-10']])
  })

  it('does not emit an initial candidate until the user confirms it', async () => {
    const wrapper = mount(NmDatePicker, { props: {
      value: null, defaultDate: '2024-06-01', min: '2024-01-01', max: '2024-12-31'
    } })
    expect(wrapper.emitted('update:value')).toBeUndefined()
    await wrapper.get('button[data-action="confirm"]').trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([['2024-06-01']])
    expect(wrapper.emitted('confirm')).toEqual([['2024-06-01']])
  })
})
