const express = require('express')
const { getCart, addToCart, updateCartItem, removeCartItem, checkout } = require('../controllers/cart.controller')
const authMiddleware = require('../middleware/auth.middleware')

const router = express.Router()

router.use(authMiddleware) // all cart routes require auth

router.get('/', getCart)
router.post('/add/:bookId', addToCart)
router.put('/item/:itemId', updateCartItem)
router.delete('/item/:itemId', removeCartItem)
router.post('/checkout', checkout)

module.exports = router
