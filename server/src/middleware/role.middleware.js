/**
 * Role-based access middleware factory. Use after authMiddleware.
 * Usage: router.post('/books', authMiddleware, requireRole('SELLER', 'ADMIN'), handler)
 * @param {...string} allowedRoles
 * @returns {import('express').RequestHandler}
 */
const { sendError } = require('../utils/response')

function requireRole(...allowedRoles) {
  return function roleCheck(req, res, next) {
    if (!req.user) {
      return sendError(res, 'Authentication required.', 401)
    }
    if (!allowedRoles.includes(req.user.role)) {
      return sendError(res, 'You do not have permission to perform this action.', 403)
    }
    next()
  }
}

module.exports = requireRole
