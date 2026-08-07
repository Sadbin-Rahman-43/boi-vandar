const express = require('express')
const { getChapter, checkAccess, unlockChapter } = require('../controllers/chapters.controller')
const authMiddleware = require('../middleware/auth.middleware')

const router = express.Router()

router.use(authMiddleware) // all chapter routes require auth

router.get('/:chapterId', getChapter)
router.get('/:chapterId/access', checkAccess)
router.post('/:chapterId/unlock', unlockChapter)

module.exports = router
