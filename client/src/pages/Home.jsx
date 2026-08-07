import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Sparkles, TrendingUp, MessageCircle, ArrowRight } from 'lucide-react'
import Layout from '../components/layout/Layout'
import SearchBar from '../components/SearchBar'
import BookCard from '../components/BookCard'
import { Button } from '../components/ui/button'
import { getTopBooks, listCategories } from '../services/books'
import { getActiveFridaySale } from '../services/admin'
import { useCartStore } from '../store/cartStore'
import { useAuthStore } from '../store/authStore'

/**
 * /home — hero + search, featured books, category cards, top sellers,
 * active Friday-sale banner, CTA to AI Chat.
 */
export default function Home() {
  const [topBooks, setTopBooks] = useState([])
  const [categories, setCategories] = useState([])
  const [fridaySale, setFridaySale] = useState(null)
  const [loading, setLoading] = useState(true)
  const addItem = useCartStore((s) => s.addItem)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  useEffect(() => {
    async function load() {
      try {
        const [books, cats, sale] = await Promise.all([
          getTopBooks(8),
          listCategories(),
          getActiveFridaySale(),
        ])
        setTopBooks(books)
        setCategories(cats)
        setFridaySale(sale)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  async function handleAddToCart(book) {
    if (!isAuthenticated) {
      toast.error('Please sign in to add items to your cart.')
      return
    }
    try {
      await addItem(book.id, 1)
      toast.success(`${book.title} added to cart!`)
    } catch (err) {
      // toast already shown by interceptor
    }
  }

  return (
    <Layout>
      {/* Hero */}
      <section className="bg-gradient-to-br from-primary/10 via-background to-secondary/10 py-16">
        <div className="container flex flex-col items-center text-center">
          <h1 className="text-4xl font-bold tracking-tight text-primary sm:text-5xl">বই ভাণ্ডার</h1>
          <p className="mt-2 text-lg text-muted-foreground">Boi Vandar — Your Online Bookstore for Bengali &amp; World Literature</p>
          <div className="mt-8 w-full max-w-2xl">
            <SearchBar />
          </div>
          <Link to="/chat" className="mt-4">
            <Button variant="link" className="gap-1">
              <MessageCircle className="h-4 w-4" /> Ask our AI Assistant for recommendations <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Friday sale banner */}
      {fridaySale && (
        <div className="bg-secondary py-3 text-center text-sm font-semibold text-secondary-foreground">
          <Sparkles className="mr-1 inline h-4 w-4" />
          {fridaySale.name}: {fridaySale.discountPercentage}% off — ends{' '}
          {new Date(fridaySale.endDate).toLocaleDateString()}
        </div>
      )}

      {/* Categories */}
      <section className="container py-12">
        <h2 className="mb-6 text-2xl font-bold">Browse by Category</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/catalog?category=${cat.id}`}
              className="rounded-lg border bg-card p-4 text-center transition-shadow hover:shadow-md"
            >
              <p className="font-semibold">{cat.name}</p>
              <p className="text-xs text-muted-foreground">{cat.bookCount ?? cat._count?.books ?? 0} books</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Top sellers */}
      <section className="container py-12">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <TrendingUp className="h-6 w-6 text-primary" /> Top Sellers
          </h2>
          <Link to="/catalog?sortBy=most_popular">
            <Button variant="ghost" className="gap-1">View all <ArrowRight className="h-4 w-4" /></Button>
          </Link>
        </div>
        {loading ? (
          <p className="text-muted-foreground">Loading featured books...</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {topBooks.map((book) => (
              <BookCard key={book.id} book={book} onAddToCart={handleAddToCart} />
            ))}
          </div>
        )}
      </section>
    </Layout>
  )
}
