/**
 * Wishlist controller: get, add, remove.
 */
const prisma = require('../utils/prisma')
const { sendSuccess, sendError } = require('../utils/response')
const asyncHandler = require('../utils/asyncHandler')

/** GET /api/wishlist */
const getWishlist = asyncHandler(async (req, res) => {
  const items = await prisma.wishlistItem.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    include: { book: { include: { category: { select: { id: true, name: true } } } } },
  })
  return sendSuccess(res, items)
})

/** POST /api/wishlist/add/:bookId */
const addToWishlist = asyncHandler(async (req, res) => {
  const { bookId } = req.params

  const book = await prisma.book.findUnique({ where: { id: bookId } })
  if (!book) {
    return sendError(res, 'Book not found.', 404)
  }

  const existing = await prisma.wishlistItem.findUnique({
    where: { userId_bookId: { userId: req.user.id, bookId } },
  })
  if (existing) {
    return sendError(res, 'This book is already in your wishlist.', 409)
  }

  const item = await prisma.wishlistItem.create({
    data: { userId: req.user.id, bookId },
    include: { book: true },
  })
  return sendSuccess(res, item, 201)
})

/** DELETE /api/wishlist/remove/:bookId */
const removeFromWishlist = asyncHandler(async (req, res) => {
  const { bookId } = req.params
  const existing = await prisma.wishlistItem.findUnique({
    where: { userId_bookId: { userId: req.user.id, bookId } },
  })
  if (!existing) {
    return sendError(res, 'This book is not in your wishlist.', 404)
  }
  await prisma.wishlistItem.delete({ where: { id: existing.id } })
  return sendSuccess(res, { message: 'Removed from wishlist.' })
})

module.exports = { getWishlist, addToWishlist, removeFromWishlist }
