/**
 * Orders controller: list user's orders, order detail, admin status update.
 */
const prisma = require('../utils/prisma')
const { sendSuccess, sendError } = require('../utils/response')
const asyncHandler = require('../utils/asyncHandler')

const VALID_STATUSES = ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED']

/** GET /api/orders — current user's orders */
const listOrders = asyncHandler(async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    include: { items: { include: { book: { select: { id: true, title: true, coverImage: true } } } } },
  })
  return sendSuccess(res, orders)
})

/** GET /api/orders/:id */
const getOrderById = asyncHandler(async (req, res) => {
  const { id } = req.params
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: { include: { book: true } }, user: { select: { id: true, name: true, email: true } } },
  })
  if (!order) {
    return sendError(res, 'Order not found.', 404)
  }
  if (order.userId !== req.user.id && req.user.role !== 'ADMIN') {
    return sendError(res, 'You do not have permission to view this order.', 403)
  }
  return sendSuccess(res, order)
})

/** PUT /api/orders/:id/status (Admin only) — Body: { status } */
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.params
  const { status } = req.body

  if (!VALID_STATUSES.includes(status)) {
    return sendError(res, `Status must be one of: ${VALID_STATUSES.join(', ')}`, 400)
  }

  const order = await prisma.order.findUnique({ where: { id } })
  if (!order) {
    return sendError(res, 'Order not found.', 404)
  }

  const updated = await prisma.order.update({ where: { id }, data: { status } })

  await prisma.adminLog.create({
    data: {
      adminId: req.user.id,
      action: 'UPDATE_ORDER_STATUS',
      targetType: 'Order',
      targetId: id,
      details: `Status changed from ${order.status} to ${status}`,
    },
  })

  return sendSuccess(res, updated)
})

module.exports = { listOrders, getOrderById, updateOrderStatus }
