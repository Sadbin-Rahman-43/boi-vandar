/**
 * JWT authentication middleware. Verifies the Bearer token from the
 * Authorization header, loads the current user, and attaches it to
 * req.user. Responds 401 if missing/invalid/expired.
 */
const { verifyToken, extractBearerToken } = require('../utils/auth')
const { sendError } = require('../utils/response')
const prisma = require('../utils/prisma')

async function authMiddleware(req, res, next) {
  try {
    const token = extractBearerToken(req.headers.authorization)
    if (!token) {
      return sendError(res, 'Authentication required. No token provided.', 401)
    }

    let decoded
    try {
      decoded = verifyToken(token)
    } catch (err) {
      return sendError(res, 'Invalid or expired token.', 401)
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.id } })
    if (!user) {
      return sendError(res, 'User no longer exists.', 401)
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      tokenBalance: user.tokenBalance,
    }
    next()
  } catch (err) {
    next(err)
  }
}

module.exports = authMiddleware
