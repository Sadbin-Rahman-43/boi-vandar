/**
 * Shared Prisma Client singleton to avoid exhausting DB connections
 * across hot-reloads / multiple imports.
 */
const { PrismaClient } = require('@prisma/client')

const prisma = global.__prisma || new PrismaClient()

if (process.env.NODE_ENV === 'development') {
  global.__prisma = prisma
}

module.exports = prisma
