/**
 * Auth utility functions: password hashing (bcrypt) and JWT sign/verify.
 * Kept separate from middleware so they're independently unit-testable
 * (see server/src/__tests__/auth.test.js).
 */
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')

const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10)
const JWT_EXPIRY = '7d'

/**
 * Hash a plaintext password.
 * @param {string} password
 * @returns {Promise<string>} bcrypt hash
 */
async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS)
}

/**
 * Compare a plaintext password against a bcrypt hash.
 * @param {string} password
 * @param {string} hash
 * @returns {Promise<boolean>}
 */
async function comparePassword(password, hash) {
  return bcrypt.compare(password, hash)
}

/**
 * Sign a JWT for a given user payload (7 day expiry).
 * @param {{id: string, email: string, role: string}} payload
 * @returns {string} JWT
 */
function signToken(payload) {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET is not configured')
  return jwt.sign(payload, secret, { expiresIn: JWT_EXPIRY })
}

/**
 * Verify a JWT and return its decoded payload.
 * @param {string} token
 * @returns {object} decoded payload
 * @throws if invalid/expired
 */
function verifyToken(token) {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET is not configured')
  return jwt.verify(token, secret)
}

/**
 * Extract a Bearer token from an Authorization header value.
 * @param {string|undefined} authHeader - e.g. "Bearer xyz123"
 * @returns {string|null}
 */
function extractBearerToken(authHeader) {
  if (!authHeader || typeof authHeader !== 'string') return null
  const parts = authHeader.split(' ')
  if (parts.length !== 2 || parts[0] !== 'Bearer') return null
  return parts[1] || null
}

module.exports = {
  hashPassword,
  comparePassword,
  signToken,
  verifyToken,
  extractBearerToken,
}
