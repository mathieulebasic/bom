import { it, describe, expect, vi, beforeEach, afterEach } from 'vitest'
import { useDebouncedRef } from './useDebouncedRef'
import { nextTick, ref, effectScope, type EffectScope } from 'vue'

const scopes: EffectScope[] = []
beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  scopes.forEach((scope) => scope.stop())
  scopes.length = 0
  vi.useRealTimers()
})

function setup(initialValue: string, delay: number = 300) {
  const debounced = ref('')
  const scope = effectScope()
  scopes.push(scope)
  const debouncedRef = scope.run(() => useDebouncedRef(initialValue, debounced, delay))!
  return { debounced, scope, ...debouncedRef }
}

describe('useDebouncedRef', () => {
  it('valeur cible est mise à jour juste après le délai', async () => {
    const { value, debounced } = setup('', 300)

    value.value = 'newSearch'
    await nextTick()
    expect(debounced.value).toBe('')
    vi.advanceTimersByTime(299)
    expect(debounced.value).toBe('')
    vi.advanceTimersByTime(1)
    expect(debounced.value).toBe('newSearch')
  })
  it("plusieurs frappes rapides ne déclenchent qu'une seule mise à jour", async () => {
    const { value, debounced } = setup('', 300)

    value.value = 'a'
    await nextTick()
    value.value = 'ab'
    await nextTick()
    value.value = 'abc'
    await nextTick()
    expect(debounced.value).toBe('')
    vi.advanceTimersByTime(300)
    expect(debounced.value).toBe('abc')
  })

  it("setNow applique immédiatement et annule l'attente", async () => {
    const { value, setNow, debounced } = setup('', 300)
    value.value = 'onHoldSearch'
    await nextTick()
    expect(debounced.value).toBe('')
    setNow('setNowSearch')
    await nextTick()
    expect(debounced.value).toBe('setNowSearch')
    vi.advanceTimersByTime(300)
    expect(debounced.value).toBe('setNowSearch')
  })

  it('changer la valeur cible met à jour la valeur brouillon', async () => {
    const { value, debounced } = setup('', 300)
    debounced.value = 'newValue'
    await nextTick()
    expect(value.value).toBe('newValue')
  })

  it('stop annule les mises à jour en attente', async () => {
    const { value, debounced, scope } = setup('', 300)

    value.value = 'onHoldSearch'
    await nextTick()
    expect(debounced.value).toBe('')
    scope.stop()
    vi.advanceTimersByTime(300)
    expect(debounced.value).toBe('')
  })
})
