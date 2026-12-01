<?php
declare(strict_types=1);

require_once __DIR__ . '/../../helpers/bootstrap.php';

require_method('POST');
$customer = require_role('pelanggan');
$data = request_data();
$serviceId = positive_id($data['layanan'] ?? $data['id_service'] ?? null);
$date = input_string($data, isset($data['tanggal']) ? 'tanggal' : 'tanggal_booking');
$address = input_string($data, isset($data['alamat']) ? 'alamat' : 'alamat_lokasi');
$notes = input_string($data, isset($data['deskripsi']) ? 'deskripsi' : 'catatan');

if ($serviceId === null || !valid_booking_date($date) || $address === '' || strlen($address) > 5000 || strlen($notes) > 5000) {
    json_response(['error' => 'Data pemesanan tidak valid. Periksa layanan, tanggal, dan alamat.'], 422);
}

try {
    $statement = database_connection()->prepare(
        'INSERT INTO orders (id_pelanggan, id_service, tanggal_booking, alamat_lokasi, status, catatan)
         SELECT :customer, id_service, :booking_date, :address, \'pending\', :notes
         FROM services
         INNER JOIN users provider ON provider.id_user = services.id_mitra AND provider.role = \'mitra\'
         WHERE id_service = :service'
    );
    $statement->execute([
        'customer' => $customer['id_user'],
        'booking_date' => $date,
        'address' => $address,
        'notes' => $notes !== '' ? $notes : null,
        'service' => $serviceId,
    ]);
    if ($statement->rowCount() !== 1) {
        json_response(['error' => 'Layanan tidak ditemukan.'], 404);
    }

    json_response(['message' => 'Pesanan berhasil dibuat.', 'id_order' => (int) database_connection()->lastInsertId()], 201);
} catch (PDOException $exception) {
    error_log('TukangKu create order database error: ' . $exception->getMessage());
    json_response(['error' => 'Pesanan tidak dapat disimpan.'], 500);
}
