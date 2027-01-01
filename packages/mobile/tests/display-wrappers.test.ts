import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { NmCascader, NmCollapse, NmProgress, NmSkeleton, NmSteps } from '../src'

enableAutoUnmount(afterEach)

describe('Progress', () => {
  it('clamps the percentage and exposes it to assistive technology', () => {
    const wrapper = mount(NmProgress, { props: { percentage: 140, label: '上传进度' } })
    const bar = wrapper.get('[role="progressbar"]')
    expect(bar.attributes('aria-valuenow')).toBe('100')
    expect(bar.attributes('aria-label')).toBe('上传进度')
  })

  it('rejects a non-finite percentage', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(() => mount(NmProgress, { props: { percentage: Number.NaN, label: '进度' } })).toThrow('[NmProgress]')
  })
})

describe('Steps', () => {
  it('marks the current step', () => {
    const items = [{ title: '下单' }, { title: '发货', description: '仓库处理中' }]
    const wrapper = mount(NmSteps, { props: { items, current: 2 } })
    expect(wrapper.text()).toContain('仓库处理中')
    const steps = wrapper.findAll('.n-step')
    expect(steps[0]!.attributes('aria-current')).toBeUndefined()
    expect(steps[1]!.attributes('aria-current')).toBe('step')
  })
})

describe('Collapse', () => {
  const items = [{ name: 'a', title: '配送' }, { name: 'b', title: '售后' }, { name: 'c', title: '停用', disabled: true }]
  const slots = { default: ({ name }: { name: string | number }) => h('p', `内容 ${name}`) }

  it('requests expansion without mutating value', async () => {
    const wrapper = mount(NmCollapse, { props: { items, value: ['a'] }, slots })
    const headers = wrapper.findAll('button')
    expect(headers.map(header => header.attributes('aria-expanded'))).toEqual(['true', 'false', 'false'])
    expect(wrapper.text()).toContain('内容 a')
    expect(wrapper.text()).not.toContain('内容 b')
    await headers[1]!.trigger('click')
    await headers[0]!.trigger('click')
    await headers[2]!.trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([[['a', 'b']], [[]]])
  })

  it('keeps a single panel open in accordion mode', async () => {
    const wrapper = mount(NmCollapse, { props: { items, value: ['a'], accordion: true }, slots })
    await wrapper.findAll('button')[1]!.trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([[['b']]])
  })
})

describe('Skeleton', () => {
  it('swaps placeholders for content when loading ends', async () => {
    const wrapper = mount(NmSkeleton, { props: { loading: true }, slots: { default: () => h('p', '真实内容') } })
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.text()).not.toContain('真实内容')
    await wrapper.setProps({ loading: false })
    expect(wrapper.text()).toBe('真实内容')
    expect(wrapper.find('.n-skeleton').exists()).toBe(false)
  })
})

