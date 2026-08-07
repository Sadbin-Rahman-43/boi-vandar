import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Minus, Plus, Trash2, ShoppingBag, Loader2 } from 'lucide-react'
import Layout from '../components/layout/Layout'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { checkout } from '../services/cart'
import { useCartStore } from '../store/cartStore'
import { formatBDT } from '../lib/utils'

/**
 * /cart — item list w/ quantity +/-, remove, shipping address + discount
 * code inputs, checkout button that creates an Order and clears the cart.
 */
export default function Cart() {
  const items = useCartStore((s) => s.items)
  const total = useCartStore((s) => s.total)
  const loading = useCartStore((s) => s.loading)
  const fetchCart = useCartStore((s) => s.fetchCart)
  const updateQuantity = useCartStore((s) => s.updateQuantity)
  const removeItem = useCartStore((s) => s.removeItem)
  const clearCart = useCartStore((s) => s.clearCart)
  const [shippingAddress, setShippingAddress] = useState('')
  const [discountCode, setDiscountCode] = useState('')
  const [checkingOut, setCheckingOut] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    fetchCart()
  }, [fetchCart])

  async function handleQuantityChange(itemId, quantity) {
    if (quantity < 1) return
    try {
      await updateQuantity(itemId, quantity)
    } catch (err) {
      /* handled globally */
    }
  }

  async function handleRemove(itemId) {
    try {
      await removeItem(itemId)
      toast.success('Item removed from cart.')
    } catch (err) {
      /* handled globally */
    }
  }

  async function handleCheckout() {
    if (!shippingAddress.trim()) return toast.error('Please enter a shipping address.')
    setCheckingOut(true)
    try {
      const order = await checkout({
        shippingAddress: shippingAddress.trim(),
        discountCode: discountCode.trim() || undefined,
      })
      clearCart()
      toast.success('Order placed successfully!')
      navigate('/dashboard', { state: { orderId: order.id } })
    } catch (err) {
      /* handled globally */
    } finally {
      setCheckingOut(false)
    }
  }

  if (loading && items.length === 0) {
    return (
      <Layout>
        <div className="container py-16 text-center text-muted-foreground">Loading cart...</div>
      </Layout>
    )
  }

  if (items.length === 0) {
    return (
      <Layout>
        <div className="container flex flex-col items-center justify-center py-24 text-center">
          <ShoppingBag className="h-16 w-16 text-muted-foreground/40" />
          <h1 className="mt-4 text-2xl font-bold">Your cart is empty</h1>
          <p className="mt-2 text-muted-foreground">Browse the catalog and find your next favorite book.</p>
          <Link to="/catalog" className="mt-6">
            <Button>Browse Catalog</Button>
          </Link>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="container py-8">
        <h1 className="mb-6 text-2xl font-bold">Your Cart</h1>
        <div className="grid gap-8 md:grid-cols-[1fr_320px]">
          {/* Items */}
          <div className="space-y-4">
            {items.map((item) => (
              <div key={item.id} className="flex gap-4 rounded-lg border bg-card p-4">
                <Link to={`/books/${item.book.id}`} className="h-24 w-20 flex-shrink-0 overflow-hidden rounded-md bg-muted">
                  {item.book.coverImage ? (
                    <img src={item.book.coverImage} alt={item.book.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/10 to-secondary/10 text-xs text-primary/40">
                      No Cover
                    </div>
                  )}
                </Link>
                <div className="flex flex-1 flex-col">
                  <Link to={`/books/${item.book.id}`} className="font-medium hover:text-primary">{item.book.title}</Link>
                  <p className="text-sm text-muted-foreground">{item.book.author}</p>
                  <div className="mt-auto flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-8 text-center text-sm">{item.quantity}</span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                    <span className="font-semibold text-primary">{formatBDT(Number(item.book.price) * item.quantity)}</span>
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="self-start text-destructive" onClick={() => handleRemove(item.id)} aria-label="Remove item">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="rounded-lg border bg-card p-5">
            <h2 className="mb-4 font-semibold">Order Summary</h2>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Shipping Address</label>
                <Input
                  placeholder="House, Road, Area, City"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Discount Code (optional)</label>
                <Input
                  placeholder="e.g. WELCOME10"
                  value={discountCode}
                  onChange={(e) => setDiscountCode(e.target.value)}
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t pt-4 text-lg font-bold">
              <span>Total</span>
              <span className="text-primary">{formatBDT(total)}</span>
            </div>

            <Button className="mt-4 w-full" onClick={handleCheckout} disabled={checkingOut}>
              {checkingOut && <Loader2 className="h-4 w-4 animate-spin" />}
              {checkingOut ? 'Placing order...' : 'Checkout'}
            </Button>
          </div>
        </div>
      </div>
    </Layout>
  )
}
