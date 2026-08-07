import { Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import Home from './pages/Home'
import Catalog from './pages/Catalog'
import BookDetail from './pages/BookDetail'
import Cart from './pages/Cart'
import Wishlist from './pages/Wishlist'
import Dashboard from './pages/Dashboard'
import Chat from './pages/Chat'
import Reader from './pages/Reader'
import Admin from './pages/Admin'
import ProtectedRoute from './components/ProtectedRoute'
import AdminRoute from './components/AdminRoute'

/**
 * Root application component — full marketplace routing per spec §6.
 * Public routes: home, catalog, book detail, login/register, AI chat.
 * Protected routes (require auth): cart, wishlist, dashboard, reader.
 * Admin-only: /admin.
 */
function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/home" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/home" element={<Home />} />
      <Route path="/catalog" element={<Catalog />} />
      <Route path="/books/:id" element={<BookDetail />} />
      <Route path="/chat" element={<Chat />} />

      <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
      <Route path="/wishlist" element={<ProtectedRoute><Wishlist /></ProtectedRoute>} />
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/read/:bookId/:chapterId" element={<ProtectedRoute><Reader /></ProtectedRoute>} />

      <Route path="/admin" element={<AdminRoute><Admin /></AdminRoute>} />

      <Route
        path="*"
        element={
          <div className="min-h-screen flex items-center justify-center">
            <p className="text-xl">404 — Page not found</p>
          </div>
        }
      />
    </Routes>
  )
}

export default App
