// FILE: backend/src/config/mailer.js
const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  host:   process.env.MAIL_HOST || 'smtp.gmail.com',
  port:   parseInt(process.env.MAIL_PORT) || 587,
  secure: false,         // TLS (STARTTLS en puerto 587)
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

// Verificar conexión al iniciar (solo log, no detiene el servidor)
transporter.verify((err) => {
  if (err) {
    console.warn('⚠️  Mailer config warning:', err.message);
  } else {
    console.log('✅ Mailer ready (Gmail SMTP)');
  }
});

module.exports = transporter;
