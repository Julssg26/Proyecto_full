// FILE: backend/src/routes/auth.routes.js
const express    = require('express');
const router     = express.Router();
const authCtrl   = require('../controllers/auth.controller');
const authMW     = require('../middleware/auth.middleware');
const { otpLimiter, authLimiter } = require('../middleware/rateLimit.middleware');

// Registro — abierto
router.post('/register', authLimiter, authCtrl.register);

// Login paso 1: email + password → envía OTP
router.post('/login', authLimiter, authCtrl.login);

// Login paso 2: verificar OTP → devuelve JWT completo
router.post('/verify-otp', otpLimiter, authCtrl.verifyOTP);

// Reenviar OTP (requiere tempToken en header)
router.post('/resend-otp', authLimiter, authCtrl.resendOTP);

// Perfil del usuario autenticado (requiere JWT completo)
router.get('/me', authMW, authCtrl.getMe);

module.exports = router;
