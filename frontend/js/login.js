// FILE: frontend/js/login.js
document.addEventListener('DOMContentLoaded', () => {

  // Si ya tiene sesión completa → directo al dashboard
  if (getToken()) { window.location.href = 'index.html'; return; }

  const alertEl      = document.getElementById('alert');
  const tabLogin     = document.getElementById('tabLogin');
  const tabRegister  = document.getElementById('tabRegister');
  const loginForm    = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const btnSubmit    = document.getElementById('btnLogin');

  // ── Helpers UI ──────────────────────────────────────────────
  function showAlert(msg, type = 'error') {
    alertEl.textContent = msg;
    alertEl.className   = `alert alert-${type}`;
  }
  function hideAlert() { alertEl.className = 'alert alert-hidden'; }
  function setLoading(loading) {
    btnSubmit.disabled    = loading;
    btnSubmit.textContent = loading ? 'Verificando…' : 'Sign In';
  }

  // ── Tabs ────────────────────────────────────────────────────
  tabLogin.addEventListener('click', () => {
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
    hideAlert();
  });

  tabRegister.addEventListener('click', () => {
    tabRegister.classList.add('active');
    tabLogin.classList.remove('active');
    registerForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
    hideAlert();
  });

  // ── LOGIN (Paso 1 del 2FA) ───────────────────────────────────
  // El backend ya NO devuelve el JWT final aquí.
  // Devuelve: { tempToken, twoFARequired: true, email, message }
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert();
    setLoading(true);

    const email    = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    try {
      const data = await auth.login({ email, password });

      if (data.twoFARequired) {
        // Guardar tempToken en sessionStorage (se borra al cerrar pestaña)
        setTempToken(data.tempToken);

        // Pasar el email enmascarado por URL para mostrarlo en verify.html
        const masked = maskEmail(data.email || email);
        window.location.href = `verify.html?email=${encodeURIComponent(masked)}`;
      } else {
        // Fallback por si el backend enviase JWT directo (sin 2FA)
        setToken(data.token);
        setUser(data.user);
        window.location.href = 'index.html';
      }
    } catch (err) {
      showAlert(err.message || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  });

  // ── REGISTER ────────────────────────────────────────────────
  const registerForm2 = document.getElementById('registerForm');
  const btnRegister   = document.getElementById('btnRegister');

  registerForm2.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert();
    if (btnRegister) { btnRegister.disabled = true; btnRegister.textContent = 'Creando…'; }

    const name     = document.getElementById('rName').value.trim();
    const email    = document.getElementById('rEmail').value.trim();
    const password = document.getElementById('rPassword').value;
    const role     = document.getElementById('rRole').value;

    try {
      await auth.register({ name, email, password, role });
      showAlert('✅ Usuario creado. Ya puedes iniciar sesión.', 'success');
      tabLogin.click();
      document.getElementById('email').value = email;
    } catch (err) {
      const detail = err.details ? '\n' + err.details.join('\n') : '';
      showAlert((err.message || 'Error al registrar') + detail);
    } finally {
      if (btnRegister) { btnRegister.disabled = false; btnRegister.textContent = 'Create Account'; }
    }
  });

  // ── Util: enmascarar email para la UI ──────────────────────
  function maskEmail(email) {
    const [user, domain] = email.split('@');
    const visible = user.slice(0, 2);
    return `${visible}${'*'.repeat(Math.max(user.length - 2, 2))}@${domain}`;
  }
});
