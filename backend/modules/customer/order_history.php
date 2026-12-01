<?php
declare(strict_types=1);

require_once __DIR__ . '/../../helpers/bootstrap.php';

require_method('GET');
$customer = require_role('pelanggan');

try {
    $statement = database_connection()->prepare(
        'SELECT o.id_order, o.tanggal_booking, o.alamat_lokasi, o.status, o.catatan,
                s.id_service, s.nama_layanan, s.kategori, s.harga, u.nama AS nama_mitra
         FROM orders o
         INNER JOIN services s ON s.id_service = o.id_service
         INNER JOIN users u ON u.id_user = s.id_mitra
         WHERE o.id_pelanggan = :customer
         ORDER BY o.id_order DESC'
    );
    $statement->execute(['customer' => $customer['id_user']]);
    json_response(['data' => $statement->fetchAll()]);
} catch (PDOException $exception) {
    error_log('TukangKu order history database error: ' . $exception->getMessage());
    json_response(['error' => 'Riwayat pesanan tidak dapat dimuat.'], 500);
}
