import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { BookOpen, Lock, Unlock, Sparkles, Loader2, ShoppingCart, Heart } from 'lucide-react'
import Layout from '../components/layout/Layout'
import StarRating from '../components/StarRating'
import ReviewCard from '../components/ReviewCard'
import { Button } from '../components/ui/button'
import { Textarea } from '../components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { getBookById, listReviews, addReview } from '../services/books'
import { addToWishlist } from '../services/wishlist'
import { getPricingSuggestion } from '../services/ai'
import { useCartStore } from '../store/cartStore'
import { useAuthStore } from '../store/authStore'
import { formatBDT, cn } from '../lib/utils'

/**
 * /books/:id — cover, details, seller-only AI pricing suggestion, chapters
 * list (with lock/unlock state linking to the Reader), reviews + submission.
 */
export default function BookDetail() {
  const { id } = useParams()
  const [book, setBook] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' })
  const [submittingReview, setSubmittingReview] = useState(false)
  const [pricing, setPricing] = useState(null)
  const [pricingLoading, setPricingLoading] = useState(false)

  const addItem = useCartStore((s) => s.addItem)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)

  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([getBookById(id), listReviews(id)])
      .then(([b, r]) => {
        if (!active) return
        setBook(b)
        setReviews(r)
      })
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [id])

  async function handleAddToCart() {
    if (!isAuthenticated) return toast.error('Please sign in to add items to your cart.')
    try {
      await addItem(book.id, 1)
      toast.success(`${book.title} added to cart!`)
    } catch (err) {
      /* handled globally */
    }
  }

  async function handleAddToWishlist() {
    if (!isAuthenticated) return toast.error('Please sign in to use your wishlist.')
    try {
      await addToWishlist(book.id)
      toast.success('Added to wishlist!')
    } catch (err) {
      /* handled globally */
    }
  }

  async function handleGetPricing() {
    setPricingLoading(true)
    try {
      const suggestion = await getPricingSuggestion(book.id)
      setPricing(suggestion)
    } catch (err) {
      /* handled globally */
    } finally {
      setPricingLoading(false)
    }
  }

  async function handleSubmitReview(e) {
    e.preventDefault()
    if (!isAuthenticated) return toast.error('Please sign in to leave a review.')
    if (!reviewForm.comment.trim()) return toast.error('Please write a comment.')
    setSubmittingReview(true)
    try {
      const review = await addReview(book.id, reviewForm)
      setReviews((r) => [{ ...review, user: { name: user.name } }, ...r])
      setReviewForm({ rating: 5, comment: '' })
      toast.success('Review submitted — thank you!')
    } catch (err) {
      /* handled globally */
    } finally {
      setSubmittingReview(false)
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="container py-16 text-center text-muted-foreground">Loading book...</div>
      </Layout>
    )
  }

  if (!book) {
    return (
      <Layout>
        <div className="container py-16 text-center text-muted-foreground">Book not found.</div>
      </Layout>
    )
  }

  const isSeller = isAuthenticated && (user?.id === book.sellerId || user?.role === 'ADMIN')

  return (
    <Layout>
      <div className="container py-8">
        <div className="grid gap-8 md:grid-cols-[300px_1fr]">
          {/* Cover + actions */}
          <div>
            <div className="aspect-[3/4] overflow-hidden rounded-lg border bg-muted">
              {book.coverImage ? (
                <img src={book.coverImage} alt={book.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/10 to-secondary/10">
                  <BookOpen className="h-16 w-16 text-primary/40" />
                </div>
              )}
            </div>
            <div className="mt-4 flex gap-2">
              <Button className="flex-1 gap-2" onClick={handleAddToCart}>
                <ShoppingCart className="h-4 w-4" /> Add to Cart
              </Button>
              <Button variant="outline" size="icon" onClick={handleAddToWishlist} aria-label="Add to wishlist">
                <Heart className="h-4 w-4" />
              </Button>
            </div>

            {isSeller && (
              <Card className="mt-4">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Sparkles className="h-4 w-4 text-secondary" /> AI Pricing Suggestion
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button variant="secondary" size="sm" className="w-full" onClick={handleGetPricing} disabled={pricingLoading}>
                    {pricingLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                    {pricingLoading ? 'Analyzing...' : 'Get AI Pricing Suggestion'}
                  </Button>
                  {pricing && (
                    <div className="rounded-md bg-muted p-3 text-sm">
                      <p className="font-semibold text-primary">Suggested: {formatBDT(pricing.suggestedPrice)}</p>
                      <p className="text-xs text-muted-foreground">
                        Range: {formatBDT(pricing.minPrice)} – {formatBDT(pricing.maxPrice)}
                      </p>
                      <p className="mt-1 text-xs">{pricing.rationale}</p>
                      {pricing.fallback && (
                        <p className="mt-1 text-[10px] italic text-muted-foreground">(Heuristic estimate — AI unavailable)</p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Details */}
          <div>
            {book.category?.name && (
              <Link to={`/catalog?category=${book.category.id}`} className="text-xs font-medium uppercase text-secondary">
                {book.category.name}
              </Link>
            )}
            <h1 className="mt-1 text-3xl font-bold">{book.title}</h1>
            <p className="mt-1 text-lg text-muted-foreground">by {book.author}</p>
            <div className="mt-2 flex items-center gap-2">
              <StarRating value={book.avgRating} showValue />
              <span className="text-sm text-muted-foreground">({reviews.length} reviews)</span>
            </div>
            <p className="mt-4 text-2xl font-bold text-primary">{formatBDT(book.price)}</p>
            {Number(book.price) <= 200 && (
              <span className="mt-1 inline-block rounded-full bg-secondary px-2 py-0.5 text-xs font-bold text-secondary-foreground">
                ≤200 BDT — Budget Friendly
              </span>
            )}

            <p className="mt-6 leading-relaxed text-foreground/90">{book.description}</p>

            <dl className="mt-6 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              {book.pageCount && (
                <div><dt className="text-muted-foreground">Pages</dt><dd className="font-medium">{book.pageCount}</dd></div>
              )}
              {book.isbn && (
                <div><dt className="text-muted-foreground">ISBN</dt><dd className="font-medium">{book.isbn}</dd></div>
              )}
              <div><dt className="text-muted-foreground">Stock</dt><dd className="font-medium">{book.stock} left</dd></div>
              <div><dt className="text-muted-foreground">Sold</dt><dd className="font-medium">{book.salesCount}</dd></div>
              {book.seller?.name && (
                <div><dt className="text-muted-foreground">Seller</dt><dd className="font-medium">{book.seller.name}</dd></div>
              )}
            </dl>

            {/* Chapters */}
            {book.chapters?.length > 0 && (
              <div className="mt-8">
                <h2 className="mb-3 text-xl font-semibold">Chapters</h2>
                <div className="divide-y rounded-lg border">
                  {book.chapters.map((ch) => {
                    const locked = ch.isEarlyAccess
                    return (
                      <Link
                        key={ch.id}
                        to={`/read/${book.id}/${ch.id}`}
                        className="flex items-center justify-between px-4 py-3 hover:bg-muted"
                      >
                        <div className="flex items-center gap-2">
                          {locked ? (
                            <Lock className="h-4 w-4 text-secondary" />
                          ) : (
                            <Unlock className="h-4 w-4 text-muted-foreground" />
                          )}
                          <span className="text-sm font-medium">
                            Ch. {ch.chapterNumber}: {ch.title}
                          </span>
                        </div>
                        {locked && (
                          <span className="text-xs font-medium text-secondary">{ch.tokenCost} tokens</span>
                        )}
                      </Link>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Reviews */}
            <div className="mt-8">
              <h2 className="mb-3 text-xl font-semibold">Reviews</h2>

              {isAuthenticated && (
                <form onSubmit={handleSubmitReview} className="mb-6 space-y-3 rounded-lg border p-4">
                  <div>
                    <p className="mb-1 text-sm font-medium">Your rating</p>
                    <StarRating
                      value={reviewForm.rating}
                      onChange={(r) => setReviewForm((f) => ({ ...f, rating: r }))}
                    />
                  </div>
                  <Textarea
                    placeholder="Share your thoughts about this book..."
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                  />
                  <Button type="submit" size="sm" disabled={submittingReview} className={cn(submittingReview && 'opacity-70')}>
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </Button>
                </form>
              )}

              {reviews.length === 0 ? (
                <p className="text-sm text-muted-foreground">No reviews yet — be the first!</p>
              ) : (
                <div className="space-y-3">
                  {reviews.map((r) => <ReviewCard key={r.id} review={r} />)}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
