/**
 * Global Express error-handling middleware. Catches errors forwarded via
 * next(err) (including from asyncHandler-wrapped controllers) and returns
 * the standard { success: false, error } shape.
 */
function errorMiddleware(err, req, res, next) { // eslint-disable-line no-unused-vars
  // eslint-disable-next-line no-console
  console.error(err)

  // Prisma known request errors (e.g. unique constraint violations)
  if (err.code === 'P2002') {
    return res.status(409).json({ success: false, error: 'A record with these details already exists.' })
  }
  if (err.code === 'P2025') {
    return res.status(404).json({ success: false, error: 'Requested record was not found.' })
  }

  // Multer file upload errors
  if (err.name === 'MulterError') {
    return res.status(400).json({ success: false, error: err.message })
  }

  const status = err.status || err.statusCode || 500
  const message = err.message || 'Internal server error'
  return res.status(status).json({ success: false, error: message })
}

module.exports = errorMiddleware
