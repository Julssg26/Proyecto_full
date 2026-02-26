// FILE: backend/src/controllers/auth.controller.js
const bcrypt      = require('bcryptjs');
const jwt         = require('jsonwebtoken');
const pool        = require('../config/db');
const otpService  = require('../services/otp.service');
const mailService = require('../services/mail.service');

/* ─────────────────────────────────────────
   HELPERS
───────────────────────────────────────── */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** JWT temporal (solo userId, sin rol) — válido 15 min para el flujo OTP */
function signTempToken(userId) {
  return jwt.sign(
    { userId, type: 'otp_pending' },
    process.env.JWT_TEMP_SECRET || process.env.JWT_SECRET + '_temp',
    { expiresIn: '15m' }
  );
}

/** JWT completo (userId + role) — válido 8h, acceso total */
function signFullToken(userId, role) {
  return jwt.sign(
    { userId, role, type: 'full' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
}

/* ─────────────────────────────────────────
   POST /api/auth/register
───────────────────────────────────────── */
async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;

    // Validaciones
    const errors = [];
    if (!name  || name.trim().length < 2)  errors.push('name: mínimo 2 caracteres');
    if (!email || !isValidEmail(email))     errors.push('email: formato inválido');
    if (!password || password.length < 6)  errors.push('password: mínimo 6 caracteres');
    if (errors.length) {
      return res.status(400).json({ message: 'Validation error', details: errors });
    }

    // Email único
    const [existing] = await pool.query(
      'SELECT id FROM users WHERE email = ?', [email.toLowerCase()]
    );
    if (existing.length) {
      return res.status(409).json({ message: 'Este email ya está registrado' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const safeRole      = ['admin', 'operator'].includes(role) ? role : 'operator';

    const [result] = await pool.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [name.trim(), email.toLowerCase(), password_hash, safeRole]
    );

    return res.status(201).json({
      message: 'Usuario creado exitosamente',
      userId: result.insertId,
    });
  } catch (err) {
    next(err);
  }
}

/* ─────────────────────────────────────────
   POST /api/auth/login  (PASO 1 del 2FA)
   → Valida credenciales, genera y envía OTP
───────────────────────────────────────── */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Validation error',
        details: ['email y password son requeridos'],
      });
    }

    // Buscar usuario
    const [rows] = await pool.query(
      'SELECT * FROM users WHERE email = ?', [email.toLowerCase()]
    );
    if (!rows.length) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    const user = rows[0];

    // Verificar contraseña
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    // Generar y enviar OTP
    const code = await otpService.generateOTP(user.id);

    try {
      await mailService.sendOTPEmail({
        to:   user.email,
        name: user.name,
        code,
      });
    } catch (mailErr) {
      // Si el correo falla, log pero no bloquear (útil en dev/test)
      console.error('⚠️  Mail send error:', mailErr.message);
      // En producción, si quisieras bloquear, lanza el error aquí
    }

    // Token temporal (no da acceso a recursos)
    const tempToken = signTempToken(user.id);

    return res.json({
      message:   'Credenciales correctas. Revisa tu correo para el código OTP.',
      tempToken,
      userId:    user.id,
      email:     user.email,   // para mostrar en frontend "enviado a ***@..."
      twoFARequired: true,
    });
  } catch (err) {
    next(err);
  }
}

/* ─────────────────────────────────────────
   POST /api/auth/verify-otp  (PASO 2 del 2FA)
   → Valida OTP, emite JWT completo
───────────────────────────────────────── */
async function verifyOTP(req, res, next) {
  try {
    const { otp } = req.body;

    if (!otp) {
      return res.status(400).json({ message: 'El código OTP es requerido' });
    }

    // Verificar tempToken del header
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Token temporal requerido' });
    }

    const tempToken = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(
        tempToken,
        process.env.JWT_TEMP_SECRET || process.env.JWT_SECRET + '_temp'
      );
    } catch {
      return res.status(401).json({ message: 'Token temporal inválido o expirado' });
    }

    if (decoded.type !== 'otp_pending') {
      return res.status(401).json({ message: 'Token no válido para este paso' });
    }

    // Verificar OTP en BD
    await otpService.verifyOTP(decoded.userId, otp);

    // Obtener datos del usuario para el token final
    const [rows] = await pool.query(
      'SELECT id, name, email, role FROM users WHERE id = ?', [decoded.userId]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    const user      = rows[0];
    const fullToken = signFullToken(user.id, user.role);

    return res.json({
      message: 'Verificación exitosa. Bienvenido a IFIS.',
      token:   fullToken,
      user:    { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    // Errores de OTP ya tienen status asignado en el service
    if (err.status) {
      return res.status(err.status).json({ message: err.message });
    }
    next(err);
  }
}

/* ─────────────────────────────────────────
   POST /api/auth/resend-otp
   → Reenvía un nuevo OTP (requiere tempToken)
───────────────────────────────────────── */
async function resendOTP(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Token temporal requerido' });
    }

    const tempToken = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(
        tempToken,
        process.env.JWT_TEMP_SECRET || process.env.JWT_SECRET + '_temp'
      );
    } catch {
      return res.status(401).json({ message: 'Token temporal inválido o expirado. Inicia sesión de nuevo.' });
    }

    if (decoded.type !== 'otp_pending') {
      return res.status(401).json({ message: 'Token no válido para este paso' });
    }

    // Obtener usuario
    const [rows] = await pool.query(
      'SELECT id, name, email FROM users WHERE id = ?', [decoded.userId]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    const user = rows[0];
    const code = await otpService.generateOTP(user.id);

    await mailService.sendOTPEmail({ to: user.email, name: user.name, code });

    return res.json({ message: 'Nuevo código enviado. Revisa tu correo.' });
  } catch (err) {
    next(err);
  }
}

/* ─────────────────────────────────────────
   GET /api/auth/me  (requiere JWT completo)
───────────────────────────────────────── */
async function getMe(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
      [req.user.userId]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, verifyOTP, resendOTP, getMe };
