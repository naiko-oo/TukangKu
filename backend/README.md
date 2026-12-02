# Backend TukangKu

Backend native PHP 8+ memakai PDO dan skema MySQL dari `database/database.sql`.
Endpoint yang memerlukan autentikasi memakai session yang sama dengan form login di root `login.php`.

## Menjalankan

1. Import `database/database.sql` ke MySQL/MariaDB.
2. Secara default koneksi memakai host `127.0.0.1`, port `3306`, database `tukangku_db`, user `root`, dan password kosong.
3. Jika kredensial berbeda, atur environment variable `TUKANGKU_DB_HOST`, `TUKANGKU_DB_PORT`, `TUKANGKU_DB_NAME`, `TUKANGKU_DB_USER`, dan `TUKANGKU_DB_PASSWORD`.
4. Jalankan server dari root proyek, misalnya `php -S localhost:8000`.

## Endpoint

Semua endpoint data berbentuk JSON (`{ "data": [...] }`, `{ "message": "..." }`, atau `{ "error": "..." }`). Auth mendukung POST form maupun JSON; login dan registrasi tetap memakai session.

| Endpoint | Akses | Metode | Fungsi |
| --- | --- | --- | --- |
| `backend/modules/auth/register_process.php` | Publik | POST | Daftar dengan `name`, `email`, `password`, `confirm_password`, `role` (`pelanggan`/`mitra`) |
| `backend/modules/auth/login_process.php` | Publik | POST | Masuk dengan `email` dan `password` |
| `backend/modules/auth/logout.php` | Login | POST | Hapus session |
| `backend/modules/auth/current_user.php` | Login | GET | Baca identitas dan role dari session |
| `backend/modules/services/list.php?q=&kategori=` | Publik | GET | Cari/filter katalog layanan |
| `backend/modules/customer/create_order.php` | Pelanggan | POST | Buat booking: `layanan` (ID layanan), `tanggal`, `alamat`, `deskripsi` |
| `backend/modules/customer/order_history.php` | Pelanggan | GET | Riwayat booking milik pelanggan |
| `backend/modules/customer/rate_order.php` | Pelanggan | POST | Memberi rating 1–5 dan komentar untuk pesanan selesai |
| `backend/modules/profile.php` | Pelanggan/Mitra | GET/PUT | Melihat dan memperbarui profil; mitra juga mengatur jam kerja dan melihat rating |
| `backend/modules/customer/cancel_order.php` | Pelanggan | POST | Batalkan booking pending dengan `id_order` |
| `backend/modules/mitra/services.php` | Mitra | GET/POST/PUT/DELETE | Lihat/tambah/edit/hapus layanan milik mitra |
| `backend/modules/mitra/orders.php` | Mitra | GET/POST | Lihat pesanan masuk; POST `id_order` dan `aksi` (`terima`, `tolak`, `selesai`) |

Permintaan POST/PUT/DELETE data dapat dikirim sebagai form URL-encoded atau JSON.
Untuk endpoint layanan mitra, data layanan menggunakan `nama_layanan`, `kategori`,
`harga`, dan `deskripsi`; edit/hapus juga membutuhkan `id_service`.

## Integrasi dengan view saat ini

- Form login, registrasi, dan booking sudah mengarah ke endpoint yang sesuai.
- `frontend/assets/js/dashboard.js` menghubungkan pencarian katalog, riwayat booking,
  pembatalan, pengecekan session, dan logout.
- `frontend/assets/js/booking.js` memuat layanan database dan mengirim booking dengan
  ID layanan numerik.
- Dashboard mitra menggunakan stylesheet dashboard yang sama dan menghubungkan CRUD
  layanan serta perubahan status pesanan.
- Halaman view perlu dibuka melalui web server PHP (bukan `file://`). Semua endpoint
  membatasi akses berdasarkan role dan kepemilikan.
