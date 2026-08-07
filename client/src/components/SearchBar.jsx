import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { Input } from './ui/input'
import { Button } from './ui/button'

/**
 * SearchBar — controlled search input. Submits to /catalog?search=... by
 * default, or calls onSearch(query) if provided (e.g. for in-page filtering).
 * @param {(query: string) => void} [onSearch]
 * @param {string} [placeholder]
 */
export default function SearchBar({ onSearch, placeholder = 'Search by title, author, or ISBN...' }) {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  function handleSubmit(e) {
    e.preventDefault()
    if (onSearch) {
      onSearch(query)
    } else {
      navigate(`/catalog?search=${encodeURIComponent(query)}`)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full gap-2">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="pl-9"
        />
      </div>
      <Button type="submit">Search</Button>
    </form>
  )
}
