// register.js – basic UI interactions for registration page

// Toggle password visibility for password and confirm fields
document.addEventListener('DOMContentLoaded', () => {
  const toggleButtons = document.querySelectorAll('.toggle-pass');
  toggleButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const input = btn.previousElementSibling; // assumes button follows the password input
      if (input && input.type === 'password') {
        const type = input.type === 'password' ? 'text' : 'password';
        input.type = type;
        btn.setAttribute('aria-label', type === 'password' ? 'Tampilkan kata sandi' : 'Sembunyikan kata sandi');
      }
    });
  });
});
