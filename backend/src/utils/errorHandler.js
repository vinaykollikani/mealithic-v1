// utils/errorHandler.js
// FIX BUG-12: Used `supabase` without importing it → crash on every error logged

const { supabase } = require('../config/supabase');

/**
 * logToMonitoring
 * Saves error details to the error_logs table.
 * Fails silently so it never causes a secondary crash.
 */
async function logToMonitoring(errorDetails) {
  try {
    await supabase.from('error_logs').insert({
      message:    errorDetails.message   || 'Unknown error',
      stack:      errorDetails.stack     || null,
      context:    errorDetails.context   || null,
      user_id:    errorDetails.userId    || null,
      route:      errorDetails.route     || null,
      created_at: new Date().toISOString(),
    });
  } catch (loggingErr) {
    // Never let the logger crash the app
    console.error('[errorHandler] Failed to log to monitoring table:', loggingErr.message);
  }
}

/**
 * handleError
 * Central error handler for Express routes.
 */
function handleError(err, req, res, next) {
  const statusCode = err.statusCode || err.status || 500;
  const message    = err.message || 'Internal Server Error';

  // Log to DB asynchronously (non-blocking)
  logToMonitoring({
    message,
    stack:   err.stack,
    context: err.context || null,
    userId:  req.user?.id || null,
    route:   `${req.method} ${req.originalUrl}`,
  });

  // Log to console in development
  if (process.env.NODE_ENV !== 'production') {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

  return res.status(statusCode).json({
    error:   message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}

/**
 * notFoundHandler
 * Returns 404 for unknown routes.
 */
function notFoundHandler(req, res) {
  return res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * asyncHandler
 * Wraps an async route handler so errors propagate to Express error middleware.
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = {
  handleError,
  notFoundHandler,
  asyncHandler,
  logToMonitoring,
};
