/**
 * Admin controller: platform stats, discount codes, Friday sales
 * (including a public "active sale" lookup used by the Home page),
 * user management, and activity logs.
 */
const prisma = require('../utils/prisma')
const { sendSuccess, sendError } = require('../utils/response')
const asyncHandler = require('../utils/asyncHandler')

const VALID_ROLES = ['USER', 'SELLER', 'ADMIN']

/** GET /api/admin/stats — users/books/orders/revenue totals */
const getStats = asyncHandler(async (req, res) => {
  const [userCount, bookCount, orderCount, revenueAgg] = await Promise.all([
    prisma.user.count(),
    prisma.book.count(),
    prisma.order.count(),
    prisma.order.aggregate({
      _sum: { totalAmount: true },
      where: { status: { in: ['PAID', 'SHIPPED', 'DELIVERED'] } },
    }),
  ])

  return sendSuccess(res, {
    userCount,
    bookCount,
    orderCount,
    totalRevenue: Number(revenueAgg._sum.totalAmount || 0),
  })
})

/** POST /api/admin/discounts — Body: { code, percentage, expiresAt?, usageLimit? } */
const createDiscount = asyncHandler(async (req, res) => {
  const { code, percentage, expiresAt, usageLimit } = req.body

  if (!code || !code.trim()) {
    return sendError(res, 'code is required.', 400)
  }
  const pct = parseInt(percentage, 10)
  if (!pct || pct <= 0 || pct > 100) {
    return sendError(res, 'percentage must be an integer between 1 and 100.', 400)
  }

  const existing = await prisma.discountCode.findUnique({ where: { code: code.trim().toUpperCase() } })
  if (existing) {
    return sendError(res, 'A discount code with this name already exists.', 409)
  }

  const discount = await prisma.discountCode.create({
    data: {
      code: code.trim().toUpperCase(),
      percentage: pct,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      usageLimit: usageLimit ? parseInt(usageLimit, 10) : null,
    },
  })

  await prisma.adminLog.create({
    data: {
      adminId: req.user.id,
      action: 'CREATE_DISCOUNT',
      targetType: 'DiscountCode',
      targetId: discount.id,
      details: `Created ${discount.code} (${discount.percentage}%)`,
    },
  })

  return sendSuccess(res, discount, 201)
})

/** GET /api/admin/discounts — list all discount codes */
const listDiscounts = asyncHandler(async (req, res) => {
  const discounts = await prisma.discountCode.findMany({ orderBy: { createdAt: 'desc' } })
  return sendSuccess(res, discounts)
})

/** POST /api/admin/sales/friday — Body: { name, discountPercentage, startDate, endDate } */
const createFridaySale = asyncHandler(async (req, res) => {
  const { name, discountPercentage, startDate, endDate } = req.body

  if (!name || !name.trim()) {
    return sendError(res, 'name is required.', 400)
  }
  const pct = parseInt(discountPercentage, 10)
  if (!pct || pct <= 0 || pct > 100) {
    return sendError(res, 'discountPercentage must be an integer between 1 and 100.', 400)
  }
  if (!startDate || !endDate) {
    return sendError(res, 'startDate and endDate are required.', 400)
  }

  const sale = await prisma.fridaySale.create({
    data: {
      name: name.trim(),
      discountPercentage: pct,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
    },
  })

  await prisma.adminLog.create({
    data: {
      adminId: req.user.id,
      action: 'CREATE_FRIDAY_SALE',
      targetType: 'FridaySale',
      targetId: sale.id,
      details: `Created "${sale.name}" (${sale.discountPercentage}%)`,
    },
  })

  return sendSuccess(res, sale, 201)
})

/** GET /api/admin/sales/friday — list all Friday sale events (admin) */
const listFridaySales = asyncHandler(async (req, res) => {
  const sales = await prisma.fridaySale.findMany({ orderBy: { startDate: 'desc' } })
  return sendSuccess(res, sales)
})

/**
 * GET /api/admin/sales/friday/active — public lookup for the Home page
 * banner. Returns the currently-active sale (isActive + now within
 * [startDate, endDate]), or 404 if none is active.
 */
const getActiveFridaySale = asyncHandler(async (req, res) => {
  const now = new Date()
  const sale = await prisma.fridaySale.findFirst({
    where: { isActive: true, startDate: { lte: now }, endDate: { gte: now } },
    orderBy: { startDate: 'desc' },
  })
  if (!sale) {
    return sendError(res, 'No active Friday sale.', 404)
  }
  return sendSuccess(res, sale)
})

/** GET /api/admin/users — list all users */
const listUsers = asyncHandler(async (req, res) => {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, email: true, role: true, tokenBalance: true, createdAt: true },
  })
  return sendSuccess(res, users)
})

/** PUT /api/admin/users/:id/role — Body: { role } */
const updateUserRole = asyncHandler(async (req, res) => {
  const { id } = req.params
  const { role } = req.body

  if (!VALID_ROLES.includes(role)) {
    return sendError(res, `role must be one of: ${VALID_ROLES.join(', ')}`, 400)
  }

  const user = await prisma.user.findUnique({ where: { id } })
  if (!user) {
    return sendError(res, 'User not found.', 404)
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { role },
    select: { id: true, name: true, email: true, role: true, tokenBalance: true },
  })

  await prisma.adminLog.create({
    data: {
      adminId: req.user.id,
      action: 'UPDATE_USER_ROLE',
      targetType: 'User',
      targetId: id,
      details: `Role changed from ${user.role} to ${role}`,
    },
  })

  return sendSuccess(res, updated)
})

/** GET /api/admin/logs — activity logs */
const listLogs = asyncHandler(async (req, res) => {
  const logs = await prisma.adminLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { admin: { select: { id: true, name: true, email: true } } },
  })
  return sendSuccess(res, logs)
})

module.exports = {
  getStats,
  createDiscount,
  listDiscounts,
  createFridaySale,
  listFridaySales,
  getActiveFridaySale,
  listUsers,
  updateUserRole,
  listLogs,
}
