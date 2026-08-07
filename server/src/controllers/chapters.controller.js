/**
 * Chapters controller: read-access resolution, token-based unlocking,
 * and fetching chapter content (with prev/next navigation) for the
 * Reader page.
 *
 * Access is granted if ANY of:
 *   - the chapter is not early-access
 *   - the current user is the book's seller
 *   - an UnlockedChapter record already exists for this user+chapter
 *   - now >= chapter.unlocksAt (early-access window has passed)
 * Otherwise the user must spend tokens via POST /unlock.
 */
const prisma = require('../utils/prisma')
const { sendSuccess, sendError } = require('../utils/response')
const asyncHandler = require('../utils/asyncHandler')

/**
 * Resolve whether a user currently has access to a chapter.
 * @param {object} chapter - chapter row (must include bookId, isEarlyAccess, unlocksAt)
 * @param {object} book - parent book row (must include sellerId)
 * @param {string} userId
 * @returns {Promise<{hasAccess: boolean, reason: string}>}
 */
async function resolveAccess(chapter, book, userId) {
  if (!chapter.isEarlyAccess) {
    return { hasAccess: true, reason: 'PUBLIC' }
  }
  if (book.sellerId === userId) {
    return { hasAccess: true, reason: 'SELLER' }
  }
  const unlocked = await prisma.unlockedChapter.findUnique({
    where: { userId_chapterId: { userId, chapterId: chapter.id } },
  })
  if (unlocked) {
    return { hasAccess: true, reason: 'UNLOCKED' }
  }
  if (chapter.unlocksAt && new Date() >= new Date(chapter.unlocksAt)) {
    return { hasAccess: true, reason: 'TIME_ELAPSED' }
  }
  return { hasAccess: false, reason: 'LOCKED' }
}

/** Load a chapter with its parent book, 404 if missing. */
async function loadChapterWithBook(chapterId) {
  const chapter = await prisma.chapter.findUnique({ where: { id: chapterId } })
  if (!chapter) return null
  const book = await prisma.book.findUnique({ where: { id: chapter.bookId } })
  return { chapter, book }
}

/**
 * GET /api/chapters/:chapterId — full chapter for the Reader page.
 * Returns content + prev/next chapter ids only if access is granted;
 * otherwise returns chapter metadata (title, tokenCost) without content
 * so the frontend can render an unlock prompt.
 */
const getChapter = asyncHandler(async (req, res) => {
  const { chapterId } = req.params
  const loaded = await loadChapterWithBook(chapterId)
  if (!loaded) {
    return sendError(res, 'Chapter not found.', 404)
  }
  const { chapter, book } = loaded

  const { hasAccess, reason } = await resolveAccess(chapter, book, req.user.id)

  const siblings = await prisma.chapter.findMany({
    where: { bookId: book.id },
    orderBy: { chapterNumber: 'asc' },
    select: { id: true, chapterNumber: true, title: true },
  })
  const idx = siblings.findIndex((c) => c.id === chapter.id)
  const prevChapter = idx > 0 ? siblings[idx - 1] : null
  const nextChapter = idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : null

  const base = {
    id: chapter.id,
    bookId: chapter.bookId,
    bookTitle: book.title,
    title: chapter.title,
    chapterNumber: chapter.chapterNumber,
    isEarlyAccess: chapter.isEarlyAccess,
    tokenCost: chapter.tokenCost,
    unlocksAt: chapter.unlocksAt,
    hasAccess,
    accessReason: reason,
    prevChapter,
    nextChapter,
  }

  if (!hasAccess) {
    return sendSuccess(res, { ...base, content: null, contentSummary: chapter.contentSummary })
  }

  return sendSuccess(res, { ...base, content: chapter.content, contentSummary: chapter.contentSummary })
})

/** GET /api/chapters/:chapterId/access — lightweight access check */
const checkAccess = asyncHandler(async (req, res) => {
  const { chapterId } = req.params
  const loaded = await loadChapterWithBook(chapterId)
  if (!loaded) {
    return sendError(res, 'Chapter not found.', 404)
  }
  const { chapter, book } = loaded
  const { hasAccess, reason } = await resolveAccess(chapter, book, req.user.id)
  return sendSuccess(res, { hasAccess, reason, tokenCost: chapter.tokenCost })
})

/**
 * POST /api/chapters/:chapterId/unlock — spend tokens to unlock an
 * early-access chapter. Deducts tokenCost from the user's balance,
 * creates an UnlockedChapter record, and logs a TokenTransaction (UNLOCK).
 */
const unlockChapter = asyncHandler(async (req, res) => {
  const { chapterId } = req.params
  const loaded = await loadChapterWithBook(chapterId)
  if (!loaded) {
    return sendError(res, 'Chapter not found.', 404)
  }
  const { chapter, book } = loaded

  const { hasAccess } = await resolveAccess(chapter, book, req.user.id)
  if (hasAccess) {
    return sendError(res, 'You already have access to this chapter.', 409)
  }

  const user = await prisma.user.findUnique({ where: { id: req.user.id } })
  if (user.tokenBalance < chapter.tokenCost) {
    return sendError(
      res,
      `Insufficient tokens. This chapter costs ${chapter.tokenCost} tokens; you have ${user.tokenBalance}.`,
      400
    )
  }

  const [updatedUser] = await prisma.$transaction([
    prisma.user.update({
      where: { id: req.user.id },
      data: { tokenBalance: { decrement: chapter.tokenCost } },
    }),
    prisma.tokenTransaction.create({
      data: { userId: req.user.id, amount: -chapter.tokenCost, type: 'UNLOCK' },
    }),
    prisma.unlockedChapter.create({
      data: { userId: req.user.id, chapterId: chapter.id },
    }),
  ])

  return sendSuccess(res, { tokenBalance: updatedUser.tokenBalance, chapterId: chapter.id }, 201)
})

module.exports = { getChapter, checkAccess, unlockChapter }
