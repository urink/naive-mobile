import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import type { DOMWrapper } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import NmUpload from '../src/components/Upload.vue'
import type { MobileUploadFile, UploadRequestContext, UploadResult } from '../src'

enableAutoUnmount(afterEach)
afterEach(() => { vi.unstubAllGlobals() })

function createUpload(props: Partial<InstanceType<typeof NmUpload>['$props']>) {
  const files = ref<MobileUploadFile[]>([])
  const wrapper = mount(defineComponent({
    setup: () => () => h(NmUpload, { ...props, fileList: files.value, 'onUpdate:fileList': (next: MobileUploadFile[]) => { files.value = next } })
  }))
  return { wrapper, files, upload: wrapper.getComponent(NmUpload) }
}
async function choose(input: Pick<DOMWrapper<HTMLInputElement>, 'element' | 'trigger'>, files: File[]) {
  Object.defineProperty(input.element, 'files', { configurable: true, value: files })
  await input.trigger('change')
  await flushPromises()
}

describe('Upload', () => {
  it('accepts the exact byte limit and rejects oversized or unsupported files', async () => {
    const { wrapper, files, upload } = createUpload({ accept: '.txt', maxSize: 4, request: async () => ({ url: '/file' }) })
    await choose(wrapper.get<HTMLInputElement>('input[type="file"]'), [
      new File(['1234'], 'valid.txt', { type: 'text/plain' }),
      new File(['12345'], 'large.txt', { type: 'text/plain' }),
      new File(['1'], 'image.png', { type: 'image/png' })
    ])
    expect(files.value.map(file => file.name)).toEqual(['valid.txt'])
    expect(files.value[0]?.status).toBe('finished')
    expect(upload.emitted('invalid')).toHaveLength(2)
    expect(wrapper.get('[role="alert"]').text()).toContain('类型')
  })

  it('reserves batch capacity instead of silently dropping excess files', async () => {
    const { wrapper, files, upload } = createUpload({ max: 1, request: async () => undefined })
    await choose(wrapper.get<HTMLInputElement>('input[type="file"]'), [new File(['1'], 'first.txt'), new File(['2'], 'second.txt')])
    expect(files.value).toHaveLength(1)
    expect(files.value[0]?.name).toBe('first.txt')
    expect(upload.emitted('invalid')).toHaveLength(1)
    expect(wrapper.get('[role="alert"]').text()).toContain('最多')
  })

  it('surfaces missing transport configuration without issuing a request', () => {
    const { wrapper } = createUpload({})
    expect(wrapper.get('[role="alert"]').text()).toContain('配置')
    expect(wrapper.get('button[aria-label="选择文件"]').attributes('disabled')).toBeDefined()
  })

  it('rejects a JavaScript callback that does not return a Promise', async () => {
    const invalidRequest = () => undefined
    // @ts-expect-error Check runtime protection for an invalid JavaScript consumer.
    const { wrapper, files } = createUpload({ request: invalidRequest })
    await choose(wrapper.get<HTMLInputElement>('input[type="file"]'), [new File(['1'], 'invalid.txt')])
    expect(files.value[0]?.status).toBe('error')
    expect(wrapper.get('[role="alert"]').text()).toContain('Promise')
  })

  it('shows request errors and permits an explicit retry', async () => {
    let attempts = 0
    const { wrapper, files, upload } = createUpload({ request: async () => {
      if (++attempts === 1) throw new Error('模拟网络失败')
      return { url: '/success' }
    } })
    await choose(wrapper.get<HTMLInputElement>('input[type="file"]'), [new File(['1'], 'retry.txt')])
    expect(files.value[0]?.status).toBe('error')
    expect(wrapper.get('[role="alert"]').text()).toContain('模拟网络失败')
    await wrapper.get('button[aria-label="重新上传 retry.txt"]').trigger('click')
    await flushPromises()
    expect(files.value[0]?.status).toBe('finished')
    expect(files.value[0]?.url).toBe('/success')
    expect(attempts).toBe(2)
    expect(upload.emitted('error')).toHaveLength(1)
  })

  it('does not implicitly retry a failed file when another file is selected', async () => {
    const attempts = new Map<string, number>()
    const { wrapper, files } = createUpload({ request: async file => {
      attempts.set(file.name, (attempts.get(file.name) ?? 0) + 1)
      if (file.name === 'failed.txt') throw new Error('上传失败')
    } })
    const input = wrapper.get<HTMLInputElement>('input[type="file"]')
    await choose(input, [new File(['1'], 'failed.txt')])
    await choose(input, [new File(['2'], 'new.txt')])
    expect(attempts.get('failed.txt')).toBe(1)
    expect(attempts.get('new.txt')).toBe(1)
    expect(files.value.find(file => file.name === 'failed.txt')?.status).toBe('error')
  })

  it('keeps client identifiers and names when a response contains extra metadata', async () => {
    const { wrapper, files } = createUpload({ request: async () => ({ id: 'server-id', name: 'server-name', url: '/file' }) })
    await choose(wrapper.get<HTMLInputElement>('input[type="file"]'), [new File(['1'], 'original.txt')])
    expect(files.value[0]?.id).not.toBe('server-id')
    expect(files.value[0]?.name).toBe('original.txt')
    expect(files.value[0]?.url).toBe('/file')
  })

  it('cancels an owned request and ignores its late result', async () => {
    let context!: UploadRequestContext
    let complete!: (result: UploadResult) => void
    const { wrapper, files, upload } = createUpload({ request: (_file, next) => {
      context = next
      return new Promise<UploadResult>(resolve => { complete = resolve })
    } })
    await choose(wrapper.get<HTMLInputElement>('input[type="file"]'), [new File(['1'], 'cancel.txt')])
    await wrapper.get('button[aria-label="取消上传 cancel.txt"]').trigger('click')
    expect(context.signal.aborted).toBe(true)
    expect(files.value[0]?.status).toBe('pending')
    context.onProgress(90)
    complete({ url: '/late' })
    await flushPromises()
    expect(files.value[0]?.status).toBe('pending')
    expect(files.value[0]?.url).not.toBe('/late')
    expect(upload.emitted('finish')).toBeUndefined()
  })

  it('merges concurrent progress updates and aborts requests on removal or unmount', async () => {
    const contexts = new Map<string, UploadRequestContext>()
    const { wrapper, files } = createUpload({ request: (file, context) => {
      contexts.set(file.name, context)
      return new Promise(() => {})
    } })
    await choose(wrapper.get<HTMLInputElement>('input[type="file"]'), [new File(['1'], 'a.txt'), new File(['2'], 'b.txt')])
    contexts.get('a.txt')!.onProgress(30)
    contexts.get('b.txt')!.onProgress(50)
    await flushPromises()
    expect(files.value.map(file => file.percentage)).toEqual([30, 50])
    await wrapper.get('button[aria-label="删除文件 a.txt"]').trigger('click')
    expect(contexts.get('a.txt')?.signal.aborted).toBe(true)
    expect(files.value.map(file => file.name)).toEqual(['b.txt'])
    wrapper.unmount()
    expect(contexts.get('b.txt')?.signal.aborted).toBe(true)
  })

  it('revokes owned image previews on removal and unmount', async () => {
    const original = URL
    const revoke = vi.fn()
    class TestURL extends original {
      static createObjectURL = vi.fn(() => 'blob:fixture')
      static revokeObjectURL = revoke
    }
    vi.stubGlobal('URL', TestURL)
    const { wrapper } = createUpload({ autoUpload: false })
    await choose(wrapper.get<HTMLInputElement>('input[type="file"]'), [new File(['image'], 'photo.png', { type: 'image/png' })])
    expect(TestURL.createObjectURL).toHaveBeenCalledTimes(1)
    await wrapper.get('button[aria-label="删除文件 photo.png"]').trigger('click')
    await flushPromises()
    expect(revoke).toHaveBeenCalledTimes(1)
    await choose(wrapper.get<HTMLInputElement>('input[type="file"]'), [new File(['image'], 'another.png', { type: 'image/png' })])
    wrapper.unmount()
    expect(revoke).toHaveBeenCalledTimes(2)
  })

  it.each([199, 200, 299, 300])('uses HTTP success boundaries for status %i', async status => {
    const requests: FakeXHR[] = []
    class FakeXHR {
      status = 0
      withCredentials = false
      upload: { onprogress: ((event: ProgressEvent) => void) | null } = { onprogress: null }
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      onabort: (() => void) | null = null
      constructor() { requests.push(this) }
      open() {}
      setRequestHeader() {}
      send() {}
      abort() { this.onabort?.() }
    }
    vi.stubGlobal('XMLHttpRequest', FakeXHR)
    const { wrapper, files } = createUpload({ action: '/upload' })
    await choose(wrapper.get<HTMLInputElement>('input[type="file"]'), [new File(['1'], 'http.txt')])
    const xhr = requests[0]!
    xhr.status = status
    xhr.onload?.()
    await flushPromises()
    expect(files.value[0]?.status).toBe(status >= 200 && status < 300 ? 'finished' : 'error')
    if (status < 200 || status >= 300) expect(wrapper.get('[role="alert"]').text()).toContain(`HTTP ${status}`)
  })
})
