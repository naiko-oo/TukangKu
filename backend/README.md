# Backend TukangKu

Backend native PHP 8+ memakai PDO dan skema MySQL dari `database/database.sql`.
Semua endpoint menerima session login yang sama dengan form login di root `login.php`.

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
| `backend/modules/services/list.php?q=&kategori=` | Publik | GET | Cari/filter katalog layanan |
| `backend/modules/customer/create_order.php` | Pelanggan | POST | Buat booking: `layanan` (ID layanan), `tanggal`, `alamat`, `deskripsi` |
| `backend/modules/customer/order_history.php` | Pelanggan | GET | Riwayat booking milik pelanggan |
| `backend/modules/customer/cancel_order.php` | Pelanggan | POST | Batalkan booking pending dengan `id_order` |
| `backend/modules/mitra/services.php` | Mitra | GET/POST/PUT/DELETE | Lihat/tambah/edit/hapus layanan milik mitra |
| `backend/modules/mitra/orders.php` | Mitra | GET/POST | Lihat pesanan masuk; POST `id_order` dan `aksi` (`terima`, `tolak`, `selesai`) |

Permintaan POST/PUT/DELETE data dapat dikirim sebagai form URL-encoded atau JSON.
Untuk endpoint layanan mitra, data layanan menggunakan `nama_layanan`, `kategori`,
`harga`, dan `deskripsi`; edit/hapus juga membutuhkan `id_service`.

## Integrasi dengan view saat ini

- Form login di `login.php` dan `frontend/views/login.html` sudah mengarah ke endpoint login.
- Form registrasi di `frontend/views/register.html` perlu mengarahkan `action` ke
  `../../backend/modules/auth/register_process.php`.
- Form booking di `frontend/views/booking.html` perlu mengarahkan `action` ke
  `../../backend/modules/customer/create_order.php`; nilai `layanan` harus berupa
  `id_service` numerik yang didapat dari endpoint katalog, bukan ID contoh seperti `ac-cuci`.
- Katalog dapat dibaca dari `backend/modules/services/list.php`; riwayat/pembatalan
  dari endpoint customer; pengelolaan mitra dari endpoint mitra di atas.
- Dashboard mitra interaktif belum tersedia di frontend. Semua endpoint membatasi
  data berdasarkan role dan kepemilikan meskipun dipanggil langsung.
