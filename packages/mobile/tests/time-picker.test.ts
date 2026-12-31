import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { NmPicker, NmTimePicker } from '../src'

enableAutoUnmount(afterEach)
const columns = (wrapper: ReturnType<typeof mount>) => wrapper.getComponent(NmPicker).props('columns')

describe('TimePicker', () => {
  it('limits options to min/max and clamps a changed hour', async () => {
    const wrapper = mount(NmTimePicker, { props: { value: '10:50', min: '09:30', max: '11:15' } })
    expect(columns(wrapper).map(column => column.options.length)).toEqual([3, 60])
    wrapper.getComponent(NmPicker).vm.$emit('update:value', [11, 50])
    wrapper.getComponent(NmPicker).vm.$emit('update:value', [9, 0])
    expect(wrapper.emitted('update:value')).toEqual([['11:15'], ['09:30']])
  })

  it('supports seconds', () => {
    const wrapper = mount(NmTimePicker, { props: { value: '08:05:09', showSeconds: true } })
    expect(columns(wrapper).map(column => column.label)).toEqual(['时', '分', '秒'])
    expect(wrapper.getComponent(NmPicker).props('value')).toEqual([8, 5, 9])
  })

  it('commits the displayed default when confirming an empty value', async () => {
    const wrapper = mount(NmTimePicker, { props: { value: null, defaultTime: '12:30' } })
    await wrapper.get('[data-action="confirm"]').trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([['12:30']])
    expect(wrapper.emitted('confirm')).toEqual([['12:30']])
  })

  it.each([
    { value: '24:00' },
    { value: '9:00' },
    { value: '08:00', min: '09:00' },
    { value: null, min: '10:00', max: '09:00' }
  ])('rejects invalid time configuration %j', props => {
    expect(() => mount(NmTimePicker, { props })).toThrow('[NmTimePicker]')
  })
})
