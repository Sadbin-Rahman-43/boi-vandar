/**
 * AI controller: chatbot endpoint and seller pricing-suggestion endpoint.
 * Delegates the actual Gemini calls to services/ai.service.js.
 */
const prisma = require('../utils/prisma')
const { sendSuccess, sendError } = require('../utils/response')
const asyncHandler = require('../utils/asyncHandler')
const aiService = require('../services/ai.service')

/**
 * POST /api/ai/chat
 * Body: { message, history? } — history: [{role: 'user'|'model', text}], last 5 used.
 */
const chatWithAI = asyncHandler(async (req, res) => {
  const { message, history } = req.body

  if (!message || !message.trim()) {
    return sendError(res, 'message is required.', 400)
  }

  const trimmedHistory = Array.isArray(history) ? history.slice(-5) : []
  const result = await aiService.chat(message.trim(), trimmedHistory)

  return sendSuccess(res, result)
})

/**
 * GET /api/ai/pricing/suggest/:bookId (Seller/Admin)
 * Fetches 5-10 comparable books (same category) and asks Gemini for a
 * strict-JSON pricing suggestion.
 */
const suggestPricing = asyncHandler(async (req, res) => {
  const { bookId } = req.params

  const book = await prisma.book.findUnique({
    where: { id: bookId },
    include: { category: { select: { id: true, name: true } } },
  })
  if (!book) {
    return sendError(res, 'Book not found.', 404)
  }

  const isOwner = book.sellerId === req.user.id
  const isAdmin = req.user.role === 'ADMIN'
  if (!isOwner && !isAdmin) {
    return sendError(res, 'You do not have permission to price this book.', 403)
  }

  const comparables = await prisma.book.findMany({
    where: { categoryId: book.categoryId, id: { not: book.id } },
    orderBy: [{ salesCount: 'desc' }, { avgRating: 'desc' }],
    take: 10,
  })

  const suggestion = await aiService.suggestPricing(book, comparables)
  return sendSuccess(res, suggestion)
})

module.exports = { chatWithAI, suggestPricing }
