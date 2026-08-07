/**
 * auth.test.js — unit tests for password hashing/comparison, JWT
 * sign/verify, and bearer-token extraction (server/src/utils/auth.js).
 */
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key'
process.env.BCRYPT_SALT_ROUNDS = process.env.BCRYPT_SALT_ROUNDS || '4' // faster for tests

const {
  hashPassword,
  comparePassword,
  signToken,
  verifyToken,
  extractBearerToken,
} = require('../utils/auth')

describe('Password hashing (bcrypt)', () => {
  it('hashes a password to a bcrypt hash different from the original', async () => {
    const hash = await hashPassword('MySecret123')
    expect(hash).not.toBe('MySecret123')
    expect(hash).toMatch(/^\$2[aby]\$/)
  })

  it('verifies a correct password against its hash', async () => {
    const hash = await hashPassword('MySecret123')
    const result = await comparePassword('MySecret123', hash)
    expect(result).toBe(true)
  })

  it('rejects an incorrect password against a hash', async () => {
    const hash = await hashPassword('MySecret123')
    const result = await comparePassword('WrongPassword', hash)
    expect(result).toBe(false)
  })

  it('produces different hashes for the same password on repeated calls (salting)', async () => {
    const hash1 = await hashPassword('SamePassword')
    const hash2 = await hashPassword('SamePassword')
    expect(hash1).not.toBe(hash2)
  })
})

describe('JWT sign/verify', () => {
  const payload = { id: 'user-123', email: 'test@example.com', role: 'USER' }

  it('signs a token and verifies it back to the original payload', () => {
    const token = signToken(payload)
    expect(typeof token).toBe('string')
    const decoded = verifyToken(token)
    expect(decoded.id).toBe(payload.id)
    expect(decoded.email).toBe(payload.email)
    expect(decoded.role).toBe(payload.role)
  })

  it('throws when verifying an invalid token', () => {
    expect(() => verifyToken('not.a.valid.token')).toThrow()
  })

  it('throws when verifying a token signed with a different secret', () => {
    const jwt = require('jsonwebtoken')
    const foreignToken = jwt.sign(payload, 'a-different-secret')
    expect(() => verifyToken(foreignToken)).toThrow()
  })
})

describe('Bearer token extraction', () => {
  it('extracts the token from a well-formed Authorization header', () => {
    const token = extractBearerToken('Bearer abc.def.ghi')
    expect(token).toBe('abc.def.ghi')
  })

  it('returns null for a missing header', () => {
    expect(extractBearerToken(undefined)).toBeNull()
  })

  it('returns null for a malformed header (no Bearer prefix)', () => {
    expect(extractBearerToken('abc.def.ghi')).toBeNull()
  })

  it('returns null for a header with the wrong scheme', () => {
    expect(extractBearerToken('Basic abc123')).toBeNull()
  })

  it('returns null for an empty string', () => {
    expect(extractBearerToken('')).toBeNull()
  })
})
