import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

/**
 * Wraps a route element and only allows access to authenticated users
 * with the ADMIN role. Non-admins are redirected to /home.
 */
export default function AdminRoute({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  if (user?.role !== 'ADMIN') {
    return <Navigate to="/home" replace />
  }

  return children
}
