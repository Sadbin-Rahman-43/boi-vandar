import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Users, BookOpen, ShoppingBag, DollarSign, Plus, Loader2, History, Tag, Sparkles } from 'lucide-react'
import Layout from '../components/layout/Layout'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Select } from '../components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/tabs'
import {
  getStats, listUsers, updateUserRole, listDiscounts, createDiscount,
  listFridaySales, createFridaySale, listLogs,
} from '../services/admin'
import { formatBDT } from '../lib/utils'

const ROLES = ['USER', 'SELLER', 'ADMIN']

/**
 * /admin — platform stat cards + tabbed Users (role management),
 * Discounts (create/list), Sales Events (Friday sale create/list),
 * and Activity Logs views.
 */
export default function Admin() {
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [discounts, setDiscounts] = useState([])
  const [sales, setSales] = useState([])
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)

  const [discountForm, setDiscountForm] = useState({ code: '', percentage: '', expiresAt: '', usageLimit: '' })
  const [creatingDiscount, setCreatingDiscount] = useState(false)
  const [saleForm, setSaleForm] = useState({ name: '', discountPercentage: '', startDate: '', endDate: '' })
  const [creatingSale, setCreatingSale] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([getStats(), listUsers(), listDiscounts(), listFridaySales(), listLogs()])
      .then(([s, u, d, sa, l]) => {
        if (!active) return
        setStats(s)
        setUsers(u)
        setDiscounts(d)
        setSales(sa)
        setLogs(l)
      })
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  async function handleRoleChange(userId, role) {
    try {
      const updated = await updateUserRole(userId, role)
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: updated.role } : u)))
      toast.success('Role updated.')
    } catch (err) {
      /* handled globally */
    }
  }

  async function handleCreateDiscount(e) {
    e.preventDefault()
    if (!discountForm.code.trim() || !discountForm.percentage) return toast.error('Code and percentage are required.')
    setCreatingDiscount(true)
    try {
      const discount = await createDiscount({
        code: discountForm.code,
        percentage: discountForm.percentage,
        expiresAt: discountForm.expiresAt || undefined,
        usageLimit: discountForm.usageLimit || undefined,
      })
      setDiscounts((prev) => [discount, ...prev])
      setDiscountForm({ code: '', percentage: '', expiresAt: '', usageLimit: '' })
      toast.success(`Discount "${discount.code}" created.`)
    } catch (err) {
      /* handled globally */
    } finally {
      setCreatingDiscount(false)
    }
  }

  async function handleCreateSale(e) {
    e.preventDefault()
    if (!saleForm.name.trim() || !saleForm.discountPercentage || !saleForm.startDate || !saleForm.endDate) {
      return toast.error('All fields are required.')
    }
    setCreatingSale(true)
    try {
      const sale = await createFridaySale(saleForm)
      setSales((prev) => [sale, ...prev])
      setSaleForm({ name: '', discountPercentage: '', startDate: '', endDate: '' })
      toast.success(`Sale event "${sale.name}" created.`)
    } catch (err) {
      /* handled globally */
    } finally {
      setCreatingSale(false)
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="container py-16 text-center text-muted-foreground">Loading admin panel...</div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="container py-8">
        <h1 className="mb-6 text-2xl font-bold">Admin Panel</h1>

        {/* Stat cards */}
        <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Card><CardContent className="flex items-center gap-3 p-4">
            <Users className="h-8 w-8 text-primary" />
            <div><p className="text-2xl font-bold">{stats.userCount}</p><p className="text-xs text-muted-foreground">Users</p></div>
          </CardContent></Card>
          <Card><CardContent className="flex items-center gap-3 p-4">
            <BookOpen className="h-8 w-8 text-primary" />
            <div><p className="text-2xl font-bold">{stats.bookCount}</p><p className="text-xs text-muted-foreground">Books</p></div>
          </CardContent></Card>
          <Card><CardContent className="flex items-center gap-3 p-4">
            <ShoppingBag className="h-8 w-8 text-primary" />
            <div><p className="text-2xl font-bold">{stats.orderCount}</p><p className="text-xs text-muted-foreground">Orders</p></div>
          </CardContent></Card>
          <Card><CardContent className="flex items-center gap-3 p-4">
            <DollarSign className="h-8 w-8 text-primary" />
            <div><p className="text-2xl font-bold">{formatBDT(stats.totalRevenue)}</p><p className="text-xs text-muted-foreground">Revenue</p></div>
          </CardContent></Card>
        </div>

        <Tabs defaultValue="users">
          <TabsList>
            <TabsTrigger value="users"><Users className="mr-1.5 h-4 w-4" /> Users</TabsTrigger>
            <TabsTrigger value="discounts"><Tag className="mr-1.5 h-4 w-4" /> Discounts</TabsTrigger>
            <TabsTrigger value="sales"><Sparkles className="mr-1.5 h-4 w-4" /> Sales Events</TabsTrigger>
            <TabsTrigger value="logs"><History className="mr-1.5 h-4 w-4" /> Activity Logs</TabsTrigger>
          </TabsList>

          {/* Users */}
          <TabsContent value="users">
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted text-left">
                  <tr>
                    <th className="p-3">Name</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Tokens</th>
                    <th className="p-3">Role</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-t">
                      <td className="p-3 font-medium">{u.name}</td>
                      <td className="p-3 text-muted-foreground">{u.email}</td>
                      <td className="p-3">{u.tokenBalance}</td>
                      <td className="p-3">
                        <Select value={u.role} onChange={(e) => handleRoleChange(u.id, e.target.value)} className="w-32">
                          {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                        </Select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>

          {/* Discounts */}
          <TabsContent value="discounts">
            <div className="grid gap-8 md:grid-cols-[1fr_320px]">
              <div>
                <h2 className="mb-3 font-semibold">All Discount Codes</h2>
                {discounts.length === 0 ? (
                  <p className="text-muted-foreground">No discount codes created yet.</p>
                ) : (
                  <div className="space-y-2">
                    {discounts.map((d) => (
                      <div key={d.id} className="flex items-center justify-between rounded-lg border p-3">
                        <div>
                          <p className="font-mono font-semibold">{d.code}</p>
                          <p className="text-xs text-muted-foreground">
                            Used {d.timesUsed}{d.usageLimit ? `/${d.usageLimit}` : ''} times
                            {d.expiresAt && ` \u00b7 expires ${new Date(d.expiresAt).toLocaleDateString()}`}
                          </p>
                        </div>
                        <span className="font-bold text-primary">{d.percentage}% off</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <Card>
                <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Plus className="h-4 w-4" /> New Discount Code</CardTitle></CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateDiscount} className="space-y-3">
                    <div>
                      <Label htmlFor="disc-code">Code *</Label>
                      <Input id="disc-code" placeholder="e.g. WELCOME10" value={discountForm.code} onChange={(e) => setDiscountForm((f) => ({ ...f, code: e.target.value }))} />
                    </div>
                    <div>
                      <Label htmlFor="disc-pct">Percentage *</Label>
                      <Input id="disc-pct" type="number" min="1" max="100" value={discountForm.percentage} onChange={(e) => setDiscountForm((f) => ({ ...f, percentage: e.target.value }))} />
                    </div>
                    <div>
                      <Label htmlFor="disc-exp">Expires At (optional)</Label>
                      <Input id="disc-exp" type="date" value={discountForm.expiresAt} onChange={(e) => setDiscountForm((f) => ({ ...f, expiresAt: e.target.value }))} />
                    </div>
                    <div>
                      <Label htmlFor="disc-limit">Usage Limit (optional)</Label>
                      <Input id="disc-limit" type="number" min="1" value={discountForm.usageLimit} onChange={(e) => setDiscountForm((f) => ({ ...f, usageLimit: e.target.value }))} />
                    </div>
                    <Button type="submit" className="w-full" disabled={creatingDiscount}>
                      {creatingDiscount && <Loader2 className="h-4 w-4 animate-spin" />}
                      {creatingDiscount ? 'Creating...' : 'Create Discount'}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Sales Events */}
          <TabsContent value="sales">
            <div className="grid gap-8 md:grid-cols-[1fr_320px]">
              <div>
                <h2 className="mb-3 font-semibold">Friday Sale Events</h2>
                {sales.length === 0 ? (
                  <p className="text-muted-foreground">No sale events created yet.</p>
                ) : (
                  <div className="space-y-2">
                    {sales.map((s) => (
                      <div key={s.id} className="flex items-center justify-between rounded-lg border p-3">
                        <div>
                          <p className="font-semibold">{s.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(s.startDate).toLocaleDateString()} &ndash; {new Date(s.endDate).toLocaleDateString()}
                          </p>
                        </div>
                        <span className="font-bold text-primary">{s.discountPercentage}% off</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <Card>
                <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Plus className="h-4 w-4" /> New Sale Event</CardTitle></CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateSale} className="space-y-3">
                    <div>
                      <Label htmlFor="sale-name">Name *</Label>
                      <Input id="sale-name" placeholder="e.g. Black Friday Book Sale" value={saleForm.name} onChange={(e) => setSaleForm((f) => ({ ...f, name: e.target.value }))} />
                    </div>
                    <div>
                      <Label htmlFor="sale-pct">Discount % *</Label>
                      <Input id="sale-pct" type="number" min="1" max="100" value={saleForm.discountPercentage} onChange={(e) => setSaleForm((f) => ({ ...f, discountPercentage: e.target.value }))} />
                    </div>
                    <div>
                      <Label htmlFor="sale-start">Start Date *</Label>
                      <Input id="sale-start" type="date" value={saleForm.startDate} onChange={(e) => setSaleForm((f) => ({ ...f, startDate: e.target.value }))} />
                    </div>
                    <div>
                      <Label htmlFor="sale-end">End Date *</Label>
                      <Input id="sale-end" type="date" value={saleForm.endDate} onChange={(e) => setSaleForm((f) => ({ ...f, endDate: e.target.value }))} />
                    </div>
                    <Button type="submit" className="w-full" disabled={creatingSale}>
                      {creatingSale && <Loader2 className="h-4 w-4 animate-spin" />}
                      {creatingSale ? 'Creating...' : 'Create Sale Event'}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Activity Logs */}
          <TabsContent value="logs">
            {logs.length === 0 ? (
              <p className="text-muted-foreground">No activity logged yet.</p>
            ) : (
              <div className="space-y-2">
                {logs.map((log) => (
                  <div key={log.id} className="rounded-lg border p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{log.action}</span>
                      <span className="text-xs text-muted-foreground">{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      by {log.admin?.name} &middot; {log.targetType} &middot; {log.details}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  )
}
