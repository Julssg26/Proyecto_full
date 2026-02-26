// FILE: backend/src/middleware/auth.middleware.js
const jwt = require('jsonwebtoken');

/**
 * Middleware principal: valida JWT completo (type: "full").
 * Rechaza tokens temporales (type: "otp_pending").
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token de autenticación requerido' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Rechazar tokens temporales del flujo OTP
    if (decoded.type === 'otp_pending') {
      return res.status(401).json({
        message: 'Autenticación incompleta. Completa la verificación 2FA.',
      });
    }

    req.user = { userId: decoded.userId, role: decoded.role };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expirado. Inicia sesión nuevamente.' });
    }
    return res.status(401).json({ message: 'Token inválido' });
  }
}

module.exports = authMiddleware;
