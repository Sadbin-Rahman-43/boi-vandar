/**
 * Zustand cart store — syncs with the backend cart (/api/cart*) rather
 * than persisting locally, since cart contents are per-user server state.
 */
import { create } from 'zustand'
import { getCart, addToCart, updateCartItem, removeCartItem } from '../services/cart'

export const useCartStore = create((set, get) => ({
  items: [],
  total: 0,
  loading: false,

  /** Fetch the current user's cart from the backend. */
  fetchCart: async () => {
    set({ loading: true })
    try {
      const data = await getCart()
      set({ items: data.items, total: data.total })
    } finally {
      set({ loading: false })
    }
  },

  /**
   * Add a book to the cart (or increment its quantity).
   * @param {string} bookId
   * @param {number} [quantity=1]
   */
  addItem: async (bookId, quantity = 1) => {
    const data = await addToCart(bookId, quantity)
    set({ items: data.items, total: data.total })
  },

  /**
   * Update an existing cart item's quantity.
   * @param {string} itemId
   * @param {number} quantity
   */
  updateQuantity: async (itemId, quantity) => {
    const data = await updateCartItem(itemId, quantity)
    set({ items: data.items, total: data.total })
  },

  /** @param {string} itemId */
  removeItem: async (itemId) => {
    const data = await removeCartItem(itemId)
    set({ items: data.items, total: data.total })
  },

  /** Clear local cart state (called after checkout). */
  clearCart: () => set({ items: [], total: 0 }),

  /** @returns {number} total quantity across all cart items */
  itemCount: () => get().items.reduce((sum, item) => sum + item.quantity, 0),
}))
