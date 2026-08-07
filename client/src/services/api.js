/**
 * Central Axios instance with base URL and auth-token / error interceptors.
 * All feature service modules (auth.js, books.js, cart.js, etc.) import
 * this instance rather than creating their own.
 */
import axios from 'axios'
import toast from 'react-hot-toast'
import { useAuthStore } from '../store/authStore'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Attach Authorization: Bearer <token> to every request if logged in.
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Global error handling -> toast notifications; auto-logout on 401.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const message = error?.response?.data?.error || error.message || 'Something went wrong'

    if (status === 401) {
      // Token invalid/expired — clear auth state so the UI reflects logged-out.
      useAuthStore.getState().logout()
    }

    // Let callers decide whether to display; but show a toast by default
    // for network-level failures/unexpected errors. Callers can suppress by
    // passing { skipErrorToast: true } in axios config.
    if (!error.config?.skipErrorToast) {
      toast.error(message)
    }

    return Promise.reject(error)
  }
)

export default api
