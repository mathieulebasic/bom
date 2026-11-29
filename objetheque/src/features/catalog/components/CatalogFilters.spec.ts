import { it, describe, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import CatalogFilters from './CatalogFilters.vue'

function mountFilters(props = {}) {
  return mount(CatalogFilters, {
    props: {
      categories: ['Cuisine', 'Bricolage'],
      hasActiveFilters: true,
      search: 'searchTerm',
      selectedCategory: 'Cuisine',
      onlyAvailable: true,
      ...props,
    },
  })
}
describe('Catalog filters : Le bouton', async () => {
  it('devrait émettre un évènement reset', async () => {
    const wrapper = mountFilters()
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('reset')).toHaveLength(1)
  })
  it('les valeurs de catégories sont dans le select', async () => {
    const wrapper = mountFilters()
    const options = wrapper.findAll('select option')
    const optionValues = options.map((option) => option.element.textContent)
    expect(optionValues).toEqual(['Toutes les catégories', 'Cuisine', 'Bricolage'])
  })
})

describe('Catalog filters : Le bouton est disabled', async () => {
  it('devrait être disabled', async () => {
    const wrapper = mountFilters({ hasActiveFilters: false })
    const button = wrapper.find('button')
    expect(button.attributes('disabled')).toBeDefined()
  })
})
