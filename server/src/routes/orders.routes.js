const express = require('express')
const { listOrders, getOrderById, updateOrderStatus } = require('../controllers/orders.controller')
const authMiddleware = require('../middleware/auth.middleware')
const requireRole = require('../middleware/role.middleware')

const router = express.Router()

router.use(authMiddleware)

router.get('/', listOrders)
router.get('/:id', getOrderById)
router.put('/:id/status', requireRole('ADMIN'), updateOrderStatus)

module.exports = router
