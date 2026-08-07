/**
 * Categories controller: list + create (admin only).
 */
const prisma = require('../utils/prisma')
const { sendSuccess, sendError } = require('../utils/response')
const asyncHandler = require('../utils/asyncHandler')

/** GET /api/categories */
const listCategories = asyncHandler(async (req, res) => {
  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { books: true } } },
  })
  return sendSuccess(
    res,
    categories.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      bookCount: c._count.books,
    }))
  )
})

/** POST /api/categories (Admin only). Body: { name, description? } */
const createCategory = asyncHandler(async (req, res) => {
  const { name, description } = req.body
  if (!name || !name.trim()) {
    return sendError(res, 'Category name is required.', 400)
  }

  const existing = await prisma.category.findUnique({ where: { name: name.trim() } })
  if (existing) {
    return sendError(res, 'A category with this name already exists.', 409)
  }

  const category = await prisma.category.create({
    data: { name: name.trim(), description: description || null },
  })
  return sendSuccess(res, category, 201)
})

module.exports = { listCategories, createCategory }
