const express = require('express')
const {
  listBooks,
  listTopBooks,
  listTopBooksByCategory,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
  listReviews,
  addReview,
} = require('../controllers/books.controller')
const authMiddleware = require('../middleware/auth.middleware')
const requireRole = require('../middleware/role.middleware')
const upload = require('../middleware/upload.middleware')

const router = express.Router()

// IMPORTANT: specific static routes (/top, /top/:category) must be
// registered before the dynamic /:id route to avoid being shadowed.
router.get('/top', listTopBooks)
router.get('/top/:category', listTopBooksByCategory)

router.get('/', listBooks)
router.get('/:id', getBookById)
router.post('/', authMiddleware, requireRole('SELLER', 'ADMIN'), upload.single('cover'), createBook)
router.put('/:id', authMiddleware, upload.single('cover'), updateBook)
router.delete('/:id', authMiddleware, requireRole('ADMIN'), deleteBook)

router.get('/:id/reviews', listReviews)
router.post('/:id/reviews', authMiddleware, addReview)

module.exports = router
