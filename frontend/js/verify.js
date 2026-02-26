// FILE: frontend/js/verify.js
document.addEventListener('DOMContentLoaded', () => {

  // ── Guard: si no hay tempToken, regresar al login ──────────
  const tempToken = getTempToken();
  if (!tempToken) {
    window.location.href = 'login.html';
    return;
  }

  // ── Si ya está autenticado completamente, ir al dashboard ──
  if (getToken()) {
    window.location.href = 'index.html';
    return;
  }

  // ── Mostrar email enmascarado desde query param ─────────────
  const params    = new URLSearchParams(window.location.search);
  const emailHint = params.get('email') || 'tu correo';
  document.getElementById('emailHint').textContent = emailHint;

  // ── Referencias DOM ─────────────────────────────────────────
  const alertEl    = document.getElementById('alert');
  const otpForm    = document.getElementById('otpForm');
  const btnVerify  = document.getElementById('btnVerify');
  const btnResend  = document.getElementById('btnResend');
  const timerEl    = document.getElementById('timerDisplay');
  const resendCD   = document.getElementById('resendCountdown');
  const digits     = Array.from(document.querySelectorAll('.otp-digit'));

  // ── Alert helpers ───────────────────────────────────────────
  function showAlert(msg, type = 'error') {
    alertEl.textContent = msg;
    alertEl.className   = `alert alert-${type}`;
  }
  function hideAlert() { alertEl.className = 'alert alert-hidden'; }

  // ═══════════════════════════════════════════════════════════
  //  OTP INPUTS — comportamiento UX (auto-avanzar, pegar, etc.)
  // ═══════════════════════════════════════════════════════════
  digits.forEach((input, idx) => {
    // Solo aceptar dígitos
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace') {
        input.value = '';
        input.classList.remove('filled');
        if (idx > 0) digits[idx - 1].focus();
        return;
      }
      if (e.key === 'ArrowLeft'  && idx > 0)            { digits[idx-1].focus(); return; }
      if (e.key === 'ArrowRight' && idx < digits.length-1) { digits[idx+1].focus(); return; }
      if (!/^\d$/.test(e.key) && !['Tab','Enter'].includes(e.key)) {
        e.preventDefault();
      }
    });

    input.addEventListener('input', () => {
      const val = input.value.replace(/\D/g, '');
      input.value = val ? val[val.length - 1] : '';
      input.classList.toggle('filled', !!input.value);
      if (input.value && idx < digits.length - 1) {
        digits[idx + 1].focus();
      }
    });

    // Pegar código completo (ej: desde el correo)
    input.addEventListener('paste', (e) => {
      e.preventDefault();
      const pasted = (e.clipboardData || window.clipboardData)
        .getData('text').replace(/\D/g, '').slice(0, 6);
      pasted.split('').forEach((ch, i) => {
        if (digits[i]) {
          digits[i].value = ch;
          digits[i].classList.add('filled');
        }
      });
      const nextEmpty = digits.find(d => !d.value);
      if (nextEmpty) nextEmpty.focus();
      else digits[5].focus();
    });

    // Click → seleccionar contenido
    input.addEventListener('focus', () => input.select());
  });

  // Foco inicial
  digits[0].focus();

  // Obtener código completo como string de 6 chars
  function getOTP() {
    return digits.map(d => d.value).join('');
  }

  // Limpiar inputs
  function clearOTP() {
    digits.forEach(d => { d.value = ''; d.classList.remove('filled'); });
    digits[0].focus();
  }

  // ═══════════════════════════════════════════════════════════
  //  TIMER DE EXPIRACIÓN (10 minutos)
  // ═══════════════════════════════════════════════════════════
  const OTP_SECONDS = 10 * 60; // 10 min
  let secondsLeft   = OTP_SECONDS;
  let timerInterval = null;

  function formatTime(s) {
    const m = String(Math.floor(s / 60)).padStart(2, '0');
    const sec = String(s % 60).padStart(2, '0');
    return `${m}:${sec}`;
  }

  function startTimer() {
    clearInterval(timerInterval);
    secondsLeft = OTP_SECONDS;
    timerEl.classList.remove('expired');
    timerEl.textContent = formatTime(secondsLeft);

    timerInterval = setInterval(() => {
      secondsLeft--;
      timerEl.textContent = formatTime(Math.max(secondsLeft, 0));

      if (secondsLeft <= 0) {
        clearInterval(timerInterval);
        timerEl.classList.add('expired');
        timerEl.textContent = 'Expirado';
        showAlert('El código expiró. Reenvía uno nuevo.', 'error');
        btnVerify.disabled = true;
      }
    }, 1000);
  }

  startTimer();

  // ═══════════════════════════════════════════════════════════
  //  RESEND COOLDOWN (30 segundos entre reenvíos)
  // ═══════════════════════════════════════════════════════════
  const RESEND_COOLDOWN = 30;
  let resendSeconds     = RESEND_COOLDOWN;
  let resendInterval    = null;

  function startResendCooldown() {
    btnResend.disabled    = true;
    resendSeconds         = RESEND_COOLDOWN;
    resendCD.textContent  = `(espera ${resendSeconds}s)`;

    resendInterval = setInterval(() => {
      resendSeconds--;
      resendCD.textContent = `(espera ${resendSeconds}s)`;
      if (resendSeconds <= 0) {
        clearInterval(resendInterval);
        btnResend.disabled   = false;
        resendCD.textContent = '';
      }
    }, 1000);
  }

  startResendCooldown();

  // ═══════════════════════════════════════════════════════════
  //  VERIFICAR OTP — submit del formulario
  // ═══════════════════════════════════════════════════════════
  otpForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert();

    const otp = getOTP();

    if (otp.length !== 6) {
      showAlert('Ingresa los 6 dígitos del código.');
      return;
    }

    btnVerify.disabled    = true;
    btnVerify.textContent = 'Verificando…';

    try {
      const data = await auth.verifyOTP(otp, tempToken);

      // ✅ OTP correcto: guardar JWT final y redirigir
      setToken(data.token);
      setUser(data.user);
      removeTempToken();
      clearInterval(timerInterval);
      clearInterval(resendInterval);

      showAlert('✅ Verificación exitosa. Redirigiendo…', 'success');

      setTimeout(() => {
        window.location.href = 'index.html';
      }, 800);

    } catch (err) {
      // Mostrar error específico del backend
      showAlert(err.message || 'Código incorrecto. Intenta de nuevo.');
      clearOTP();

      // Si el error es por token expirado → redirigir al login
      if (err.status === 401 && err.message && err.message.includes('expirado')) {
        showAlert('Sesión expirada. Vuelve a iniciar sesión.');
        removeTempToken();
        setTimeout(() => { window.location.href = 'login.html'; }, 2000);
      }
    } finally {
      btnVerify.disabled    = false;
      btnVerify.textContent = 'Verificar código';
    }
  });

  // ═══════════════════════════════════════════════════════════
  //  REENVIAR OTP
  // ═══════════════════════════════════════════════════════════
  btnResend.addEventListener('click', async () => {
    hideAlert();
    btnResend.disabled = true;

    try {
      await auth.resendOTP(tempToken);
      showAlert('📧 Nuevo código enviado. Revisa tu correo.', 'success');
      clearOTP();
      // Reiniciar timers
      startTimer();
      startResendCooldown();
      // Reactivar el botón verificar por si estaba desactivado por expiración
      btnVerify.disabled    = false;
      btnVerify.textContent = 'Verificar código';
    } catch (err) {
      showAlert(err.message || 'Error al reenviar el código.');
      // Si el tempToken expiró → forzar login de nuevo
      if (err.status === 401) {
        showAlert('Sesión expirada. Vuelve a iniciar sesión.');
        removeTempToken();
        setTimeout(() => { window.location.href = 'login.html'; }, 2000);
      } else {
        btnResend.disabled = false;
      }
    }
  });

  // ── Limpiar al hacer clic en "Volver al login" ─────────────
  document.getElementById('backLink').addEventListener('click', () => {
    removeTempToken();
    clearInterval(timerInterval);
    clearInterval(resendInterval);
  });

});
