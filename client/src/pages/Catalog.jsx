import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { SlidersHorizontal, X } from 'lucide-react'
import Layout from '../components/layout/Layout'
import SearchBar from '../components/SearchBar'
import BookCard from '../components/BookCard'
import { Button } from '../components/ui/button'
import { Select } from '../components/ui/select'
import { Input } from '../components/ui/input'
import { listBooks, listCategories } from '../services/books'
import { addToWishlist } from '../services/wishlist'
import { useCartStore } from '../store/cartStore'
import { useAuthStore } from '../store/authStore'

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'top_rated', label: 'Top Rated' },
  { value: 'most_popular', label: 'Most Popular' },
]

/**
 * /catalog — search by title/author/ISBN; sidebar filters (category, price
 * range); sort; paginated grid; "Budget Friendly ≤200 BDT" quick filter.
 * Fully driven by URL search params for shareable/bookmarkable filtered links.
 */
export default function Catalog() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [books, setBooks] = useState([])
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 })
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const addItem = useCartStore((s) => s.addItem)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  const search = searchParams.get('search') || ''
  const category = searchParams.get('category') || ''
  const minPrice = searchParams.get('minPrice') || ''
  const maxPrice = searchParams.get('maxPrice') || ''
  const sortBy = searchParams.get('sortBy') || 'newest'
  const page = parseInt(searchParams.get('page') || '1', 10)

  useEffect(() => {
    listCategories().then(setCategories).catch(() => {})
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    listBooks({ search, category, minPrice, maxPrice, sortBy, page, limit: 12 })
      .then((data) => {
        if (!active) return
        setBooks(data.books)
        setPagination(data.pagination)
      })
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [search, category, minPrice, maxPrice, sortBy, page])

  function updateParams(patch) {
    const next = new URLSearchParams(searchParams)
    Object.entries(patch).forEach(([key, value]) => {
      if (value === '' || value === undefined || value === null) {
        next.delete(key)
      } else {
        next.set(key, value)
      }
    })
    if (!('page' in patch)) next.delete('page') // reset pagination on filter change
    setSearchParams(next)
  }

  function clearFilters() {
    setSearchParams({})
  }

  async function handleAddToCart(book) {
    if (!isAuthenticated) return toast.error('Please sign in to add items to your cart.')
    try {
      await addItem(book.id, 1)
      toast.success(`${book.title} added to cart!`)
    } catch (err) {
      /* handled globally */
    }
  }

  async function handleAddToWishlist(book) {
    if (!isAuthenticated) return toast.error('Please sign in to use your wishlist.')
    try {
      await addToWishlist(book.id)
      toast.success('Added to wishlist!')
    } catch (err) {
      /* handled globally */
    }
  }

  const hasActiveFilters = search || category || minPrice || maxPrice || sortBy !== 'newest'

  const FiltersPanel = (
    <div className="space-y-5">
      <div>
        <label className="mb-1 block text-sm font-medium">Category</label>
        <Select value={category} onChange={(e) => updateParams({ category: e.target.value })}>
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Price Range (BDT)</label>
        <div className="flex gap-2">
          <Input
            type="number"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => updateParams({ minPrice: e.target.value })}
          />
          <Input
            type="number"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => updateParams({ maxPrice: e.target.value })}
          />
        </div>
      </div>

      <Button
        variant="secondary"
        className="w-full"
        onClick={() => updateParams({ maxPrice: '200' })}
      >
        Budget Friendly ≤200 BDT
      </Button>

      {hasActiveFilters && (
        <Button variant="ghost" className="w-full gap-1" onClick={clearFilters}>
          <X className="h-4 w-4" /> Clear All Filters
        </Button>
      )}
    </div>
  )

  return (
    <Layout>
      <div className="container py-8">
        <div className="mb-6">
          <SearchBar
            onSearch={(q) => updateParams({ search: q })}
            placeholder="Search by title, author, or ISBN..."
          />
        </div>

        <div className="flex items-center justify-between md:hidden">
          <Button variant="outline" className="gap-1" onClick={() => setMobileFiltersOpen((o) => !o)}>
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </Button>
          <Select value={sortBy} onChange={(e) => updateParams({ sortBy: e.target.value })} className="w-44">
            {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
        </div>

        <div className="mt-4 grid gap-8 md:grid-cols-[240px_1fr]">
          <aside className={`${mobileFiltersOpen ? 'block' : 'hidden'} md:block`}>
            <div className="rounded-lg border bg-card p-4">
              <h2 className="mb-4 font-semibold">Filters</h2>
              {FiltersPanel}
            </div>
          </aside>

          <div>
            <div className="mb-4 hidden items-center justify-between md:flex">
              <p className="text-sm text-muted-foreground">{pagination.total ?? 0} books found</p>
              <Select value={sortBy} onChange={(e) => updateParams({ sortBy: e.target.value })} className="w-52">
                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </Select>
            </div>

            {loading ? (
              <p className="text-muted-foreground">Loading books...</p>
            ) : books.length === 0 ? (
              <p className="text-muted-foreground">No books match your filters.</p>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {books.map((book) => (
                  <BookCard key={book.id} book={book} onAddToCart={handleAddToCart} onAddToWishlist={handleAddToWishlist} />
                ))}
              </div>
            )}

            {pagination.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => updateParams({ page: String(page - 1) })}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">Page {page} of {pagination.totalPages}</span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => updateParams({ page: String(page + 1) })}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}
