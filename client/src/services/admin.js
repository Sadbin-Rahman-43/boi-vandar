/**
 * Admin service — wraps /api/admin/* endpoints.
 */
import api from './api'

/** @returns {Promise<{userCount, bookCount, orderCount, totalRevenue}>} */
export async function getStats() {
  const { data } = await api.get('/admin/stats')
  return data.data
}

export async function listUsers() {
  const { data } = await api.get('/admin/users')
  return data.data
}

/**
 * @param {string} userId
 * @param {string} role - 'USER'|'SELLER'|'ADMIN'
 */
export async function updateUserRole(userId, role) {
  const { data } = await api.put(`/admin/users/${userId}/role`, { role })
  return data.data
}

export async function listDiscounts() {
  const { data } = await api.get('/admin/discounts')
  return data.data
}

/** @param {{code, percentage, expiresAt?, usageLimit?}} payload */
export async function createDiscount(payload) {
  const { data } = await api.post('/admin/discounts', payload)
  return data.data
}

export async function listFridaySales() {
  const { data } = await api.get('/admin/sales/friday')
  return data.data
}

/** @param {{name, discountPercentage, startDate, endDate}} payload */
export async function createFridaySale(payload) {
  const { data } = await api.post('/admin/sales/friday', payload)
  return data.data
}

/** Public: currently-active Friday sale, or null if none. */
export async function getActiveFridaySale() {
  try {
    const { data } = await api.get('/admin/sales/friday/active', { skipErrorToast: true })
    return data.data
  } catch (err) {
    return null
  }
}

export async function listLogs() {
  const { data } = await api.get('/admin/logs')
  return data.data
}
