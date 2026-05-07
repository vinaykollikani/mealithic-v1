// utils/responseHandler.js
// Standardized API response format across the backend

/**
 * Standard success response format
 * @param {*} data - The response data
 * @param {number} statusCode - HTTP status code (default: 200)
 */
function sendSuccess(res, data, statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    data: data || null,
    error: null,
  });
}

/**
 * Standard error response format
 * @param {*} error - Error message or Error object
 * @param {number} statusCode - HTTP status code (default: 500)
 */
function sendError(res, error, statusCode = 500) {
  const message = error instanceof Error ? error.message : String(error || 'Unknown error');
  return res.status(statusCode).json({
    success: false,
    data: null,
    error: message,
  });
}

/**
 * Wrapper for async route handlers with automatic error catching
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(err => {
      console.error('[asyncHandler] Unhandled error:', err);
      sendError(res, err, 500);
    });
  };
}

module.exports = {
  sendSuccess,
  sendError,
  asyncHandler,
};
