/**
 * Gemini AI integration — chatbot (literary assistant) and seller
 * pricing-suggestion logic. Uses @google/generative-ai with model
 * "gemini-pro". All calls are wrapped with a timeout and gracefully
 * degrade (return a friendly fallback) if the API key is missing/invalid
 * or the request errors/times out, so the rest of the app keeps working
 * even without a real GEMINI_API_KEY configured.
 */
const { GoogleGenerativeAI } = require('@google/generative-ai')

const AI_TIMEOUT_MS = 15000
const MODEL_NAME = 'gemini-3-flash-preview'

const CHAT_SYSTEM_PROMPT =
  "You are Boi Vandar's friendly AI literary assistant for an online bookstore in Bangladesh. " +
  'You help readers discover books, answer literary questions, give personalized recommendations, ' +
  'and assist with general support questions about the store. Be concise, helpful, and enthusiastic. ' +
  "If asked about specific inventory you don't have data on, suggest the user browse the Catalog page."

/** @returns {boolean} whether a usable Gemini API key is configured */
function hasApiKey() {
  const key = process.env.GEMINI_API_KEY
  return Boolean(key && key.trim() && key !== 'your-google-gemini-api-key-here')
}

/** Lazily build a GoogleGenerativeAI client using the current env key. */
function getClient() {
  return new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
}

/**
 * Race a promise against a timeout, rejecting with 'AI_TIMEOUT' if exceeded.
 * @param {Promise} promise
 * @param {number} ms
 */
function withTimeout(promise, ms = AI_TIMEOUT_MS) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('AI_TIMEOUT')), ms)),
  ])
}

/**
 * Chat with the Boi Vandar AI assistant.
 * @param {string} message - the user's latest message
 * @param {Array<{role: 'user'|'model', text: string}>} history - prior turns (already trimmed to last 5)
 * @returns {Promise<{response: string, fallback?: boolean}>}
 */
async function chat(message, history = []) {
  if (!hasApiKey()) {
    return {
      response:
        "Hi! I'm the Boi Vandar assistant. (AI features are running in demo mode right now — " +
        'the store owner needs to configure a GEMINI_API_KEY.) In the meantime, try browsing our ' +
        'Catalog page or searching for an author/title you love!',
      fallback: true,
    }
  }

  try {
    const genAI = getClient()
    const model = genAI.getGenerativeModel({ model: MODEL_NAME, systemInstruction: CHAT_SYSTEM_PROMPT })

    const firstUserIdx = history.findIndex((turn) => turn.role === 'user')
    const validHistory = firstUserIdx === -1 ? [] : history.slice(firstUserIdx)

    const chatSession = model.startChat({
      history: validHistory.map((turn) => ({
        role: turn.role === 'assistant' || turn.role === 'model' ? 'model' : 'user',
        parts: [{ text: turn.text }],
      })),
    })

    const result = await withTimeout(chatSession.sendMessage(message))
    const text = result.response.text()
    return { response: text }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('AI chat error:', err.message)
    return {
      response:
        "Sorry, I'm having trouble connecting right now. Please try again in a moment, or browse our Catalog in the meantime!",
      fallback: true,
    }
  }
}

/**
 * Suggest a competitive price for a book based on comparable listings.
 * @param {object} book - the target book (title, author, price, category, salesCount, avgRating)
 * @param {Array<object>} comparables - 5-10 comparable books in the same category
 * @returns {Promise<{suggestedPrice: number, minPrice: number, maxPrice: number, rationale: string, fallback?: boolean}>}
 */
async function suggestPricing(book, comparables = []) {
  // Simple heuristic fallback (used when no API key, or on AI error).
  const fallbackSuggestion = () => {
    const prices = comparables.map((b) => Number(b.price)).filter((p) => !Number.isNaN(p) && p > 0)
    const currentPrice = Number(book.price) || 0
    const avg = prices.length ? prices.reduce((s, p) => s + p, 0) / prices.length : currentPrice || 150
    const suggested = Math.min(200, Math.round(avg))
    return {
      suggestedPrice: suggested,
      minPrice: Math.max(50, Math.round(suggested * 0.85)),
      maxPrice: Math.min(200, Math.round(suggested * 1.15)),
      rationale:
        'Estimated from comparable book prices in the same category, capped near the 200 BDT ' +
        'strategic ceiling for strong local market visibility. (AI pricing unavailable — heuristic estimate.)',
      fallback: true,
    }
  }

  if (!hasApiKey()) {
    return fallbackSuggestion()
  }

  try {
    const genAI = getClient()
    const model = genAI.getGenerativeModel({ model: MODEL_NAME })

    const prompt = `You are a pricing analyst for "Boi Vandar", an online bookstore in Bangladesh where prices are in BDT (Bangladeshi Taka).

Target book:
- Title: ${book.title}
- Author: ${book.author}
- Category: ${book.category?.name || 'Unknown'}
- Current price: ${book.price} BDT
- Sales count: ${book.salesCount ?? 0}
- Average rating: ${book.avgRating ?? 0}

Comparable books in the same category:
${comparables.map((b) => `- "${b.title}" by ${b.author}: ${b.price} BDT (sales: ${b.salesCount ?? 0}, rating: ${b.avgRating ?? 0})`).join('\n') || '(no comparables found)'}

Consider a strategic price ceiling of 200 BDT for strong local market visibility — prices at or below
200 BDT tend to sell significantly better in this market. Recommend a competitive price for the target book.

Respond with STRICT JSON only, no markdown, no extra text, matching exactly this shape:
{"suggestedPrice": <number>, "minPrice": <number>, "maxPrice": <number>, "rationale": "<short explanation>"}`

    const result = await withTimeout(model.generateContent(prompt))
    const text = result.response.text().trim()

    // Strip potential markdown code fences before parsing.
    const jsonText = text.replace(/^```json\s*/i, '').replace(/^```\s*/, '').replace(/```\s*$/, '')
    const parsed = JSON.parse(jsonText)

    if (
      typeof parsed.suggestedPrice !== 'number' ||
      typeof parsed.minPrice !== 'number' ||
      typeof parsed.maxPrice !== 'number' ||
      typeof parsed.rationale !== 'string'
    ) {
      throw new Error('Malformed AI pricing response')
    }

    return parsed
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('AI pricing error:', err.message)
    return fallbackSuggestion()
  }
}

module.exports = { chat, suggestPricing, hasApiKey }
