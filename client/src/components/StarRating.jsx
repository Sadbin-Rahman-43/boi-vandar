import { Star } from 'lucide-react'
import { cn } from '../lib/utils'

const SIZE_CLASSES = { sm: 'h-3.5 w-3.5', md: 'h-4 w-4', lg: 'h-5 w-5' }

/**
 * StarRating — display mode by default; pass `onChange` to switch to an
 * interactive input mode (e.g. review submission forms).
 * @param {number} value - current rating (0-5, supports decimals for display)
 * @param {(rating: number) => void} [onChange] - if provided, renders clickable stars
 * @param {'sm'|'md'|'lg'} [size='md']
 * @param {boolean} [showValue] - also render the numeric value next to the stars
 */
export default function StarRating({ value = 0, onChange, size = 'md', showValue = false }) {
  const isInteractive = typeof onChange === 'function'
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md

  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= Math.round(value)
          return (
            <button
              key={star}
              type="button"
              disabled={!isInteractive}
              onClick={() => isInteractive && onChange(star)}
              className={cn(isInteractive && 'cursor-pointer', !isInteractive && 'cursor-default')}
              aria-label={`${star} star${star > 1 ? 's' : ''}`}
            >
              <Star
                className={cn(sizeClass, filled ? 'fill-secondary text-secondary' : 'fill-none text-muted-foreground')}
              />
            </button>
          )
        })}
      </div>
      {showValue && <span className="text-sm font-medium text-muted-foreground">{Number(value).toFixed(1)}</span>}
    </div>
  )
}
