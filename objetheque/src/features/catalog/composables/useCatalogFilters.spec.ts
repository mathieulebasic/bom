import { it, describe, expect, vi, beforeEach, afterEach, onTestFinished } from 'vitest'
import { useCatalogFilters } from './useCatalogFilters'
import { ref, nextTick, effectScope } from 'vue'
import { ALL_CATEGORIES } from '../catalogFilters'
import type { Item } from '../types'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const defaultItems = [
  { id: '1', name: 'Perceuse', category: 'Bricolage', available: true },
  { id: '2', name: 'Appareil à raclette', category: 'Cuisine', available: false },
  { id: '3', name: 'Tente', category: 'Plein air', available: true },
  { id: '4', name: 'Chaussure de randonnées', category: 'Plein air', available: true },
]
function setup(
  query: { category?: string; search?: string; onlyAvailable?: string },
  items: Item[] = defaultItems,
) {
  const itemsRef = ref<Item[]>(items)

  const rawCategory = ref<string | undefined>(query.category)
  const rawSearch = ref<string | undefined>(query.search)
  const rawOnlyAvailable = ref<string | undefined>(query.onlyAvailable)

  const scope = effectScope()
  const filters = scope.run(() =>
    useCatalogFilters(itemsRef, rawCategory, rawSearch, rawOnlyAvailable),
  )!

  onTestFinished(() => scope.stop())
  return { itemsRef, rawCategory, rawSearch, rawOnlyAvailable, ...filters }
}
describe('useCatalogFilters : catégorie', () => {
  it("ignore une catégorie inconnue dans l'URL", () => {
    const { selectedCategory, visibleItems } = setup({ category: 'Nimportequoi' })
    expect(selectedCategory.value).toBe(ALL_CATEGORIES)
    expect(visibleItems.value).toHaveLength(4)
  })

  it('filtre les objets sur une catégorie connue', () => {
    const { selectedCategory, visibleItems } = setup({ category: 'Bricolage' })
    expect(selectedCategory.value).toBe('Bricolage')
    expect(visibleItems.value).toHaveLength(1)
  })

  it('choisir toutes supprime le paramètre brut de la catégorie', () => {
    const { selectedCategory, rawCategory } = setup({ category: 'Bricolage' })
    selectedCategory.value = ALL_CATEGORIES
    expect(rawCategory.value).toBeUndefined()
  })

  it('filtre les objets disponibles uniquement', () => {
    const { visibleItems } = setup({ onlyAvailable: 'true' })
    expect(visibleItems.value).toHaveLength(3)
  })

  it('la fonction resetActiveFilters remet tous les filtres à zero', () => {
    const {
      rawOnlyAvailable,
      rawCategory,
      rawSearch,
      selectedCategory,
      search,
      onlyAvailable,
      hasActiveFilters,
      resetActiveFilters,
    } = setup({ category: 'Bricolage', search: 'Perceuse', onlyAvailable: 'true' })

    resetActiveFilters()
    expect(rawOnlyAvailable.value).toBeUndefined()
    expect(rawCategory.value).toBeUndefined()
    expect(rawSearch.value).toBe('')
    expect(selectedCategory.value).toBe(ALL_CATEGORIES)
    expect(search.value).toBe('')
    expect(onlyAvailable.value).toBe(false)
    expect(hasActiveFilters.value).toBe(false)
  })

  it('hasActiveFilters retourne true lorsque deux filtres sont actifs', () => {
    const { hasActiveFilters } = setup({ category: 'Bricolage', search: 'Perceuse' })
    expect(hasActiveFilters.value).toBe(true)
  })

  it("hasActiveFilters retourne false lorsque aucun filtre n'est actif", () => {
    const { hasActiveFilters } = setup({})
    expect(hasActiveFilters.value).toBe(false)
  })

  it('search change lorsque rawSearch change', async () => {
    const { rawSearch, search } = setup({ search: 'Perceuse' })
    rawSearch.value = 'Tournevis'
    await nextTick()
    expect(search.value).toBe('Tournevis')
  })

  it('la recherche rawSearch ignore la casse', () => {
    const { visibleItems } = setup({ search: 'PERceuse' })
    expect(visibleItems.value).toHaveLength(1)
  })

  it('les filtres se combinent', async () => {
    const { visibleItems } = setup({ search: 'te', onlyAvailable: 'true' })
    expect(visibleItems.value).toHaveLength(1)
  })

  it('une valeur autre que true sur onlyAvailable ne filtre pas', async () => {
    const { visibleItems } = setup({ onlyAvailable: 'oui' })
    expect(visibleItems.value).toHaveLength(4)
  })
  it('les catégories sont dédupliquées', () => {
    const { categories } = setup({})
    expect(categories.value).toHaveLength(3)
  })
})

describe('useCatalogFilters : recherche', () => {
  it('la recherche saisie est modifiée 300 ms après la saisie', async () => {
    const { search, visibleItems } = setup({ search: undefined })
    search.value = 'Perceuse'
    await nextTick()
    vi.advanceTimersByTime(299)
    expect(visibleItems.value).toHaveLength(4)
    vi.advanceTimersByTime(1)
    expect(visibleItems.value).toHaveLength(1)
  })
})

describe("une liste vide d'objets est passé et ne fait pas bugger le composable", () => {
  it('ne plante pas', () => {
    expect(() => setup({}, [])).not.toThrow()
  })
  it("retourne une liste vide d'objets et de catégories", () => {
    const { visibleItems, categories } = setup({}, [])
    expect(visibleItems.value).toHaveLength(0)
    expect(categories.value).toHaveLength(0)
  })
  it('retourne ALL_CATEGORIES même si une catégorie est présente', () => {
    const { selectedCategory } = setup({ category: 'Cuisine' }, [])
    expect(selectedCategory.value).toBe(ALL_CATEGORIES)
  })
})
