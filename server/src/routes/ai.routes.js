const express = require('express')
const { chatWithAI, suggestPricing } = require('../controllers/ai.controller')
const authMiddleware = require('../middleware/auth.middleware')
const requireRole = require('../middleware/role.middleware')

const router = express.Router()

router.post('/chat', chatWithAI) // public — no auth required
router.get('/pricing/suggest/:bookId', authMiddleware, requireRole('SELLER', 'ADMIN'), suggestPricing)

module.exports = router
