const express = require('express')
const {
  getStats,
  createDiscount,
  listDiscounts,
  createFridaySale,
  listFridaySales,
  getActiveFridaySale,
  listUsers,
  updateUserRole,
  listLogs,
} = require('../controllers/admin.controller')
const authMiddleware = require('../middleware/auth.middleware')
const requireRole = require('../middleware/role.middleware')

const router = express.Router()

// Public: current active Friday sale (used by the Home page banner).
// IMPORTANT: registered before the admin-only middleware below so it
// stays accessible to anonymous visitors.
router.get('/sales/friday/active', getActiveFridaySale)

// Everything else under /admin requires an authenticated ADMIN.
router.use(authMiddleware, requireRole('ADMIN'))

router.get('/stats', getStats)
router.post('/discounts', createDiscount)
router.get('/discounts', listDiscounts)
router.post('/sales/friday', createFridaySale)
router.get('/sales/friday', listFridaySales)
router.get('/users', listUsers)
router.put('/users/:id/role', updateUserRole)
router.get('/logs', listLogs)

module.exports = router
