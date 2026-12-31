import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import NmCalendar from '../src/components/Calendar.vue'

enableAutoUnmount(afterEach)

describe('Calendar', () => {
  it('selects a valid leap day and does not mutate its controlled value', async () => {
    const wrapper = mount(NmCalendar, { props: { value: null, month: '2024-02' } })
    await wrapper.get('button[data-date="2024-02-29"]').trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([['2024-02-29']])
    expect(wrapper.props('value')).toBeNull()
  })

  it('blocks unavailable days and constrains month navigation', async () => {
    const wrapper = mount(NmCalendar, { props: {
      value: null, month: '2024-02', min: '2024-02-10', max: '2024-02-20',
      disabledDate: date => date === '2024-02-15'
    } })
    for (const date of ['2024-02-09', '2024-02-15', '2024-02-21']) {
      const button = wrapper.get(`button[data-date="${date}"]`)
      expect(button.attributes('disabled')).toBeDefined()
      await button.trigger('click')
    }
    expect(wrapper.emitted('update:value')).toBeUndefined()
    expect(wrapper.get('button[aria-label="上个月"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('button[aria-label="下个月"]').attributes('disabled')).toBeDefined()
  })

  it('emits a complete ordered range only after two selections', async () => {
    const wrapper = mount(NmCalendar, { props: { value: null, mode: 'range', month: '2024-02' } })
    await wrapper.get('button[data-date="2024-02-20"]').trigger('click')
    expect(wrapper.emitted('update:value')).toBeUndefined()
    await wrapper.get('button[data-date="2024-02-10"]').trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([[['2024-02-10', '2024-02-20']]])
  })

  it('reports a blocked date inside a range without committing it', async () => {
    const wrapper = mount(NmCalendar, { props: {
      value: null, mode: 'range', month: '2024-02',
      disabledDate: date => date === '2024-02-15'
    } })
    await wrapper.get('button[data-date="2024-02-10"]').trigger('click')
    await wrapper.get('button[data-date="2024-02-20"]').trigger('click')
    expect(wrapper.emitted('update:value')).toBeUndefined()
    expect(wrapper.get('[role="alert"]').text()).toContain('不可选日期')
    expect(wrapper.emitted('invalid')).toHaveLength(1)
  })

  it('moves focus by keyboard without selecting until Enter', async () => {
    const wrapper = mount(NmCalendar, { props: { value: '2024-02-28', month: '2024-02' }, attachTo: document.body })
    await wrapper.get('button[data-date="2024-02-28"]').trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement?.getAttribute('data-date')).toBe('2024-02-29')
    expect(wrapper.emitted('update:value')).toBeUndefined()
    await wrapper.get('button[data-date="2024-02-29"]').trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:value')).toEqual([['2024-02-29']])
  })

  it('ignores keyboard navigation beyond the earliest supported date', async () => {
    const wrapper = mount(NmCalendar, { props: {
      value: '0001-01-02', month: '0001-01', min: '0001-01-01', max: '0001-01-31'
    } })
    await wrapper.get('button[data-date="0001-01-02"]').trigger('keydown', { key: 'ArrowUp' })
    expect(wrapper.emitted('update:month')).toBeUndefined()
    expect(wrapper.emitted('update:value')).toBeUndefined()
  })
})
