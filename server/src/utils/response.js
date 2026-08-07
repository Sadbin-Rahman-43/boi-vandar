/**
 * Standard API response helpers. Every endpoint responds with either
 * { success: true, data } or { success: false, error }.
 */

/**
 * Send a success response.
 * @param {import('express').Response} res
 * @param {any} data
 * @param {number} [status=200]
 */
function sendSuccess(res, data, status = 200) {
  return res.status(status).json({ success: true, data })
}

/**
 * Send an error response.
 * @param {import('express').Response} res
 * @param {string} error
 * @param {number} [status=400]
 */
function sendError(res, error, status = 400) {
  return res.status(status).json({ success: false, error })
}

module.exports = { sendSuccess, sendError }
