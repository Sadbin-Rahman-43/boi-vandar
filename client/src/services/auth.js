/**
 * Auth service — wraps /api/auth/* endpoints.
 */
import api from './api'

/**
 * @param {{name: string, email: string, password: string, role?: 'USER'|'SELLER'}} payload
 */
export async function registerUser(payload) {
  const { data } = await api.post('/auth/register', payload)
  return data.data // { token, user }
}

/**
 * @param {{email: string, password: string}} payload
 */
export async function loginUser(payload) {
  const { data } = await api.post('/auth/login', payload)
  return data.data // { token, user }
}

/** Fetch the current authenticated user's profile. */
export async function fetchCurrentUser() {
  const { data } = await api.get('/auth/me')
  return data.data
}
