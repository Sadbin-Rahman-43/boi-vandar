/**
 * Cart controller: get cart, add item, update quantity, remove item, checkout.
 */
const prisma = require('../utils/prisma')
const { sendSuccess, sendError } = require('../utils/response')
const asyncHandler = require('../utils/asyncHandler')

/** Ensure a Cart row exists for this user, return it. */
async function getOrCreateCart(userId) {
  let cart = await prisma.cart.findUnique({ where: { userId } })
  if (!cart) {
    cart = await prisma.cart.create({ data: { userId } })
  }
  return cart
}

/** Build the cart response shape with items + book details + total. */
async function buildCartResponse(cartId) {
  const items = await prisma.cartItem.findMany({
    where: { cartId },
    include: { book: { include: { category: { select: { id: true, name: true } } } } },
  })
  const total = items.reduce((sum, item) => sum + Number(item.book.price) * item.quantity, 0)
  return { items, total }
}

/** GET /api/cart */
const getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user.id)
  const data = await buildCartResponse(cart.id)
  return sendSuccess(res, data)
})

/** POST /api/cart/add/:bookId — Body: { quantity? } */
const addToCart = asyncHandler(async (req, res) => {
  const { bookId } = req.params
  const quantity = Math.max(1, parseInt(req.body.quantity, 10) || 1)

  const book = await prisma.book.findUnique({ where: { id: bookId } })
  if (!book) {
    return sendError(res, 'Book not found.', 404)
  }
  if (book.stock < quantity) {
    return sendError(res, `Insufficient stock. Only ${book.stock} left.`, 400)
  }

  const cart = await getOrCreateCart(req.user.id)
  const existingItem = await prisma.cartItem.findFirst({ where: { cartId: cart.id, bookId } })

  if (existingItem) {
    await prisma.cartItem.update({
      where: { id: existingItem.id },
      data: { quantity: existingItem.quantity + quantity },
    })
  } else {
    await prisma.cartItem.create({ data: { cartId: cart.id, bookId, quantity } })
  }

  const data = await buildCartResponse(cart.id)
  return sendSuccess(res, data, 201)
})

/** PUT /api/cart/item/:itemId — Body: { quantity } */
const updateCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params
  const { quantity } = req.body

  const qtyNum = parseInt(quantity, 10)
  if (!qtyNum || qtyNum < 1) {
    return sendError(res, 'Quantity must be a positive integer.', 400)
  }

  const item = await prisma.cartItem.findUnique({ where: { id: itemId }, include: { cart: true, book: true } })
  if (!item || item.cart.userId !== req.user.id) {
    return sendError(res, 'Cart item not found.', 404)
  }
  if (item.book.stock < qtyNum) {
    return sendError(res, `Insufficient stock. Only ${item.book.stock} left.`, 400)
  }

  await prisma.cartItem.update({ where: { id: itemId }, data: { quantity: qtyNum } })
  const data = await buildCartResponse(item.cartId)
  return sendSuccess(res, data)
})

/** DELETE /api/cart/item/:itemId */
const removeCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params
  const item = await prisma.cartItem.findUnique({ where: { id: itemId }, include: { cart: true } })
  if (!item || item.cart.userId !== req.user.id) {
    return sendError(res, 'Cart item not found.', 404)
  }
  await prisma.cartItem.delete({ where: { id: itemId } })
  const data = await buildCartResponse(item.cartId)
  return sendSuccess(res, data)
})

/**
 * POST /api/cart/checkout — creates an Order + OrderItems from current
 * cart contents, decrements stock, increments salesCount, clears cart.
 * Body: { shippingAddress?, discountCode? }
 */
const checkout = asyncHandler(async (req, res) => {
  const { shippingAddress, discountCode } = req.body

  const cart = await getOrCreateCart(req.user.id)
  const items = await prisma.cartItem.findMany({ where: { cartId: cart.id }, include: { book: true } })

  if (items.length === 0) {
    return sendError(res, 'Your cart is empty.', 400)
  }

  // Validate stock availability for all items first.
  for (const item of items) {
    if (item.book.stock < item.quantity) {
      return sendError(res, `Insufficient stock for "${item.book.title}". Only ${item.book.stock} left.`, 400)
    }
  }

  let subtotal = items.reduce((sum, item) => sum + Number(item.book.price) * item.quantity, 0)

  // Optional discount code
  let appliedDiscount = null
  if (discountCode) {
    const discount = await prisma.discountCode.findUnique({ where: { code: discountCode.trim().toUpperCase() } })
    if (!discount || !discount.isActive) {
      return sendError(res, 'Invalid or inactive discount code.', 400)
    }
    if (discount.expiresAt && new Date() > discount.expiresAt) {
      return sendError(res, 'This discount code has expired.', 400)
    }
    if (discount.usageLimit !== null && discount.timesUsed >= discount.usageLimit) {
      return sendError(res, 'This discount code has reached its usage limit.', 400)
    }
    appliedDiscount = discount
    subtotal = subtotal * (1 - discount.percentage / 100)
  }

  const order = await prisma.$transaction(async (tx) => {
    const createdOrder = await tx.order.create({
      data: {
        userId: req.user.id,
        totalAmount: subtotal,
        status: 'PENDING',
        shippingAddress: shippingAddress || null,
        items: {
          create: items.map((item) => ({
            bookId: item.bookId,
            quantity: item.quantity,
            priceAtPurchase: item.book.price,
          })),
        },
      },
      include: { items: true },
    })

    for (const item of items) {
      await tx.book.update({
        where: { id: item.bookId },
        data: { stock: { decrement: item.quantity }, salesCount: { increment: item.quantity } },
      })
    }

    if (appliedDiscount) {
      await tx.discountCode.update({
        where: { id: appliedDiscount.id },
        data: { timesUsed: { increment: 1 } },
      })
    }

    await tx.cartItem.deleteMany({ where: { cartId: cart.id } })

    return createdOrder
  })

  return sendSuccess(res, order, 201)
})

module.exports = { getCart, addToCart, updateCartItem, removeCartItem, checkout }
