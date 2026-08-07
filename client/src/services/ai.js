/**
 * AI service — wraps /api/ai/* endpoints (chatbot + seller pricing suggestion).
 */
import api from './api'

/**
 * @param {string} message
 * @param {Array<{role: 'user'|'model', text: string}>} [history] - last 5 turns
 * @returns {Promise<{response: string, fallback?: boolean}>}
 */
export async function sendChatMessage(message, history = []) {
  const { data } = await api.post('/ai/chat', { message, history })
  return data.data
}

/**
 * @param {string} bookId
 * @returns {Promise<{suggestedPrice: number, minPrice: number, maxPrice: number, rationale: string}>}
 */
export async function getPricingSuggestion(bookId) {
  const { data } = await api.get(`/ai/pricing/suggest/${bookId}`)
  return data.data
}
