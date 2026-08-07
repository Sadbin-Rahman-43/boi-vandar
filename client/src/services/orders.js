/**
 * Orders service — wraps /api/orders* endpoints.
 */
import api from './api'

/** @returns {Promise<object[]>} the current user's orders */
export async function listOrders() {
  const { data } = await api.get('/orders')
  return data.data
}

/** @param {string} id */
export async function getOrderById(id) {
  const { data } = await api.get(`/orders/${id}`)
  return data.data
}

/**
 * @param {string} id
 * @param {string} status
 */
export async function updateOrderStatus(id, status) {
  const { data } = await api.put(`/orders/${id}/status`, { status })
  return data.data
}
