/**
 * Cart service — wraps /api/cart* endpoints.
 */
import api from './api'

/** @returns {Promise<{items: object[], total: number}>} */
export async function getCart() {
  const { data } = await api.get('/cart')
  return data.data
}

/**
 * @param {string} bookId
 * @param {number} [quantity=1]
 */
export async function addToCart(bookId, quantity = 1) {
  const { data } = await api.post(`/cart/add/${bookId}`, { quantity })
  return data.data
}

/**
 * @param {string} itemId
 * @param {number} quantity
 */
export async function updateCartItem(itemId, quantity) {
  const { data } = await api.put(`/cart/item/${itemId}`, { quantity })
  return data.data
}

/** @param {string} itemId */
export async function removeCartItem(itemId) {
  const { data } = await api.delete(`/cart/item/${itemId}`)
  return data.data
}

/**
 * @param {{shippingAddress?: string, discountCode?: string}} payload
 * @returns {Promise<object>} the created order
 */
export async function checkout(payload) {
  const { data } = await api.post('/cart/checkout', payload)
  return data.data
}
