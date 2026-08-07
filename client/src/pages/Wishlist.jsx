import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Heart } from 'lucide-react'
import Layout from '../components/layout/Layout'
import BookCard from '../components/BookCard'
import { Button } from '../components/ui/button'
import { getWishlist, removeFromWishlist } from '../services/wishlist'
import { useCartStore } from '../store/cartStore'
import { useAuthStore } from '../store/authStore'

/**
 * /wishlist — grid of saved books with quick add-to-cart / remove actions.
 */
export default function Wishlist() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const addItem = useCartStore((s) => s.addItem)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  useEffect(() => {
    let active = true
    getWishlist()
      .then((data) => active && setItems(data))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  async function handleAddToCart(book) {
    if (!isAuthenticated) return toast.error('Please sign in to add items to your cart.')
    try {
      await addItem(book.id, 1)
      toast.success(`${book.title} added to cart!`)
    } catch (err) {
      /* handled globally */
    }
  }

  async function handleRemove(book) {
    try {
      await removeFromWishlist(book.id)
      setItems((prev) => prev.filter((i) => i.book.id !== book.id))
      toast.success('Removed from wishlist.')
    } catch (err) {
      /* handled globally */
    }
  }

  return (
    <Layout>
      <div className="container py-8">
        <h1 className="mb-6 text-2xl font-bold">Your Wishlist</h1>

        {loading ? (
          <p className="text-muted-foreground">Loading wishlist...</p>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Heart className="h-16 w-16 text-muted-foreground/40" />
            <h2 className="mt-4 text-xl font-semibold">Your wishlist is empty</h2>
            <p className="mt-2 text-muted-foreground">Save books you love to find them here later.</p>
            <Link to="/catalog" className="mt-6">
              <Button>Browse Catalog</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((item) => (
              <BookCard
                key={item.id}
                book={item.book}
                onAddToCart={handleAddToCart}
                onAddToWishlist={handleRemove}
              />
            ))}
          </div>
        )}
      </div>
    </Layout>
  )
}
