/**
 * Books & categories service — wraps /api/books* and /api/categories* endpoints.
 */
import api from './api'

/**
 * @param {object} params - { search, category, minPrice, maxPrice, sortBy, page, limit }
 * @returns {Promise<{books: object[], pagination: object}>}
 */
export async function listBooks(params = {}) {
  const { data } = await api.get('/books', { params })
  return data.data
}

/** @param {number} [limit=10] */
export async function getTopBooks(limit = 10) {
  const { data } = await api.get('/books/top', { params: { limit } })
  return data.data
}

/** @param {string} category - category id or name */
export async function getTopBooksByCategory(category, limit = 10) {
  const { data } = await api.get(`/books/top/${category}`, { params: { limit } })
  return data.data
}

/** @param {string} id */
export async function getBookById(id) {
  const { data } = await api.get(`/books/${id}`)
  return data.data
}

/** @param {FormData} formData - multipart/form-data with book fields + optional "cover" file */
export async function createBook(formData) {
  const { data } = await api.post('/books', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
  return data.data
}

/**
 * @param {string} id
 * @param {FormData} formData
 */
export async function updateBook(id, formData) {
  const { data } = await api.put(`/books/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })
  return data.data
}

/** @param {string} id */
export async function deleteBook(id) {
  const { data } = await api.delete(`/books/${id}`)
  return data.data
}

/** @param {string} bookId */
export async function listReviews(bookId) {
  const { data } = await api.get(`/books/${bookId}/reviews`)
  return data.data
}

/**
 * @param {string} bookId
 * @param {{rating: number, comment: string}} payload
 */
export async function addReview(bookId, payload) {
  const { data } = await api.post(`/books/${bookId}/reviews`, payload)
  return data.data
}

/** List all categories (with book counts). */
export async function listCategories() {
  const { data } = await api.get('/categories')
  return data.data
}
