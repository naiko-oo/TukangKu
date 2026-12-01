// register.js – basic UI interactions for registration page

// Toggle password visibility for password and confirm fields
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('register-form');
  const passwordInput = document.getElementById('password');
  const confirmationInput = document.getElementById('confirm_password');

  if (form && typeof FormValidator !== 'undefined') {
    FormValidator.init(form);
  }

  const validateConfirmation = () => {
    if (!passwordInput || !confirmationInput) return;
    confirmationInput.setCustomValidity(
      confirmationInput.value && confirmationInput.value !== passwordInput.value
        ? 'Konfirmasi kata sandi tidak cocok.'
        : ''
    );
  };

  passwordInput?.addEventListener('input', validateConfirmation);
  confirmationInput?.addEventListener('input', validateConfirmation);

  if (form) {
    form.addEventListener('submit', event => {
      validateConfirmation();
      form.classList.add('was-validated');
      if (!form.checkValidity()) {
        event.preventDefault();
        form.querySelector(':invalid')?.focus();
      }
    });
  }

  const toggleButtons = document.querySelectorAll('.toggle-pass');

  toggleButtons.forEach(btn => {
    // Ambil input berdasarkan data-target atau elemen tepat sebelum tombol
    const targetId = btn.getAttribute('data-target');
    const input = targetId ? document.getElementById(targetId) : btn.previousElementSibling;

    if (!input) return;

    // Pastikan saat halaman dimuat, password selalu tersembunyi
    input.type = 'password';

    btn.addEventListener('click', () => {
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      btn.textContent = isPassword ? '👁️' : '🙈';
      btn.setAttribute('aria-label', isPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
    });
  });
});