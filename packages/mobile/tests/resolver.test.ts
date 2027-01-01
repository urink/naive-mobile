import { describe, expect, it } from 'vitest'
import * as library from '../src'
import { NaiveMobileResolver } from '../src/resolver'

describe('NaiveMobileResolver', () => {
  const resolver = NaiveMobileResolver()

  it('resolves every exported component to its own module', async () => {
    const names = Object.keys(library).filter(name => name.startsWith('Nm'))
    for (const name of names) {
      const result = resolver.resolve(name)
      expect(result, name).toEqual({
        name: 'default', from: `naive-mobile/components/${name.slice(2)}`, sideEffects: 'naive-mobile/style.css'
      })
      const module = await import(`../src/components/${name.slice(2)}.vue`)
      expect(module.default, name).toBe(library[name as keyof typeof library])
    }
  })

  it('leaves other names alone and can skip styles', () => {
    expect(resolver.resolve('NmNothing')).toBeUndefined()
    expect(resolver.resolve('NButton')).toBeUndefined()
    expect(NaiveMobileResolver({ importStyle: false }).resolve('NmButton')).toEqual({ name: 'default', from: 'naive-mobile/components/Button' })
  })
})
