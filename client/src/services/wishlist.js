/**
 * Wishlist service — wraps /api/wishlist* endpoints.
 */
import api from './api'

/** @returns {Promise<object[]>} */
export async function getWishlist() {
  const { data } = await api.get('/wishlist')
  return data.data
}

/** @param {string} bookId */
export async function addToWishlist(bookId) {
  const { data } = await api.post(`/wishlist/add/${bookId}`)
  return data.data
}

/** @param {string} bookId */
export async function removeFromWishlist(bookId) {
  const { data } = await api.delete(`/wishlist/remove/${bookId}`)
  return data.data
}
