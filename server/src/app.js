/**
 * Boi Vandar backend — Express entry point.
 * Wires global middleware, mounts all API routes, serves uploaded cover
 * images statically, and registers the global error handler last.
 */
require('dotenv').config()
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const path = require('path')

const errorMiddleware = require('./middleware/error.middleware')

const authRoutes = require('./routes/auth.routes')
const categoryRoutes = require('./routes/categories.routes')
const bookRoutes = require('./routes/books.routes')
const cartRoutes = require('./routes/cart.routes')
const wishlistRoutes = require('./routes/wishlist.routes')
const orderRoutes = require('./routes/orders.routes')
const aiRoutes = require('./routes/ai.routes')
const tokenRoutes = require('./routes/tokens.routes')
const chapterRoutes = require('./routes/chapters.routes')
const adminRoutes = require('./routes/admin.routes')

const app = express()
const PORT = process.env.PORT || 5000

// --- Global middleware ---
app.use(helmet({ crossOriginResourcePolicy: false })) // allow serving uploaded images cross-origin
app.use(cors())
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// --- Static: uploaded book cover images ---
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')))

// --- Health check ---
app.get('/api/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok', service: 'boi-vandar-server' } })
})

// --- API routes ---
app.use('/api/auth', authRoutes)
app.use('/api/categories', categoryRoutes)
app.use('/api/books', bookRoutes)
app.use('/api/cart', cartRoutes)
app.use('/api/wishlist', wishlistRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/ai', aiRoutes)
app.use('/api/tokens', tokenRoutes)
app.use('/api/chapters', chapterRoutes)
app.use('/api/admin', adminRoutes)

// --- 404 for unmatched API routes ---
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, error: 'Endpoint not found.' })
})

// --- Global error handler (must be last) ---
app.use(errorMiddleware)

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Boi Vandar server listening on port ${PORT}`)
})

module.exports = app
