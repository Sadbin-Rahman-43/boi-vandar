import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Coins, Package, BookOpen, Unlock, Plus, Loader2, User as UserIcon } from 'lucide-react'
import Layout from '../components/layout/Layout'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Textarea } from '../components/ui/textarea'
import { Select } from '../components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/tabs'
import { listOrders } from '../services/orders'
import { listBooks, createBook, listCategories } from '../services/books'
import { getTokenBalance, purchaseTokens, getUnlockedChapters } from '../services/tokens'
import { useAuthStore } from '../store/authStore'
import { formatBDT } from '../lib/utils'

const TOKEN_PACKAGES = [10, 25, 50, 100]

/**
 * /dashboard — profile + token balance, tabbed Orders / Selling (sellers
 * only, incl. "list a new book" form) / Unlocked Chapters views.
 */
export default function Dashboard() {
  const user = useAuthStore((s) => s.user)
  const updateProfile = useAuthStore((s) => s.updateProfile)
  const isSeller = user?.role === 'SELLER' || user?.role === 'ADMIN'

  const [orders, setOrders] = useState([])
  const [myBooks, setMyBooks] = useState([])
  const [unlockedChapters, setUnlockedChapters] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [purchasing, setPurchasing] = useState(false)

  const [bookForm, setBookForm] = useState({
    title: '', author: '', description: '', price: '', stock: '', pageCount: '', isbn: '', categoryId: '',
  })
  const [cover, setCover] = useState(null)
  const [submittingBook, setSubmittingBook] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [ordersData, unlockedData, cats] = await Promise.all([
          listOrders(),
          getUnlockedChapters(),
          listCategories(),
        ])
        if (!active) return
        setOrders(ordersData)
        setUnlockedChapters(unlockedData)
        setCategories(cats)

        if (isSeller) {
          const booksData = await listBooks({ limit: 100 })
          if (active) setMyBooks(booksData.books.filter((b) => b.sellerId === user.id))
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [isSeller, user?.id])

  async function handlePurchaseTokens(amount) {
    setPurchasing(true)
    try {
      const { tokenBalance } = await purchaseTokens(amount)
      updateProfile({ tokenBalance })
      toast.success(`Purchased ${amount} tokens!`)
    } catch (err) {
      /* handled globally */
    } finally {
      setPurchasing(false)
    }
  }

  function updateBookForm(field, value) {
    setBookForm((f) => ({ ...f, [field]: value }))
  }

  async function handleCreateBook(e) {
    e.preventDefault()
    if (!bookForm.title || !bookForm.author || !bookForm.description || !bookForm.price || !bookForm.categoryId) {
      return toast.error('Please fill in all required fields.')
    }
    setSubmittingBook(true)
    try {
      const formData = new FormData()
      Object.entries(bookForm).forEach(([key, value]) => {
        if (value !== '') formData.append(key, value)
      })
      if (cover) formData.append('cover', cover)

      const newBook = await createBook(formData)
      setMyBooks((prev) => [newBook, ...prev])
      setBookForm({ title: '', author: '', description: '', price: '', stock: '', pageCount: '', isbn: '', categoryId: '' })
      setCover(null)
      toast.success(`"${newBook.title}" listed successfully!`)
    } catch (err) {
      /* handled globally */
    } finally {
      setSubmittingBook(false)
    }
  }

  return (
    <Layout>
      <div className="container py-8">
        {/* Profile header */}
        <div className="mb-8 flex flex-col items-start justify-between gap-4 rounded-lg border bg-card p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <UserIcon className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-xl font-bold">{user?.name}</h1>
              <p className="text-sm text-muted-foreground">{user?.email} &middot; {user?.role}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-md border px-4 py-2">
            <Coins className="h-5 w-5 text-secondary" />
            <span className="font-semibold">{user?.tokenBalance ?? 0} tokens</span>
          </div>
        </div>

        {/* Token top-up */}
        <Card className="mb-8">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Buy Tokens</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {TOKEN_PACKAGES.map((amount) => (
              <Button key={amount} variant="outline" size="sm" disabled={purchasing} onClick={() => handlePurchaseTokens(amount)}>
                {purchasing && <Loader2 className="h-3 w-3 animate-spin" />}
                +{amount} tokens
              </Button>
            ))}
          </CardContent>
        </Card>

        {loading ? (
          <p className="text-muted-foreground">Loading dashboard...</p>
        ) : (
          <Tabs defaultValue="orders">
            <TabsList>
              <TabsTrigger value="orders"><Package className="mr-1.5 h-4 w-4" /> Orders</TabsTrigger>
              {isSeller && <TabsTrigger value="selling"><BookOpen className="mr-1.5 h-4 w-4" /> Selling</TabsTrigger>}
              <TabsTrigger value="unlocked"><Unlock className="mr-1.5 h-4 w-4" /> Unlocked Chapters</TabsTrigger>
            </TabsList>

            {/* Orders */}
            <TabsContent value="orders">
              {orders.length === 0 ? (
                <p className="text-muted-foreground">You haven&apos;t placed any orders yet.</p>
              ) : (
                <div className="space-y-3">
                  {orders.map((order) => (
                    <div key={order.id} className="rounded-lg border p-4">
                      <div className="flex items-center justify-between">
                        <p className="font-medium">Order #{order.id.slice(0, 8)}</p>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">{order.status}</span>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {order.items.length} item(s) &middot; {new Date(order.createdAt).toLocaleDateString()}
                      </p>
                      <p className="mt-1 font-semibold text-primary">{formatBDT(order.totalAmount)}</p>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Selling */}
            {isSeller && (
              <TabsContent value="selling">
                <div className="grid gap-8 md:grid-cols-[1fr_360px]">
                  <div>
                    <h2 className="mb-3 font-semibold">Your Listed Books ({myBooks.length})</h2>
                    {myBooks.length === 0 ? (
                      <p className="text-muted-foreground">You haven&apos;t listed any books yet — use the form to add one.</p>
                    ) : (
                      <div className="space-y-3">
                        {myBooks.map((book) => (
                          <Link key={book.id} to={`/books/${book.id}`} className="flex items-center gap-3 rounded-lg border p-3 hover:bg-muted">
                            <div className="h-14 w-11 flex-shrink-0 overflow-hidden rounded bg-muted">
                              {book.coverImage && <img src={book.coverImage} alt={book.title} className="h-full w-full object-cover" />}
                            </div>
                            <div className="flex-1">
                              <p className="font-medium">{book.title}</p>
                              <p className="text-xs text-muted-foreground">Stock: {book.stock} &middot; Sold: {book.salesCount}</p>
                            </div>
                            <span className="font-semibold text-primary">{formatBDT(book.price)}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-base"><Plus className="h-4 w-4" /> List a New Book</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <form onSubmit={handleCreateBook} className="space-y-3">
                        <div>
                          <Label htmlFor="db-title">Title *</Label>
                          <Input id="db-title" value={bookForm.title} onChange={(e) => updateBookForm('title', e.target.value)} />
                        </div>
                        <div>
                          <Label htmlFor="db-author">Author *</Label>
                          <Input id="db-author" value={bookForm.author} onChange={(e) => updateBookForm('author', e.target.value)} />
                        </div>
                        <div>
                          <Label htmlFor="db-desc">Description *</Label>
                          <Textarea id="db-desc" value={bookForm.description} onChange={(e) => updateBookForm('description', e.target.value)} />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label htmlFor="db-price">Price (BDT) *</Label>
                            <Input id="db-price" type="number" min="0" value={bookForm.price} onChange={(e) => updateBookForm('price', e.target.value)} />
                          </div>
                          <div>
                            <Label htmlFor="db-stock">Stock</Label>
                            <Input id="db-stock" type="number" min="0" value={bookForm.stock} onChange={(e) => updateBookForm('stock', e.target.value)} />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label htmlFor="db-pages">Page Count</Label>
                            <Input id="db-pages" type="number" min="0" value={bookForm.pageCount} onChange={(e) => updateBookForm('pageCount', e.target.value)} />
                          </div>
                          <div>
                            <Label htmlFor="db-isbn">ISBN</Label>
                            <Input id="db-isbn" value={bookForm.isbn} onChange={(e) => updateBookForm('isbn', e.target.value)} />
                          </div>
                        </div>
                        <div>
                          <Label htmlFor="db-category">Category *</Label>
                          <Select id="db-category" value={bookForm.categoryId} onChange={(e) => updateBookForm('categoryId', e.target.value)}>
                            <option value="">Select a category</option>
                            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </Select>
                        </div>
                        <div>
                          <Label htmlFor="db-cover">Cover Image</Label>
                          <input
                            id="db-cover"
                            type="file"
                            accept="image/*"
                            onChange={(e) => setCover(e.target.files?.[0] || null)}
                            className="block w-full text-sm"
                          />
                        </div>
                        <Button type="submit" className="w-full" disabled={submittingBook}>
                          {submittingBook && <Loader2 className="h-4 w-4 animate-spin" />}
                          {submittingBook ? 'Listing...' : 'List Book'}
                        </Button>
                      </form>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            )}

            {/* Unlocked chapters */}
            <TabsContent value="unlocked">
              {unlockedChapters.length === 0 ? (
                <p className="text-muted-foreground">You haven&apos;t unlocked any early-access chapters yet.</p>
              ) : (
                <div className="space-y-2">
                  {unlockedChapters.map((u) => (
                    <Link
                      key={u.id}
                      to={`/read/${u.chapter.bookId}/${u.chapter.id}`}
                      className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted"
                    >
                      <span className="font-medium">Ch. {u.chapter.chapterNumber}: {u.chapter.title}</span>
                      <span className="text-xs text-muted-foreground">
                        Unlocked {new Date(u.unlockedAt).toLocaleDateString()}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </Layout>
  )
}
