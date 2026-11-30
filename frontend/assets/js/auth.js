/**
 * TukangKu - Authentication Interaction Script (auth.js)
 * Menangani toggle tampilkan sandi, submit form login, serta umpan balik status login
 */

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  const passwordInput = document.getElementById('password');
  const togglePasswordBtn = document.getElementById('toggle-password-btn');
  const alertBox = document.getElementById('auth-alert');
  const submitBtn = document.getElementById('btn-submit-login');

  // Inisialisasi validasi modern untuk form login
  if (loginForm && typeof FormValidator !== 'undefined') {
    FormValidator.init(loginForm);
  }

  // -------------------------------------------------------------------------
  // 1. Interaktivitas Toggle Tampilkan / Sembunyikan Kata Sandi
  // -------------------------------------------------------------------------
  if (togglePasswordBtn && passwordInput) {
    togglePasswordBtn.addEventListener('click', () => {
      const isPassword = passwordInput.getAttribute('type') === 'password';
      const newType = isPassword ? 'text' : 'password';
      passwordInput.setAttribute('type', newType);

      // Update atribut ARIA untuk aksesibilitas
      togglePasswordBtn.setAttribute('aria-pressed', isPassword ? 'true' : 'false');
      togglePasswordBtn.setAttribute(
        'aria-label',
        isPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
      );

      // Ganti ikon SVG mata buka / mata tutup
      const eyeIcon = togglePasswordBtn.querySelector('.icon-eye');
      const eyeOffIcon = togglePasswordBtn.querySelector('.icon-eye-off');
      if (eyeIcon && eyeOffIcon) {
        eyeIcon.style.display = isPassword ? 'none' : 'block';
        eyeOffIcon.style.display = isPassword ? 'block' : 'none';
      }

      // Pertahankan fokus pada input kata sandi
      passwordInput.focus();
    });
  }

  // -------------------------------------------------------------------------
  // 2. Fungsi Tampilkan Pesan Alert (Sukses / Gagal)
  // -------------------------------------------------------------------------
  const showAlert = (message, type = 'error') => {
    if (!alertBox) return;
    alertBox.textContent = message;
    alertBox.className = `auth-alert auth-alert-${type} show`;
    alertBox.focus?.();
  };

  const hideAlert = () => {
    if (!alertBox) return;
    alertBox.textContent = '';
    alertBox.className = 'auth-alert';
  };

  // -------------------------------------------------------------------------
  // 3. Penanganan Submit Form Login (Validasi Client-Side)
  // -------------------------------------------------------------------------
  if (loginForm) {
    loginForm.addEventListener('submit', (event) => {
      hideAlert();

      // Tambahkan class penanda bahwa form sudah dicoba di-submit
      loginForm.classList.add('was-validated');

      // Periksa validitas HTML5 constraint
      if (!loginForm.checkValidity()) {
        event.preventDefault();

        // Fokuskan ke input tidak valid yang pertama ditemukan
        const firstInvalid = loginForm.querySelector(':invalid');
        if (firstInvalid) {
          firstInvalid.focus();
          if (typeof FormValidator !== 'undefined') {
            FormValidator.sync(firstInvalid, true);
          }
        }

        showAlert('Harap lengkapi email dan kata sandi dengan benar sebelum melanjutkan.', 'error');
        return;
      }

      // Jika valid di sisi client, form siap diteruskan ke endpoint backend PHP
      // Tambahkan indikator loading pada tombol submit
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `
          <svg class="spinner" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="animation: spin 1s linear infinite;">
            <circle cx="12" cy="12" r="10" stroke-opacity="0.25"></circle>
            <path d="M12 2a10 10 0 0 1 10 10" stroke-opacity="0.9"></path>
          </svg>
          Memproses Masuk...
        `;
      }
    });
  }
});
