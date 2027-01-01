import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { NmDialogProvider, NmToastProvider, useNmDialog, useToast } from '../src'
import type { DialogApi, ToastApi } from '../src'

enableAutoUnmount(afterEach)
afterEach(() => { document.body.innerHTML = '' })

function withApi<T>(provider: typeof NmDialogProvider | typeof NmToastProvider, use: () => T) {
  let api!: T
  const Consumer = defineComponent({ setup() { api = use(); return () => null } })
  const wrapper = mount(provider, { slots: { default: () => h(Consumer) }, attachTo: document.body, global: { stubs: { transition: false } } })
  return { api, wrapper }
}
const dialogs = () => [...document.querySelectorAll('[role="dialog"]')]
async function press(action: 'confirm' | 'cancel') {
  await vi.waitFor(() => expect(document.querySelector(`[data-action="${action}"]`)).not.toBeNull())
  document.querySelector<HTMLButtonElement>(`[data-action="${action}"]`)!.click()
  await flushPromises()
}

describe('useNmDialog', () => {
  const create = () => withApi<DialogApi>(NmDialogProvider, useNmDialog)

  it('resolves true on confirm and false on cancel', async () => {
    const { api } = create()
    const confirmed = api.confirm({ title: '删除订单？' })
    await flushPromises()
    expect(dialogs()[0]!.textContent).toContain('删除订单？')
    await press('confirm')
    expect(await confirmed).toBe(true)
    await vi.waitFor(() => expect(dialogs()).toHaveLength(0))
    const cancelled = api.confirm('确定退出？')
    await press('cancel')
    expect(await cancelled).toBe(false)
  })

  it('shows queued dialogs one at a time and hides cancel for alert', async () => {
    const { api } = create()
    const first = api.alert('第一条')
    const second = api.confirm('第二条')
    await flushPromises()
    expect(dialogs()).toHaveLength(1)
    expect(document.querySelector('[data-action="cancel"]')).toBeNull()
    await press('confirm')
    await expect(first).resolves.toBeUndefined()
    await vi.waitFor(() => expect(dialogs()[0]?.textContent).toContain('第二条'))
    await press('confirm')
    expect(await second).toBe(true)
  })

  it('treats destroyAll and unmounting as cancellation', async () => {
    const { api, wrapper } = create()
    const pending = [api.confirm('一'), api.confirm('二')]
    api.destroyAll()
    expect(await Promise.all(pending)).toEqual([false, false])
    const last = api.confirm('三')
    wrapper.unmount()
    expect(await last).toBe(false)
    await expect(api.confirm('四')).rejects.toThrow('[NmDialogProvider]')
  })

  it('must be called inside the provider', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(() => mount(defineComponent({ setup() { useNmDialog(); return () => null } }))).toThrow('[useNmDialog]')
  })
})

describe('useToast info and warning', () => {
  it('creates toasts of the matching type', async () => {
    const { api } = withApi<ToastApi>(NmToastProvider, useToast)
    api.info('同步中')
    api.warning('余额不足')
    await flushPromises()
    await vi.waitFor(() => {
      expect(document.querySelector('.nm-toast--info')?.textContent).toContain('同步中')
      expect(document.querySelector('.nm-toast--warning')?.textContent).toContain('余额不足')
    })
  })
})
