// FILE: backend/src/middleware/error.middleware.js

// eslint-disable-next-line no-unused-vars
function errorMiddleware(err, req, res, next) {
  console.error('[ERROR]', err.message);

  const status  = err.status  || 500;
  const message = err.message || 'Internal server error';
  const details = err.details || null;

  return res.status(status).json({ message, ...(details && { details }) });
}

module.exports = errorMiddleware;
