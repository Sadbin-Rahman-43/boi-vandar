import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Merge Tailwind class names, resolving conflicts (shadcn/ui helper).
 * @param  {...any} inputs - class values (strings, arrays, objects)
 * @returns {string} merged class string
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

/**
 * Format a number as BDT currency, e.g. 1200 -> "৳1,200.00"
 * @param {number|string} amount
 * @returns {string}
 */
export function formatBDT(amount) {
  const n = Number(amount) || 0
  return `৳${n.toLocaleString('en-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
