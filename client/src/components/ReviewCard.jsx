import { UserCircle } from 'lucide-react'
import StarRating from './StarRating'

/**
 * ReviewCard — user avatar/name, star rating, formatted date, comment.
 * @param {{user: {name: string}, rating: number, comment: string, createdAt: string}} review
 */
export default function ReviewCard({ review }) {
  return (
    <div className="rounded-lg border p-4">
      <div className="flex items-center gap-2">
        <UserCircle className="h-8 w-8 text-muted-foreground" />
        <div>
          <p className="text-sm font-semibold">{review.user?.name || 'Anonymous'}</p>
          <p className="text-xs text-muted-foreground">{new Date(review.createdAt).toLocaleDateString()}</p>
        </div>
        <div className="ml-auto">
          <StarRating value={review.rating} size="sm" />
        </div>
      </div>
      <p className="mt-2 text-sm text-foreground/90">{review.comment}</p>
    </div>
  )
}
