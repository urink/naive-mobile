import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NmImagePreview } from '../src'

enableAutoUnmount(afterEach)
const global = { stubs: { teleport: true } }
const images = ['a.png', 'b.png', 'c.png']
async function create(props: Record<string, unknown> = {}) {
  const wrapper = mount(NmImagePreview, { props: { show: true, images, index: 0, ...props }, global })
  await flushPromises()
  return wrapper
}
type Wrapper = Awaited<ReturnType<typeof create>>
const stage = (wrapper: Wrapper) => wrapper.get('.nm-image-preview__stage')
const transform = (wrapper: Wrapper) => wrapper.get('img').attributes('style')
async function point(wrapper: Wrapper, type: string, pointerId: number, clientX: number, clientY = 100) {
  await stage(wrapper).trigger(type, { pointerId, button: 0, clientX, clientY })
}

describe('ImagePreview', () => {
  it('shows the controlled image and requests wrapped navigation', async () => {
    const wrapper = await create()
    expect(wrapper.get('img').attributes('src')).toBe('a.png')
    await wrapper.get('button[aria-label="上一张"]').trigger('click')
    expect(wrapper.emitted('update:index')).toEqual([[2]])
    await wrapper.setProps({ loop: false })
    expect(wrapper.get('button[aria-label="上一张"]').attributes('disabled')).toBeDefined()
  })

  it('swipes between images when not zoomed', async () => {
    const wrapper = await create()
    await point(wrapper, 'pointerdown', 1, 200)
    await point(wrapper, 'pointermove', 1, 100)
    await point(wrapper, 'pointerup', 1, 100)
    expect(wrapper.emitted('update:index')).toEqual([[1]])
  })

  it('zooms by button, pans instead of switching, and resets on image change', async () => {
    const wrapper = await create()
    await wrapper.get('button[aria-label="放大"]').trigger('click')
    expect(transform(wrapper)).toContain('scale(2)')
    await point(wrapper, 'pointerdown', 1, 200)
    await point(wrapper, 'pointermove', 1, 100)
    await point(wrapper, 'pointerup', 1, 100)
    expect(wrapper.emitted('update:index')).toBeUndefined()
    await wrapper.setProps({ index: 1 })
    expect(transform(wrapper)).toContain('scale(1)')
  })

  it('pinch zooms within limits', async () => {
    const wrapper = await create()
    await point(wrapper, 'pointerdown', 1, 100)
    await point(wrapper, 'pointerdown', 2, 200)
    await point(wrapper, 'pointermove', 2, 250)
    expect(transform(wrapper)).toContain('scale(1.5)')
    await point(wrapper, 'pointermove', 2, 900)
    expect(transform(wrapper)).toContain('scale(3)')
    await point(wrapper, 'pointerup', 2, 900)
    await point(wrapper, 'pointerup', 1, 100)
    expect(wrapper.emitted('update:index')).toBeUndefined()
  })

  it('requests close and rejects an out-of-range index', async () => {
    const wrapper = await create()
    await wrapper.get('button[aria-label="关闭"]').trigger('click')
    expect(wrapper.emitted('update:show')).toEqual([[false]])
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(() => mount(NmImagePreview, { props: { show: true, images, index: 3 }, global })).toThrow('[NmImagePreview]')
  })
})
