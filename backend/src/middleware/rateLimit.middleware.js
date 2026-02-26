// FILE: backend/src/middleware/rateLimit.middleware.js
const rateLimit = require('express-rate-limit');

/** Rate limiter para el endpoint de verificación OTP */
const otpLimiter = rateLimit({
  windowMs:         5 * 60 * 1000,  // ventana de 5 minutos
  max:              10,              // máx 10 intentos por IP en la ventana
  standardHeaders:  true,
  legacyHeaders:    false,
  message: {
    message: 'Too many OTP attempts from this IP. Try again in 5 minutes.',
  },
});

/** Rate limiter general para rutas de auth */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      20,
  standardHeaders: true,
  legacyHeaders:   false,
  message: { message: 'Too many requests. Try again later.' },
});

module.exports = { otpLimiter, authLimiter };
