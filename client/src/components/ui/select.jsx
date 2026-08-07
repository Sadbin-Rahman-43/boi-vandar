import { forwardRef } from 'react'
import { cn } from '../../lib/utils'

/**
 * Lightweight native <select> styled to match shadcn/ui inputs.
 * (Avoids pulling in the full Radix Select primitive for a simple
 * dropdown use-case across Catalog filters / Admin forms.)
 */
const Select = forwardRef(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  >
    {children}
  </select>
))
Select.displayName = 'Select'

export { Select }
