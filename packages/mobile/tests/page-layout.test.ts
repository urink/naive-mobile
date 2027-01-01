import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { NmIndexBar, NmNoticeBar, NmSticky } from '../src'

enableAutoUnmount(afterEach)

describe('Sticky', () => {
  it('reports when it becomes stuck and released', async () => {
    let top = 100
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return { top: this.classList.contains('nm-sticky') ? top : 0 } as DOMRect
    })
    const wrapper = mount(NmSticky, { props: { offsetTop: 44 }, attachTo: document.body })
    expect(wrapper.attributes('style')).toContain('top: 44px')
    top = 44
    window.dispatchEvent(new Event('scroll'))
    window.dispatchEvent(new Event('scroll'))
    top = 90
    window.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(wrapper.emitted('change')).toEqual([[true], [false]])
  })
  it('measures against the nearest scrolling parent by default', async () => {
    let top = 500
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return { top: this.classList.contains('nm-sticky') ? top : 300 } as DOMRect
    })
    const container = document.body.appendChild(document.createElement('div'))
    container.style.overflowY = 'auto'
    const wrapper = mount(NmSticky, { attachTo: container })
    top = 300
    container.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(wrapper.emitted('change')).toEqual([[true]])
    wrapper.unmount()
    container.remove()
  })
})

describe('IndexBar', () => {
  const slots = { default: ({ index }: { index: string }) => h('p', `${index} 组内容`) }

  it('scrolls to a section from the side index and reports the change', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
      return Number(this.dataset.position ?? 0) * 200
    })
    const wrapper = mount(NmIndexBar, { props: { indexes: ['A', 'B', 'C'] }, slots })
    const scroller = wrapper.get('.nm-index-bar__scroller')
    await wrapper.get('button[aria-label="跳到 C"]').trigger('click')
    expect((scroller.element as HTMLElement).scrollTop).toBe(400)
    expect(wrapper.emitted('change')).toEqual([['C']])
    expect(wrapper.get('button[aria-label="跳到 C"]').attributes('aria-current')).toBe('true')
    ;(scroller.element as HTMLElement).scrollTop = 210
    await scroller.trigger('scroll')
    expect(wrapper.emitted('change')![1]).toEqual(['B'])
  })

  it('captures the pointer only after a drag, so taps still reach the index keys', async () => {
    const capture = vi.fn()
    HTMLElement.prototype.setPointerCapture = capture
    const wrapper = mount(NmIndexBar, { props: { indexes: ['A', 'B'] }, slots })
    const nav = wrapper.get('.nm-index-bar__nav')
    await nav.trigger('pointerdown', { pointerId: 1, clientX: 10, clientY: 100 })
    await nav.trigger('pointermove', { pointerId: 1, clientX: 10, clientY: 102 })
    expect(capture).not.toHaveBeenCalled()
    await nav.trigger('pointermove', { pointerId: 1, clientX: 10, clientY: 140 })
    expect(capture).toHaveBeenCalledWith(1)
    delete (HTMLElement.prototype as Partial<HTMLElement>).setPointerCapture
  })

  it('keeps the tapped index when its section cannot scroll to the top', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
      return Number(this.dataset.position ?? 0) * 200
    })
    const wrapper = mount(NmIndexBar, { props: { indexes: ['A', 'B', 'C'] }, slots })
    const scroller = wrapper.get('.nm-index-bar__scroller')
    let top = 0
    Object.defineProperty(scroller.element, 'scrollTop', { get: () => top, set: (value: number) => { top = Math.min(value, 250) } })
    await wrapper.get('button[aria-label="跳到 C"]').trigger('click')
    await scroller.trigger('scroll')
    expect(wrapper.emitted('change')).toEqual([['C']])
    top = 0
    await scroller.trigger('scroll')
    expect(wrapper.emitted('change')![1]).toEqual(['A'])
  })

  it('rejects duplicate indexes', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(() => mount(NmIndexBar, { props: { indexes: ['A', 'A'] }, slots })).toThrow('[NmIndexBar]')
  })
})

describe('NoticeBar', () => {
  it('shows text and requests close without hiding itself', async () => {
    const wrapper = mount(NmNoticeBar, { props: { text: '系统维护', closable: true } })
    expect(wrapper.get('[role="status"]').text()).toContain('系统维护')
    await wrapper.get('button[aria-label="关闭通知"]').trigger('click')
    expect(wrapper.emitted('update:show')).toEqual([[false]])
    expect(wrapper.find('.nm-notice-bar').exists()).toBe(true)
    await wrapper.setProps({ show: false })
    expect(wrapper.find('.nm-notice-bar').exists()).toBe(false)
  })

  it('measures without the marquee padding when the text changes', async () => {
    let width = 500
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(200)
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return width + (this.classList.contains('nm-notice-bar__text--moving') ? 200 : 0)
    })
    const wrapper = mount(NmNoticeBar, { props: { text: '很长的通知', scrollable: true } })
    await flushPromises()
    width = 100
    await wrapper.setProps({ text: '短' })
    await flushPromises()
    expect(wrapper.find('.nm-notice-bar__text--moving').exists()).toBe(false)
  })

  it('scrolls only text that overflows', async () => {
    let width = 100
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(200)
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(() => width)
    const wrapper = mount(NmNoticeBar, { props: { text: '短', scrollable: true } })
    await nextTick()
    expect(wrapper.find('.nm-notice-bar__text--moving').exists()).toBe(false)
    width = 500
    await wrapper.setProps({ text: '很长的通知' })
    await flushPromises()
    expect(wrapper.find('.nm-notice-bar__text--moving').exists()).toBe(true)
  })
})
