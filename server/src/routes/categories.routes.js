const express = require('express')
const { listCategories, createCategory } = require('../controllers/categories.controller')
const authMiddleware = require('../middleware/auth.middleware')
const requireRole = require('../middleware/role.middleware')

const router = express.Router()

router.get('/', listCategories)
router.post('/', authMiddleware, requireRole('ADMIN'), createCategory)

module.exports = router
