// FILE: backend/src/services/otp.service.js
const crypto = require('crypto');
const pool   = require('../config/db');

const OTP_EXPIRY_MINUTES = 10;
const MAX_ATTEMPTS       = 3;

/**
 * Genera un OTP de 6 dígitos, lo guarda en BD y lo retorna.
 * Invalida cualquier OTP previo no usado del mismo usuario.
 */
async function generateOTP(userId) {
  // Invalidar OTPs anteriores del usuario
  await pool.query(
    'UPDATE otp_codes SET used = 1 WHERE user_id = ? AND used = 0',
    [userId]
  );

  // Generar código de 6 dígitos criptográficamente seguro
  const code = String(crypto.randomInt(100000, 999999));

  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  await pool.query(
    'INSERT INTO otp_codes (user_id, code, expires_at, attempts) VALUES (?, ?, ?, 0)',
    [userId, code, expiresAt]
  );

  return code;
}

/**
 * Verifica un OTP. Retorna { valid: true, userId } o lanza error descriptivo.
 */
async function verifyOTP(userId, inputCode) {
  const [rows] = await pool.query(
    `SELECT * FROM otp_codes
     WHERE user_id = ? AND used = 0 AND expires_at > NOW()
     ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );

  if (!rows.length) {
    const err = new Error('OTP expired or not found. Request a new one.');
    err.status = 400;
    throw err;
  }

  const record = rows[0];

  // Verificar límite de intentos
  if (record.attempts >= MAX_ATTEMPTS) {
    await pool.query('UPDATE otp_codes SET used = 1 WHERE id = ?', [record.id]);
    const err = new Error('Too many failed attempts. Request a new OTP.');
    err.status = 429;
    throw err;
  }

  if (record.code !== String(inputCode).trim()) {
    // Incrementar intentos fallidos
    await pool.query(
      'UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?',
      [record.id]
    );
    const remaining = MAX_ATTEMPTS - record.attempts - 1;
    const err = new Error(`Invalid OTP. ${remaining} attempt(s) remaining.`);
    err.status = 401;
    throw err;
  }

  // OTP correcto → marcarlo como usado
  await pool.query('UPDATE otp_codes SET used = 1 WHERE id = ?', [record.id]);

  return { valid: true, userId: record.user_id };
}

/**
 * Limpia OTPs expirados o usados (para mantenimiento / cron futuro).
 */
async function cleanExpiredOTPs() {
  const [result] = await pool.query(
    'DELETE FROM otp_codes WHERE expires_at < NOW() OR used = 1'
  );
  return result.affectedRows;
}

module.exports = { generateOTP, verifyOTP, cleanExpiredOTPs };