describe('Cascader', () => {
  const options = [
    { label: '浙江', value: 'zj', children: [{ label: '杭州', value: 'hz' }, { label: '宁波', value: 'nb', disabled: true }] },
    { label: '上海', value: 'sh' }
  ]
  const option = (wrapper: ReturnType<typeof mount>, label: string) =>
    wrapper.findAll('[role="option"]').find(item => item.text() === label)!

  it('drills down and only updates value at a leaf', async () => {
    const wrapper = mount(NmCascader, { props: { options, value: [] } })
    await option(wrapper, '浙江').trigger('click')
    expect(wrapper.emitted('update:value')).toBeUndefined()
    await option(wrapper, '宁波').trigger('click')
    await option(wrapper, '杭州').trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([[['zj', 'hz']]])
    expect(wrapper.emitted('finish')![0]![0]).toEqual(['zj', 'hz'])
  })

  it('reopens at the selected level and allows going back', async () => {
    const wrapper = mount(NmCascader, { props: { options, value: ['zj', 'hz'] } })
    expect(option(wrapper, '杭州').attributes('aria-selected')).toBe('true')
    await wrapper.findAll('.nm-cascader__tab')[0]!.trigger('click')
    expect(option(wrapper, '浙江').attributes('aria-selected')).toBe('true')
    await option(wrapper, '上海').trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([[['sh']]])
  })

  describe('lazy loading', () => {
    const roots = [{ label: '浙江', value: 'zj' }, { label: '上海', value: 'sh' }, { label: '海外', value: 'hw', leaf: true }]
    const deferred = () => {
      let resolve!: (value: { label: string; value: string; leaf?: boolean }[]) => void
      let reject!: (error: unknown) => void
      const promise = new Promise<{ label: string; value: string; leaf?: boolean }[]>((ok, fail) => { resolve = ok; reject = fail })
      return { promise, resolve, reject }
    }

    it('loads children on demand, once, and skips declared leaves', async () => {
      const first = deferred()
      const load = vi.fn(() => first.promise)
      const wrapper = mount(NmCascader, { props: { options: roots, value: [], load } })
      await option(wrapper, '海外').trigger('click')
      expect(load).not.toHaveBeenCalled()
      await option(wrapper, '浙江').trigger('click')
      expect(wrapper.get('[role="listbox"]').attributes('aria-busy')).toBe('true')
      first.resolve([{ label: '杭州', value: 'hz', leaf: true }])
      await flushPromises()
      await option(wrapper, '杭州').trigger('click')
      expect(wrapper.emitted('update:value')).toEqual([[['hw']], [['zj', 'hz']]])
      await wrapper.findAll('.nm-cascader__tab')[0]!.trigger('click')
      await option(wrapper, '浙江').trigger('click')
      expect(load).toHaveBeenCalledTimes(1)
    })

    it('reports a failure and retries', async () => {
      const error = new Error('offline')
      const load = vi.fn().mockRejectedValueOnce(error).mockResolvedValue([{ label: '杭州', value: 'hz', leaf: true }])
      const wrapper = mount(NmCascader, { props: { options: roots, value: [], load } })
      await option(wrapper, '浙江').trigger('click')
      await flushPromises()
      expect(wrapper.get('[role="alert"]').text()).toContain('加载失败')
      expect(wrapper.emitted('loadError')![0]![0]).toBe(error)
      await wrapper.get('.nm-cascader__retry').trigger('click')
      await flushPromises()
      expect(option(wrapper, '杭州')).toBeDefined()
    })

    it('ignores a late result after the user moved on', async () => {
      const slow = deferred()
      const load = vi.fn((item: { value: string | number }) => item.value === 'zj'
        ? slow.promise : Promise.resolve([{ label: '浦东', value: 'pd', leaf: true }]))
      const wrapper = mount(NmCascader, { props: { options: roots, value: [], load } })
      await option(wrapper, '浙江').trigger('click')
      await wrapper.findAll('.nm-cascader__tab')[0]!.trigger('click')
      await option(wrapper, '上海').trigger('click')
      await flushPromises()
      slow.resolve([])
      await flushPromises()
      expect(wrapper.emitted('update:value')).toBeUndefined()
      expect(option(wrapper, '浦东')).toBeDefined()
    })

    it('treats an empty result as a leaf', async () => {
      const wrapper = mount(NmCascader, { props: { options: roots, value: [], load: () => Promise.resolve([]) } })
      await option(wrapper, '浙江').trigger('click')
      await flushPromises()
      expect(wrapper.emitted('update:value')).toEqual([[['zj']]])
    })

    it('loads along a preselected path', async () => {
      const load = vi.fn().mockResolvedValue([{ label: '杭州', value: 'hz', leaf: true }])
      const wrapper = mount(NmCascader, { props: { options: roots, value: ['zj', 'hz'], load } })
      await flushPromises()
      expect(option(wrapper, '杭州').attributes('aria-selected')).toBe('true')
    })
  })

  it('rejects a value that is not in the options', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(() => mount(NmCascader, { props: { options, value: ['zj', 'xx'] } })).toThrow('[NmCascader]')
  })
})
