/**
 * Books controller: catalog listing/search/filter/sort, top books,
 * book detail (with chapters + reviews), CRUD, and reviews.
 */
const prisma = require('../utils/prisma')
const { sendSuccess, sendError } = require('../utils/response')
const asyncHandler = require('../utils/asyncHandler')

/**
 * GET /api/books
 * Query: search, category, minPrice, maxPrice, sortBy, page, limit
 * sortBy: newest | price_asc | price_desc | top_rated | most_popular
 */
const listBooks = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    minPrice,
    maxPrice,
    sortBy = 'newest',
    page = '1',
    limit = '12',
  } = req.query

  const pageNum = Math.max(1, parseInt(page, 10) || 1)
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12))

  const where = {}

  if (search && search.trim()) {
    where.OR = [
      { title: { contains: search.trim(), mode: 'insensitive' } },
      { author: { contains: search.trim(), mode: 'insensitive' } },
      { isbn: { contains: search.trim(), mode: 'insensitive' } },
    ]
  }

  if (category) {
    where.categoryId = category
  }

  if (minPrice || maxPrice) {
    where.price = {}
    if (minPrice) where.price.gte = parseFloat(minPrice)
    if (maxPrice) where.price.lte = parseFloat(maxPrice)
  }

  let orderBy
  switch (sortBy) {
    case 'price_asc':
      orderBy = { price: 'asc' }
      break
    case 'price_desc':
      orderBy = { price: 'desc' }
      break
    case 'top_rated':
      orderBy = { avgRating: 'desc' }
      break
    case 'most_popular':
      orderBy = { salesCount: 'desc' }
      break
    case 'newest':
    default:
      orderBy = { createdAt: 'desc' }
  }

  const [books, total] = await Promise.all([
    prisma.book.findMany({
      where,
      orderBy,
      skip: (pageNum - 1) * limitNum,
      take: limitNum,
      include: { category: { select: { id: true, name: true } } },
    }),
    prisma.book.count({ where }),
  ])

  return sendSuccess(res, {
    books,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  })
})

/** GET /api/books/top — top books overall by salesCount + avgRating */
const listTopBooks = asyncHandler(async (req, res) => {
  const limitNum = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10))
  const books = await prisma.book.findMany({
    orderBy: [{ salesCount: 'desc' }, { avgRating: 'desc' }],
    take: limitNum,
    include: { category: { select: { id: true, name: true } } },
  })
  return sendSuccess(res, books)
})

/** GET /api/books/top/:category — top books within a category */
const listTopBooksByCategory = asyncHandler(async (req, res) => {
  const { category } = req.params
  const limitNum = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10))

  // Allow lookup by category id or name for convenience.
  const cat = await prisma.category.findFirst({
    where: { OR: [{ id: category }, { name: category }] },
  })
  if (!cat) {
    return sendError(res, 'Category not found.', 404)
  }

  const books = await prisma.book.findMany({
    where: { categoryId: cat.id },
    orderBy: [{ salesCount: 'desc' }, { avgRating: 'desc' }],
    take: limitNum,
    include: { category: { select: { id: true, name: true } } },
  })
  return sendSuccess(res, books)
})

/** GET /api/books/:id — book + chapters + reviews */
const getBookById = asyncHandler(async (req, res) => {
  const { id } = req.params
  const book = await prisma.book.findUnique({
    where: { id },
    include: {
      category: { select: { id: true, name: true } },
      seller: { select: { id: true, name: true } },
      chapters: {
        orderBy: { chapterNumber: 'asc' },
        select: {
          id: true,
          title: true,
          chapterNumber: true,
          contentSummary: true,
          isEarlyAccess: true,
          tokenCost: true,
          unlocksAt: true,
          // content intentionally omitted from listing — fetched via Reader/access check
        },
      },
      reviews: {
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, name: true } } },
      },
    },
  })

  if (!book) {
    return sendError(res, 'Book not found.', 404)
  }

  return sendSuccess(res, book)
})

/**
 * POST /api/books (Seller/Admin)
 * Body: title, author, description, price, stock, pageCount?, isbn?, categoryId
 * Optional multipart file field "cover" for cover image.
 */
