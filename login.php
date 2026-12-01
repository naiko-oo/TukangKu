<?php
// login.php - Entry point halaman login untuk server PHP
require_once __DIR__ . '/backend/helpers/bootstrap.php';

// Jika pengguna sudah login, arahkan langsung ke dashboard sesuai role
if (isset($_SESSION['user_id'])) {
    $role = $_SESSION['user_role'] ?? 'pelanggan';
    if ($role === 'mitra') {
        header('Location: frontend/views/partner-dashboard.html');
    } else {
        header('Location: frontend/views/dashboard.html');
    }
    exit;
}

// Ambil pesan error atau sukses dari session jika ada (flash messages)
$error_msg = $_SESSION['auth_error'] ?? '';
$success_msg = $_SESSION['auth_success'] ?? '';
unset($_SESSION['auth_error'], $_SESSION['auth_success']);
?>
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="Masuk ke TukangKu - Platform Digital Pemesanan Layanan Jasa & Servis Rumah Lokal Terpercaya.">
  <title>Masuk - TukangKu</title>

  <!-- Stylesheets Native CSS3 -->
  <link rel="stylesheet" href="frontend/assets/css/style.css">
  <link rel="stylesheet" href="frontend/assets/css/auth.css">
</head>
<body>

  <!-- =========================================================================
       Header: Navigasi Atas sesuai Wireframe
       ========================================================================= -->
  <header class="site-header" role="banner">
    <div class="header-container">
      <a href="index.php" class="brand-logo" aria-label="TukangKu Beranda">
        <span class="brand-icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
          </svg>
        </span>
        <span>TukangKu</span>
      </a>

      <nav aria-label="Navigasi Header">
        <ul class="nav-links">
          <li><a href="#" class="nav-link">Bantuan</a></li>
          <li><a href="frontend/views/register.html" class="nav-btn">Daftar</a></li>
        </ul>
      </nav>
    </div>
  </header>

  <!-- =========================================================================
       Main Content: Card Login sesuai Wireframe
       ========================================================================= -->
  <main class="auth-wrapper" role="main">
    <section class="auth-card" aria-labelledby="login-heading">
      <header class="auth-header">
        <div class="auth-badge-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
        </div>
        <h1 id="login-heading" class="auth-title">Selamat Datang</h1>
        <p class="auth-subtitle">Silakan masuk ke akun Anda</p>
      </header>

      <!-- Kotak Alert Pemberitahuan (Error / Info) -->
      <div id="auth-alert" class="auth-alert <?= !empty($error_msg) ? 'auth-alert-error show' : (!empty($success_msg) ? 'auth-alert-success show' : '') ?>" role="alert" aria-live="assertive">
        <?php if (!empty($error_msg)): ?>
          <?= htmlspecialchars($error_msg) ?>
        <?php elseif (!empty($success_msg)): ?>
          <?= htmlspecialchars($success_msg) ?>
        <?php endif; ?>
      </div>

      <!-- Form Login Native -->
      <form id="login-form" action="backend/modules/auth/login_process.php" method="POST" novalidate>
        <!-- Field 1: Email -->
        <div class="form-group">
          <label for="email" class="form-label">Email</label>
          <span id="email-hint" class="form-hint">Format: nama@domain.com</span>
          <div class="input-container">
            <input
              type="email"
              id="email"
              name="email"
              class="form-input"
              placeholder="Masukkan email Anda..."
              autocomplete="username"
              spellcheck="false"
              required
              aria-describedby="email-hint"
              data-error="email-error"
              enterkeyhint="next"
            >
          </div>
          <div id="email-error" class="field-error-msg">
            <span role="img" aria-label="Error">⚠️</span>
            <span>Format email belum valid (misal: nama@email.com).</span>
          </div>
        </div>

        <!-- Field 2: Kata Sandi -->
        <div class="form-group">
          <label for="password" class="form-label">Kata Sandi</label>
          <div class="input-container">
            <input
              type="password"
              id="password"
              name="password"
              class="form-input has-toggle"
              placeholder="••••••••"
              autocomplete="current-password"
              required
              minlength="6"
              data-error="password-error"
              enterkeyhint="done"
            >
            <button
              type="button"
              id="toggle-password-btn"
              class="toggle-password-btn"
              aria-label="Tampilkan kata sandi"
              aria-pressed="false"
              title="Tampilkan / sembunyikan kata sandi"
            >
              <!-- Ikon Mata Terbuka (Default) -->
              <svg class="icon-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
              <!-- Ikon Mata Tertutup (Hidden) -->
              <svg class="icon-eye-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: none;" aria-hidden="true">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                <line x1="1" y1="1" x2="23" y2="23"></line>
              </svg>
            </button>
          </div>
          <div id="password-error" class="field-error-msg">
            <span role="img" aria-label="Error">⚠️</span>
            <span>Kata sandi wajib diisi (minimal 6 karakter).</span>
          </div>
        </div>

        <!-- Meta Row: Lupa Password -->
        <div class="form-meta">
          <a href="#" class="forgot-password-link">Lupa Password?</a>
        </div>

        <!-- Tombol Aksi Masuk -->
        <button type="submit" id="btn-submit-login" class="btn-primary">
          Masuk ke Aplikasi
        </button>
      </form>

      <!-- Prompt Pendaftaran Akun Baru -->
      <footer class="auth-footer-prompt">
        <p>Belum punya akun? <a href="frontend/views/register.html">Daftar</a></p>
      </footer>
    </section>
  </main>

  <!-- =========================================================================
       Footer Halaman
       ========================================================================= -->
  <footer class="site-footer" role="contentinfo">
    <div class="footer-container">
      <p>&copy; 2026 TukangKu. All rights reserved.</p>
      <ul class="footer-links">
        <li><a href="#" class="footer-link">Syarat &amp; Ketentuan</a></li>
        <li><a href="#" class="footer-link">Kebijakan Privasi</a></li>
      </ul>
    </div>
  </footer>

  <!-- Scripts JavaScript Native -->
  <script src="frontend/assets/js/validation.js"></script>
  <script src="frontend/assets/js/auth.js"></script>
</body>
</html>
