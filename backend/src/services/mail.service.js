// FILE: backend/src/services/mail.service.js
const transporter = require('../config/mailer');

/**
 * Envía el correo con el OTP al usuario.
 */
async function sendOTPEmail({ to, name, code }) {
  const expiryMinutes = 10;

  const html = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8"/>
    <style>
      body { font-family: 'Segoe UI', Arial, sans-serif; background: #f4f5f7; margin: 0; padding: 20px; }
      .container { max-width: 480px; margin: 0 auto; background: #fff;
                   border-radius: 12px; overflow: hidden;
                   box-shadow: 0 4px 16px rgba(0,0,0,.12); }
      .header { background: #1a1a2e; padding: 28px 32px; text-align: center; }
      .header h1 { color: #c8102e; margin: 0; font-size: 2rem; letter-spacing: 3px; }
      .header p  { color: #aaa; margin: 6px 0 0; font-size: .85rem; }
      .body { padding: 32px; }
      .body p { color: #444; line-height: 1.6; margin: 0 0 16px; }
      .otp-box {
        background: #f8f9fa; border: 2px dashed #c8102e;
        border-radius: 10px; padding: 20px; text-align: center; margin: 24px 0;
      }
      .otp-code {
        font-size: 2.5rem; font-weight: 800; letter-spacing: 10px;
        color: #c8102e; font-family: 'Courier New', monospace;
      }
      .otp-expiry { color: #888; font-size: .8rem; margin-top: 8px; }
      .warning { background: #fff3cd; border-left: 4px solid #ffc107;
                 padding: 12px 16px; border-radius: 4px; font-size: .85rem; color: #856404; }
      .footer { background: #f4f5f7; padding: 16px 32px; text-align: center;
                font-size: .75rem; color: #aaa; }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="header">
        <h1>IFIS</h1>
        <p>Tenaris Tamsa · Industrial Fleet Intelligence System</p>
      </div>
      <div class="body">
        <p>Hola <strong>${name}</strong>,</p>
        <p>Recibimos una solicitud de acceso a tu cuenta IFIS.
           Usa el siguiente código de verificación:</p>

        <div class="otp-box">
          <div class="otp-code">${code}</div>
          <div class="otp-expiry">⏱ Expira en ${expiryMinutes} minutos</div>
        </div>

        <div class="warning">
          ⚠️ <strong>No compartas este código.</strong>
          Si no solicitaste este acceso, ignora este correo.
          Tu cuenta sigue segura.
        </div>
      </div>
      <div class="footer">
        © ${new Date().getFullYear()} Tenaris Tamsa · IFIS System · Mensaje automático
      </div>
    </div>
  </body>
  </html>
  `;

  const info = await transporter.sendMail({
    from:    process.env.MAIL_FROM || `"IFIS Tenaris" <${process.env.MAIL_USER}>`,
    to,
    subject: `🔐 Tu código de verificación IFIS: ${code}`,
    html,
    text: `Hola ${name},\n\nTu código de verificación IFIS es: ${code}\nExpira en ${expiryMinutes} minutos.\n\nSi no solicitaste este acceso, ignora este mensaje.`,
  });

  return info;
}

module.exports = { sendOTPEmail };
