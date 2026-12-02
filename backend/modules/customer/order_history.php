<?php
declare(strict_types=1);

require_once __DIR__ . '/../../helpers/bootstrap.php';

require_method('GET');
$customer = require_role('pelanggan');

try {
    $connection = database_connection();
    ensure_order_ratings_table($connection);
    $statement = $connection->prepare(
        'SELECT o.id_order, o.tanggal_booking, o.alamat_lokasi, o.status, o.catatan,
                s.id_service, s.id_mitra, s.nama_layanan, s.kategori, s.harga, u.nama AS nama_mitra,
                r.nilai AS rating, r.komentar AS rating_komentar
         FROM orders o
         INNER JOIN services s ON s.id_service = o.id_service
         INNER JOIN users u ON u.id_user = s.id_mitra
         LEFT JOIN order_ratings r ON r.id_order = o.id_order
         WHERE o.id_pelanggan = :customer
         ORDER BY o.id_order DESC'
    );
    $statement->execute(['customer' => $customer['id_user']]);
    json_response(['data' => $statement->fetchAll()]);
} catch (PDOException $exception) {
    error_log('TukangKu order history database error: ' . $exception->getMessage());
    json_response(['error' => 'Riwayat pesanan tidak dapat dimuat.'], 500);
}
