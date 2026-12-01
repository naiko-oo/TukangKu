<?php
declare(strict_types=1);

require_once __DIR__ . '/../../helpers/bootstrap.php';

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
if (!in_array($method, ['GET', 'POST'], true)) {
    header('Allow: GET, POST');
    json_response(['error' => 'Metode request tidak diizinkan.'], 405);
}
$partner = require_role('mitra');
try {
    $connection = database_connection();
} catch (PDOException $exception) {
    error_log('TukangKu partner orders database connection error: ' . $exception->getMessage());
    json_response(['error' => 'Database tidak dapat diakses.'], 500);
}

if ($method === 'GET') {
    try {
        $statement = $connection->prepare(
            'SELECT o.id_order, o.tanggal_booking, o.alamat_lokasi, o.status, o.catatan,
                    s.id_service, s.nama_layanan, s.kategori, s.harga, u.nama AS nama_pelanggan
             FROM orders o
             INNER JOIN services s ON s.id_service = o.id_service
             INNER JOIN users u ON u.id_user = o.id_pelanggan
             WHERE s.id_mitra = :partner
             ORDER BY o.id_order DESC'
        );
        $statement->execute(['partner' => $partner['id_user']]);
        json_response(['data' => $statement->fetchAll()]);
    } catch (PDOException $exception) {
        error_log('TukangKu partner orders database error: ' . $exception->getMessage());
        json_response(['error' => 'Pesanan masuk tidak dapat dimuat.'], 500);
    }
}

$data = request_data();
$orderId = positive_id(input_string($data, 'id_order'));
$action = input_string($data, 'aksi');
$transitions = [
    'terima' => ['pending', 'diterima'],
    'tolak' => ['pending', 'dibatalkan'],
    'selesai' => ['diterima', 'selesai'],
];
if ($orderId === null || !isset($transitions[$action])) {
    json_response(['error' => 'ID pesanan atau aksi tidak valid.'], 422);
}
[$fromStatus, $toStatus] = $transitions[$action];

try {
    $statement = $connection->prepare(
        'UPDATE orders o
         INNER JOIN services s ON s.id_service = o.id_service
         SET o.status = :new_status
         WHERE o.id_order = :order_id AND s.id_mitra = :partner AND o.status = :current_status'
    );
    $statement->execute([
        'new_status' => $toStatus,
        'order_id' => $orderId,
        'partner' => $partner['id_user'],
        'current_status' => $fromStatus,
    ]);
    if ($statement->rowCount() !== 1) {
        json_response(['error' => 'Pesanan tidak ditemukan atau statusnya sudah berubah.'], 409);
    }

    json_response(['message' => 'Status pesanan berhasil diperbarui.', 'status' => $toStatus]);
} catch (PDOException $exception) {
    error_log('TukangKu update order database error: ' . $exception->getMessage());
    json_response(['error' => 'Status pesanan tidak dapat diperbarui.'], 500);
}
