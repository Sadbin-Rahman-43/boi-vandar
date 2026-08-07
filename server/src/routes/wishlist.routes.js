const express = require('express')
const { getWishlist, addToWishlist, removeFromWishlist } = require('../controllers/wishlist.controller')
const authMiddleware = require('../middleware/auth.middleware')

const router = express.Router()

router.use(authMiddleware)

router.get('/', getWishlist)
router.post('/add/:bookId', addToWishlist)
router.delete('/remove/:bookId', removeFromWishlist)

module.exports = router