const createBook = asyncHandler(async (req, res) => {
  const { title, author, description, price, stock, pageCount, isbn, categoryId } = req.body

  if (!title || !author || !description || price === undefined || !categoryId) {
    return sendError(res, 'title, author, description, price, and categoryId are required.', 400)
  }

  const category = await prisma.category.findUnique({ where: { id: categoryId } })
  if (!category) {
    return sendError(res, 'Invalid categoryId — category does not exist.', 400)
  }

  const coverImage = req.file ? `/uploads/${req.file.filename}` : null

  const book = await prisma.book.create({
    data: {
      title,
      author,
      description,
      price: parseFloat(price),
      stock: stock !== undefined ? parseInt(stock, 10) : 0,
      pageCount: pageCount ? parseInt(pageCount, 10) : null,
      isbn: isbn || null,
      coverImage,
      categoryId,
      sellerId: req.user.id,
    },
  })

  return sendSuccess(res, book, 201)
})

/** PUT /api/books/:id (Owner seller/Admin) */
const updateBook = asyncHandler(async (req, res) => {
  const { id } = req.params
  const book = await prisma.book.findUnique({ where: { id } })
  if (!book) {
    return sendError(res, 'Book not found.', 404)
  }

  const isOwner = book.sellerId === req.user.id
  const isAdmin = req.user.role === 'ADMIN'
  if (!isOwner && !isAdmin) {
    return sendError(res, 'You do not have permission to update this book.', 403)
  }

  const { title, author, description, price, stock, pageCount, isbn, categoryId } = req.body
  const data = {}
  if (title !== undefined) data.title = title
  if (author !== undefined) data.author = author
  if (description !== undefined) data.description = description
  if (price !== undefined) data.price = parseFloat(price)
  if (stock !== undefined) data.stock = parseInt(stock, 10)
  if (pageCount !== undefined) data.pageCount = pageCount ? parseInt(pageCount, 10) : null
  if (isbn !== undefined) data.isbn = isbn
  if (categoryId !== undefined) data.categoryId = categoryId
  if (req.file) data.coverImage = `/uploads/${req.file.filename}`

  const updated = await prisma.book.update({ where: { id }, data })
  return sendSuccess(res, updated)
})

/** DELETE /api/books/:id (Admin only) */
const deleteBook = asyncHandler(async (req, res) => {
  const { id } = req.params
  const book = await prisma.book.findUnique({ where: { id } })
  if (!book) {
    return sendError(res, 'Book not found.', 404)
  }
  await prisma.book.delete({ where: { id } })
  return sendSuccess(res, { message: 'Book deleted successfully.' })
})

/** GET /api/books/:id/reviews */
const listReviews = asyncHandler(async (req, res) => {
  const { id } = req.params
  const book = await prisma.book.findUnique({ where: { id } })
  if (!book) {
    return sendError(res, 'Book not found.', 404)
  }
  const reviews = await prisma.review.findMany({
    where: { bookId: id },
    orderBy: { createdAt: 'desc' },
    include: { user: { select: { id: true, name: true } } },
  })
  return sendSuccess(res, reviews)
})

/** POST /api/books/:id/reviews — Body: { rating, comment } */
const addReview = asyncHandler(async (req, res) => {
  const { id } = req.params
  const { rating, comment } = req.body

  const book = await prisma.book.findUnique({ where: { id } })
  if (!book) {
    return sendError(res, 'Book not found.', 404)
  }

  const ratingNum = parseInt(rating, 10)
  if (!ratingNum || ratingNum < 1 || ratingNum > 5) {
    return sendError(res, 'Rating must be an integer between 1 and 5.', 400)
  }
  if (!comment || !comment.trim()) {
    return sendError(res, 'Comment is required.', 400)
  }

  const existing = await prisma.review.findFirst({ where: { bookId: id, userId: req.user.id } })
  if (existing) {
    return sendError(res, 'You have already reviewed this book.', 409)
  }

  const review = await prisma.review.create({
    data: { bookId: id, userId: req.user.id, rating: ratingNum, comment: comment.trim() },
  })

  // Recalculate avgRating
  const allReviews = await prisma.review.findMany({ where: { bookId: id } })
  const avg = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length
  await prisma.book.update({ where: { id }, data: { avgRating: avg } })

  return sendSuccess(res, review, 201)
})

module.exports = {
  listBooks,
  listTopBooks,
  listTopBooksByCategory,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
  listReviews,
  addReview,
}
