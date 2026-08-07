import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BookOpen, ShoppingCart, Heart, User, Menu, X, MessageCircle, LayoutDashboard, ShieldCheck, LogOut, Coins } from 'lucide-react'
import { Button } from '../ui/button'
import { useAuthStore } from '../../store/authStore'
import { useCartStore } from '../../store/cartStore'

const NAV_LINKS = [
  { to: '/home', label: 'Home' },
  { to: '/catalog', label: 'Catalog' },
  { to: '/chat', label: 'AI Chat' },
]

/**
 * layout/Header — logo, nav, auth menu, mobile hamburger.
 */
export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const cartCount = useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0))
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/home')
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/home" className="flex items-center gap-2 font-bold text-primary">
          <BookOpen className="h-6 w-6" />
          <span className="text-lg">বই ভাণ্ডার</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((link) => (
            <Link key={link.to} to={link.to} className="text-sm font-medium text-foreground/80 hover:text-primary">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link to="/wishlist" aria-label="Wishlist">
            <Button variant="ghost" size="icon"><Heart className="h-5 w-5" /></Button>
          </Link>
          <Link to="/cart" aria-label="Cart" className="relative">
            <Button variant="ghost" size="icon"><ShoppingCart className="h-5 w-5" /></Button>
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
                {cartCount}
              </span>
            )}
          </Link>

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Link to="/dashboard" className="flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm hover:bg-muted">
                <Coins className="h-4 w-4 text-secondary" />
                {user?.tokenBalance ?? 0}
              </Link>
              <Link to="/dashboard" aria-label="Dashboard">
                <Button variant="ghost" size="icon"><LayoutDashboard className="h-5 w-5" /></Button>
              </Link>
              {user?.role === 'ADMIN' && (
                <Link to="/admin" aria-label="Admin panel">
                  <Button variant="ghost" size="icon"><ShieldCheck className="h-5 w-5" /></Button>
                </Link>
              )}
              <Button variant="ghost" size="icon" onClick={handleLogout} aria-label="Log out">
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login"><Button variant="outline">Sign In</Button></Link>
              <Link to="/register"><Button>Register</Button></Link>
            </div>
          )}
        </div>

        <button className="md:hidden" onClick={() => setMobileOpen((o) => !o)} aria-label="Toggle menu">
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t bg-background md:hidden">
          <nav className="container flex flex-col gap-2 py-3">
            {NAV_LINKS.map((link) => (
              <Link key={link.to} to={link.to} className="rounded-md px-2 py-2 text-sm font-medium hover:bg-muted" onClick={() => setMobileOpen(false)}>
                {link.label}
              </Link>
            ))}
            <Link to="/cart" className="flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium hover:bg-muted" onClick={() => setMobileOpen(false)}>
              <ShoppingCart className="h-4 w-4" /> Cart ({cartCount})
            </Link>
            <Link to="/wishlist" className="flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium hover:bg-muted" onClick={() => setMobileOpen(false)}>
              <Heart className="h-4 w-4" /> Wishlist
            </Link>
            {isAuthenticated ? (
              <>
                <Link to="/dashboard" className="flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium hover:bg-muted" onClick={() => setMobileOpen(false)}>
                  <User className="h-4 w-4" /> Dashboard
                </Link>
                {user?.role === 'ADMIN' && (
                  <Link to="/admin" className="flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium hover:bg-muted" onClick={() => setMobileOpen(false)}>
                    <ShieldCheck className="h-4 w-4" /> Admin
                  </Link>
                )}
                <button onClick={() => { handleLogout(); setMobileOpen(false) }} className="flex items-center gap-2 rounded-md px-2 py-2 text-left text-sm font-medium text-destructive hover:bg-muted">
                  <LogOut className="h-4 w-4" /> Log out
                </button>
              </>
            ) : (
              <div className="flex gap-2 px-2 pt-2">
                <Link to="/login" className="flex-1" onClick={() => setMobileOpen(false)}><Button variant="outline" className="w-full">Sign In</Button></Link>
                <Link to="/register" className="flex-1" onClick={() => setMobileOpen(false)}><Button className="w-full">Register</Button></Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}
