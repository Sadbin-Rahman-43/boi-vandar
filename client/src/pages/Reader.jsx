import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ChevronLeft, ChevronRight, Settings, Lock, ArrowLeft, Loader2, Sun, Moon, BookOpenText } from 'lucide-react'
import { Button } from '../components/ui/button'
import {
  Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '../components/ui/dialog'
import { getChapter, unlockChapter } from '../services/tokens'
import { useAuthStore } from '../store/authStore'
import { cn } from '../lib/utils'

const FONT_FAMILIES = [
  { value: 'serif', label: 'Serif', className: 'font-serif' },
  { value: 'sans', label: 'Sans', className: 'font-sans' },
]
const FONT_SIZES = [
  { value: 'sm', label: 'A', className: 'text-base' },
  { value: 'md', label: 'A', className: 'text-lg' },
  { value: 'lg', label: 'A', className: 'text-xl' },
]
const THEMES = [
  { value: 'light', label: 'Light', icon: Sun, className: '' },
  { value: 'sepia', label: 'Sepia', icon: BookOpenText, className: 'sepia' },
  { value: 'dark', label: 'Dark', icon: Moon, className: 'dark' },
]

/**
 * /read/:bookId/:chapterId — distraction-free chapter reader with a top
 * bar (back/title/prev-next/settings), font family/size + light/dark/sepia
 * theme controls (scoped to the reader container so the rest of the app
 * keeps its own theme), and an unlock dialog spending tokens when the
 * chapter is early-access and not yet owned.
 */
export default function Reader() {
  const { bookId, chapterId } = useParams()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const updateProfile = useAuthStore((s) => s.updateProfile)

  const [chapter, setChapter] = useState(null)
  const [loading, setLoading] = useState(true)
  const [unlocking, setUnlocking] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [fontFamily, setFontFamily] = useState('serif')
  const [fontSize, setFontSize] = useState('md')
  const [theme, setTheme] = useState('light')

  useEffect(() => {
    let active = true
    setLoading(true)
    getChapter(chapterId)
      .then((data) => active && setChapter(data))
      .catch(() => active && setChapter(null))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [chapterId])

  async function handleUnlock() {
    setUnlocking(true)
    try {
      const result = await unlockChapter(chapterId)
      updateProfile({ tokenBalance: result.tokenBalance })
      toast.success('Chapter unlocked!')
      const refreshed = await getChapter(chapterId)
      setChapter(refreshed)
    } catch (err) {
      /* handled globally */
    } finally {
      setUnlocking(false)
    }
  }

  const fontFamilyClass = FONT_FAMILIES.find((f) => f.value === fontFamily)?.className || 'font-serif'
  const fontSizeClass = FONT_SIZES.find((f) => f.value === fontSize)?.className || 'text-lg'
  const themeClass = THEMES.find((t) => t.value === theme)?.className || ''

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!chapter) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-center">
        <p className="text-muted-foreground">Chapter not found.</p>
        <Link to={`/books/${bookId}`}><Button variant="outline">Back to Book</Button></Link>
      </div>
    )
  }

  return (
    <div className={cn('min-h-screen bg-background text-foreground', themeClass)}>
      {/* Top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b bg-background/95 px-4 py-3 backdrop-blur">
        <Link to={`/books/${chapter.bookId}`} className="flex items-center gap-1.5 text-sm hover:text-primary">
          <ArrowLeft className="h-4 w-4" /> {chapter.bookTitle}
        </Link>
        <p className="hidden text-sm font-medium sm:block">Ch. {chapter.chapterNumber}: {chapter.title}</p>

        <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Reader settings">
              <Settings className="h-5 w-5" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reader Settings</DialogTitle>
            </DialogHeader>
            <div className="space-y-5">
              <div>
                <p className="mb-2 text-sm font-medium">Font Family</p>
                <div className="flex gap-2">
                  {FONT_FAMILIES.map((f) => (
                    <Button
                      key={f.value}
                      variant={fontFamily === f.value ? 'default' : 'outline'}
                      size="sm"
                      className={f.className}
                      onClick={() => setFontFamily(f.value)}
                    >
                      {f.label}
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-sm font-medium">Font Size</p>
                <div className="flex gap-2">
                  {FONT_SIZES.map((f) => (
                    <Button
                      key={f.value}
                      variant={fontSize === f.value ? 'default' : 'outline'}
                      size="sm"
                      className={f.className}
                      onClick={() => setFontSize(f.value)}
                    >
                      {f.label}
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-sm font-medium">Theme</p>
                <div className="flex gap-2">
                  {THEMES.map((t) => {
                    const Icon = t.icon
                    return (
                      <Button
                        key={t.value}
                        variant={theme === t.value ? 'default' : 'outline'}
                        size="sm"
                        className="gap-1.5"
                        onClick={() => setTheme(t.value)}
                      >
                        <Icon className="h-3.5 w-3.5" /> {t.label}
                      </Button>
                    )
                  })}
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-2xl px-6 py-10">
        <h1 className="mb-6 text-center text-2xl font-bold">
          Chapter {chapter.chapterNumber}: {chapter.title}
        </h1>

        {chapter.hasAccess ? (
          <article className={cn('whitespace-pre-wrap leading-relaxed', fontFamilyClass, fontSizeClass)}>
            {chapter.content || chapter.contentSummary || 'No content available for this chapter.'}
          </article>
        ) : (
          <div className="flex flex-col items-center gap-4 rounded-lg border bg-card p-8 text-center">
            <Lock className="h-10 w-10 text-secondary" />
            <h2 className="text-lg font-semibold">This is an early-access chapter</h2>
            {chapter.contentSummary && (
              <p className="text-sm text-muted-foreground">{chapter.contentSummary}</p>
            )}
            <p className="text-sm">
              Unlock for <span className="font-semibold text-secondary">{chapter.tokenCost} tokens</span>
              {' '}(You have {user?.tokenBalance ?? 0})
            </p>
            <Dialog>
              <DialogTrigger asChild>
                <Button className="gap-2"><Lock className="h-4 w-4" /> Unlock Chapter</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Unlock this chapter?</DialogTitle>
                </DialogHeader>
                <p className="text-sm text-muted-foreground">
                  This will spend <strong>{chapter.tokenCost} tokens</strong> from your balance of{' '}
                  <strong>{user?.tokenBalance ?? 0}</strong> tokens to permanently unlock this chapter.
                </p>
                <DialogFooter>
                  <Button onClick={handleUnlock} disabled={unlocking}>
                    {unlocking && <Loader2 className="h-4 w-4 animate-spin" />}
                    {unlocking ? 'Unlocking...' : 'Confirm Unlock'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            {!!user && user.tokenBalance < chapter.tokenCost && (
              <Link to="/dashboard" className="text-xs text-primary hover:underline">
                Not enough tokens — buy more from your Dashboard
              </Link>
            )}
          </div>
        )}

        {/* Prev/Next navigation */}
        <div className="mt-10 flex items-center justify-between border-t pt-6">
          {chapter.prevChapter ? (
            <Button variant="outline" className="gap-1.5" onClick={() => navigate(`/read/${bookId}/${chapter.prevChapter.id}`)}>
              <ChevronLeft className="h-4 w-4" /> Previous
            </Button>
          ) : <div />}
          {chapter.nextChapter ? (
            <Button variant="outline" className="gap-1.5" onClick={() => navigate(`/read/${bookId}/${chapter.nextChapter.id}`)}>
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          ) : <div />}
        </div>
      </div>
    </div>
  )
}
