/**
 * Tokens controller: balance lookup, mock purchase, and listing the
 * current user's unlocked early-access chapters.
 */
const prisma = require('../utils/prisma')
const { sendSuccess, sendError } = require('../utils/response')
const asyncHandler = require('../utils/asyncHandler')

/** GET /api/tokens/balance */
const getBalance = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id }, select: { tokenBalance: true } })
  return sendSuccess(res, { tokenBalance: user.tokenBalance })
})

/**
 * POST /api/tokens/purchase — Body: { amount }
 * Mock purchase: no real payment gateway, just credits tokens and logs
 * a PURCHASE TokenTransaction. amount must be a positive integer.
 */
const purchaseTokens = asyncHandler(async (req, res) => {
  const { amount } = req.body
  const amountNum = parseInt(amount, 10)

  if (!amountNum || amountNum <= 0) {
    return sendError(res, 'amount must be a positive integer.', 400)
  }

  const [updatedUser] = await prisma.$transaction([
    prisma.user.update({
      where: { id: req.user.id },
      data: { tokenBalance: { increment: amountNum } },
    }),
    prisma.tokenTransaction.create({
      data: { userId: req.user.id, amount: amountNum, type: 'PURCHASE' },
    }),
  ])

  return sendSuccess(res, { tokenBalance: updatedUser.tokenBalance }, 201)
})

/** GET /api/tokens/unlocked — current user's unlocked early-access chapters */
const listUnlockedChapters = asyncHandler(async (req, res) => {
  const unlocked = await prisma.unlockedChapter.findMany({
    where: { userId: req.user.id },
    orderBy: { unlockedAt: 'desc' },
    include: {
      chapter: {
        select: { id: true, title: true, chapterNumber: true, bookId: true },
      },
    },
  })
  return sendSuccess(res, unlocked)
})

module.exports = { getBalance, purchaseTokens, listUnlockedChapters }
