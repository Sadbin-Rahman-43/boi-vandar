const express = require('express')
const { getBalance, purchaseTokens, listUnlockedChapters } = require('../controllers/tokens.controller')
const authMiddleware = require('../middleware/auth.middleware')

const router = express.Router()

router.use(authMiddleware) // all token routes require auth

router.get('/balance', getBalance)
router.post('/purchase', purchaseTokens)
router.get('/unlocked', listUnlockedChapters)

module.exports = router
