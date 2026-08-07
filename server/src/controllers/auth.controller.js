/**
 * Auth controller: register, login, current-user profile.
 */
const prisma = require('../utils/prisma')
const { hashPassword, comparePassword, signToken } = require('../utils/auth')
const { sendSuccess, sendError } = require('../utils/response')
const asyncHandler = require('../utils/asyncHandler')

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * POST /api/auth/register
 * Body: { name, email, password, role? }
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body

  if (!name || !email || !password) {
    return sendError(res, 'Name, email, and password are required.', 400)
  }
  if (!EMAIL_REGEX.test(email)) {
    return sendError(res, 'Please provide a valid email address.', 400)
  }
  if (password.length < 6) {
    return sendError(res, 'Password must be at least 6 characters long.', 400)
  }

  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } })
  if (existing) {
    return sendError(res, 'An account with this email already exists.', 409)
  }

  // Only allow self-registration as USER or SELLER; ADMIN must be granted separately.
  const allowedRole = role === 'SELLER' ? 'SELLER' : 'USER'

  const passwordHash = await hashPassword(password)
  const user = await prisma.user.create({
    data: {
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: allowedRole,
    },
  })

  const token = signToken({ id: user.id, email: user.email, role: user.role })

  return sendSuccess(
    res,
    {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        tokenBalance: user.tokenBalance,
      },
    },
    201
  )
})

/**
 * POST /api/auth/login
 * Body: { email, password }
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body

  if (!email || !password) {
    return sendError(res, 'Email and password are required.', 400)
  }

  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } })
  if (!user) {
    return sendError(res, 'Invalid email or password.', 401)
  }

  const isValid = await comparePassword(password, user.passwordHash)
  if (!isValid) {
    return sendError(res, 'Invalid email or password.', 401)
  }

  const token = signToken({ id: user.id, email: user.email, role: user.role })

  return sendSuccess(res, {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      tokenBalance: user.tokenBalance,
    },
  })
})

/**
 * GET /api/auth/me
 * Requires auth middleware.
 */
const me = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } })
  if (!user) {
    return sendError(res, 'User not found.', 404)
  }
  return sendSuccess(res, {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    tokenBalance: user.tokenBalance,
    createdAt: user.createdAt,
  })
})

module.exports = { register, login, me }
