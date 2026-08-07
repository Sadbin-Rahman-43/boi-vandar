/**
 * Zustand search store — query/filters/sort/page for the Catalog page.
 * Note: Catalog.jsx currently drives its state via useSearchParams (URL)
 * directly for shareable/bookmarkable filtered links; this store is kept
 * available per spec §6 for components that want in-memory search state
 * without touching the URL (e.g. a future search-as-you-type widget).
 */
import { create } from 'zustand'

export const useSearchStore = create((set) => ({
  query: '',
  filters: { category: '', minPrice: '', maxPrice: '' },
  sortBy: 'newest',
  page: 1,

  /** @param {string} query */
  setQuery: (query) => set({ query }),

  /** @param {object} filters - merged into existing filters */
  setFilters: (filters) => set((state) => ({ filters: { ...state.filters, ...filters } })),

  /** @param {string} sortBy */
  setSort: (sortBy) => set({ sortBy }),

  /** @param {number} page */
  setPage: (page) => set({ page }),
}))
