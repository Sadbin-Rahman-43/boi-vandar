import { useEffect, useRef, useState } from 'react'
import { Send, Sparkles, BookOpen, Loader2 } from 'lucide-react'
import Layout from '../components/layout/Layout'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { sendChatMessage } from '../services/ai'
import { cn } from '../lib/utils'

const SUGGESTED_QUERIES = [
  'Recommend a book under 200 BDT',
  'What are the best-selling Bengali novels?',
  'Suggest something similar to a classic mystery',
  'How does the chapter unlock system work?',
]

/**
 * /chat — AI literary assistant chat thread. Maintains a rolling history
 * (role/text pairs) sent to the backend so Gemini keeps conversational
 * context; shows a typing indicator while awaiting the response and
 * gracefully surfaces demo-mode fallback replies.
 */
export default function Chat() {
  const [messages, setMessages] = useState([
    {
      role: 'model',
      text: "Hi! I'm the Boi Vandar AI assistant 📚 Ask me for book recommendations, literary questions, or help using the store!",
    },
  ])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  async function sendMessage(text) {
    const trimmed = text.trim()
    if (!trimmed || sending) return

    const history = messages.slice(-5)
    const firstUserIdx = history.findIndex((m) => m.role === 'user')
    const trimmedHistory = (firstUserIdx === -1 ? [] : history.slice(firstUserIdx)).map((m) => ({
      role: m.role,
      text: m.text,
    }))
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }])
    setInput('')
    setSending(true)

    try {
      const result = await sendChatMessage(trimmed, trimmedHistory)
      setMessages((prev) => [...prev, { role: 'model', text: result.response, fallback: result.fallback }])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'model', text: "Sorry, something went wrong. Please try again.", fallback: true },
      ])
    } finally {
      setSending(false)
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    sendMessage(input)
  }

  return (
    <Layout>
      <div className="container flex flex-col py-8" style={{ minHeight: 'calc(100vh - 200px)' }}>
        <div className="mb-4 flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-secondary" />
          <h1 className="text-2xl font-bold">AI Literary Assistant</h1>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto rounded-lg border bg-card p-4">
          {messages.map((m, i) => (
            <div key={i} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
              <div
                className={cn(
                  'flex max-w-[80%] items-start gap-2 rounded-lg px-4 py-2.5 text-sm',
                  m.role === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-foreground'
                )}
              >
                {m.role === 'model' && <BookOpen className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />}
                <div>
                  <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
                  {m.fallback && (
                    <p className="mt-1 text-[10px] italic opacity-70">(demo mode — AI unavailable)</p>
                  )}
                </div>
              </div>
            </div>
          ))}
          {sending && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-lg bg-muted px-4 py-2.5 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Typing...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {messages.length <= 1 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTED_QUERIES.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="rounded-full border px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask me anything about books..."
            disabled={sending}
          />
          <Button type="submit" disabled={sending || !input.trim()} className="gap-1.5">
            <Send className="h-4 w-4" /> Send
          </Button>
        </form>
      </div>
    </Layout>
  )
}
