import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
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

  describe('swiping', () => {
    async function drag(wrapper: ReturnType<typeof mount>, dx: number, dy = 0) {
      const body = wrapper.get('.nm-calendar__body')
      await body.trigger('pointerdown', { pointerId: 1, button: 0, clientX: 200, clientY: 100 })
      await body.trigger('pointermove', { pointerId: 1, clientX: 200 + dx, clientY: 100 + dy })
      await body.trigger('pointerup', { pointerId: 1, clientX: 200 + dx, clientY: 100 + dy })
    }

    it('changes month on a horizontal swipe without selecting a day', async () => {
      const wrapper = mount(NmCalendar, { props: { value: null, month: '2024-02' } })
      await drag(wrapper, -80)
      await wrapper.get('button[data-date="2024-02-10"]').trigger('click')
      await drag(wrapper, 80)
      expect(wrapper.emitted('update:month')).toEqual([['2024-03'], ['2024-01']])
      expect(wrapper.emitted('update:value')).toBeUndefined()
    })

    it('ignores short, vertical, disabled and out-of-bounds swipes', async () => {
      const wrapper = mount(NmCalendar, { props: { value: null, month: '2024-02', min: '2024-02-01', max: '2024-03-31' } })
      await drag(wrapper, -20)
      await drag(wrapper, -80, 120)
      await drag(wrapper, 80)
      await wrapper.setProps({ disabled: true })
      await drag(wrapper, -80)
      expect(wrapper.emitted('update:month')).toBeUndefined()
    })
  })

  describe('switch modes', () => {
    const heading = (wrapper: ReturnType<typeof mount>) => wrapper.get('.nm-calendar__month').text()

    it('adds year buttons only in year-month mode and clamps them to the range', async () => {
      const wrapper = mount(NmCalendar, { props: { value: null, month: '2024-05', max: '2024-12-31' } })
      expect(wrapper.find('button[aria-label="下一年"]').exists()).toBe(false)
      await wrapper.setProps({ switchMode: 'year-month' })
      await wrapper.get('button[aria-label="上一年"]').trigger('click')
      await wrapper.get('button[aria-label="下一年"]').trigger('click')
      expect(wrapper.emitted('update:month')).toEqual([['2023-05'], ['2024-12']])
    })

    it('lays out every month without navigation in none mode', async () => {
      const wrapper = mount(NmCalendar, { props: { value: null, switchMode: 'none', min: '2024-01-15', max: '2024-03-10' } })
      expect(wrapper.findAll('[role="rowgroup"]')).toHaveLength(3)
      expect(wrapper.find('button[aria-label="下个月"]').exists()).toBe(false)
      await wrapper.get('button[data-date="2024-03-10"]').trigger('click')
      expect(wrapper.emitted('update:value')).toEqual([['2024-03-10']])
      expect(wrapper.findAll('button[tabindex="0"]')).toHaveLength(1)
    })

    it('defaults the flat range to six months ahead, widened to include the value', () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(2024, 0, 20))
      const wrapper = mount(NmCalendar, { props: { value: null, switchMode: 'none' } })
      expect(wrapper.findAll('[role="rowgroup"]')).toHaveLength(7)
      expect(wrapper.get('button[data-date="2024-01-19"]').attributes('disabled')).toBeDefined()
      const earlier = mount(NmCalendar, { props: { value: '2023-11-05', switchMode: 'none' } })
      expect(earlier.get('button[data-date="2023-11-05"]').attributes('disabled')).toBeUndefined()
      vi.useRealTimers()
    })

    it('keeps the requested month when it cannot scroll to the top', async () => {
      vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
        return this.dataset.month ? (Number(this.dataset.month.slice(5)) - 1) * 300 : 0
      })
      const wrapper = mount(NmCalendar, { props: { value: null, switchMode: 'none', month: '2024-01', min: '2024-01-01', max: '2024-03-31' } })
      const scroller = wrapper.get('.nm-calendar__viewport')
      let top = 0
      Object.defineProperty(scroller.element, 'scrollTop', { get: () => top, set: (value: number) => { top = Math.min(value, 450) } })
      await wrapper.setProps({ month: '2024-03' })
      await flushPromises()
      await scroller.trigger('scroll')
      expect(heading(wrapper)).toBe('2024年3月')
      expect(wrapper.emitted('update:month')).toBeUndefined()
    })

    it('opens at the selected month and reports the month scrolled into view', async () => {
      vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
        return this.dataset.month ? (Number(this.dataset.month.slice(5)) - 1) * 300 : 0
      })
      const wrapper = mount(NmCalendar, { props: { value: '2024-03-05', switchMode: 'none', min: '2024-01-01', max: '2024-06-30' } })
      await flushPromises()
      const scroller = wrapper.get('.nm-calendar__viewport')
      expect(scroller.element.scrollTop).toBe(600)
      expect(heading(wrapper)).toBe('2024年3月')
      scroller.element.scrollTop = 1210
      await scroller.trigger('scroll')
      expect(heading(wrapper)).toBe('2024年5月')
      expect(wrapper.emitted('update:month')).toEqual([['2024-05']])
      await wrapper.setProps({ value: '2024-04-08' })
      await flushPromises()
      expect(scroller.element.scrollTop).toBe(1210)
    })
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
