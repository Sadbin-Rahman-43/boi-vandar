import { Link } from 'react-router-dom'
import { ShoppingCart, Heart, BookOpen } from 'lucide-react'
import StarRating from './StarRating'
import { Button } from './ui/button'
import { formatBDT, cn } from '../lib/utils'

/**
 * BookCard — cover, title, author, price, rating, optional quick-add
 * (Add to Cart / Add to Wishlist icon buttons).
 * @param {object} book
 * @param {(book: object) => void} [onAddToCart]
 * @param {(book: object) => void} [onAddToWishlist]
 */
export default function BookCard({ book, onAddToCart, onAddToWishlist }) {
  const isBudgetFriendly = Number(book.price) <= 200

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-lg border bg-card transition-shadow hover:shadow-md">
      <Link to={`/books/${book.id}`} className="relative aspect-[3/4] overflow-hidden bg-muted">
        {book.coverImage ? (
          <img
            src={book.coverImage}
            alt={book.title}
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/10 to-secondary/10">
            <BookOpen className="h-10 w-10 text-primary/40" />
          </div>
        )}
        {isBudgetFriendly && (
          <span className="absolute left-2 top-2 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-secondary-foreground">
            ≤200 BDT
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-3">
        <Link to={`/books/${book.id}`} className="line-clamp-2 font-medium leading-snug hover:text-primary">
          {book.title}
        </Link>
        <p className="mt-0.5 text-sm text-muted-foreground">{book.author}</p>
        <div className="mt-1.5">
          <StarRating value={book.avgRating} size="sm" />
        </div>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="font-bold text-primary">{formatBDT(book.price)}</span>
          {(onAddToCart || onAddToWishlist) && (
            <div className="flex gap-1">
              {onAddToWishlist && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={(e) => {
                    e.preventDefault()
                    onAddToWishlist(book)
                  }}
                  aria-label="Add to wishlist"
                >
                  <Heart className="h-4 w-4" />
                </Button>
              )}
              {onAddToCart && (
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn('h-8 w-8')}
                  onClick={(e) => {
                    e.preventDefault()
                    onAddToCart(book)
                  }}
                  aria-label="Add to cart"
                >
                  <ShoppingCart className="h-4 w-4" />
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
