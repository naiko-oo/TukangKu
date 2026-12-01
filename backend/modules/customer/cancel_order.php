<?php
declare(strict_types=1);

require_once __DIR__ . '/../../helpers/bootstrap.php';

require_method('POST');
$customer = require_role('pelanggan');
$data = request_data();
$orderId = positive_id(input_string($data, 'id_order'));
if ($orderId === null) {
    json_response(['error' => 'ID pesanan tidak valid.'], 422);
}

try {
    $statement = database_connection()->prepare(
        'UPDATE orders SET status = \'dibatalkan\'
         WHERE id_order = :order_id AND id_pelanggan = :customer AND status = \'pending\''
    );
    $statement->execute(['order_id' => $orderId, 'customer' => $customer['id_user']]);
    if ($statement->rowCount() !== 1) {
        json_response(['error' => 'Pesanan tidak ditemukan atau sudah diproses.'], 409);
    }

    json_response(['message' => 'Pesanan berhasil dibatalkan.']);
} catch (PDOException $exception) {
    error_log('TukangKu cancel order database error: ' . $exception->getMessage());
    json_response(['error' => 'Pesanan tidak dapat dibatalkan.'], 500);
}
