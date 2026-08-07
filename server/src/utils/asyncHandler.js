/**
 * Wraps an async Express route handler so rejected promises are forwarded
 * to next(err), letting the global error middleware handle them —
 * avoids repetitive try/catch boilerplate in every controller while still
 * satisfying the "wrap all async ops in try/catch" standard internally.
 * @param {Function} fn - async (req, res, next) => void
 * @returns {Function}
 */
function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

module.exports = asyncHandler
