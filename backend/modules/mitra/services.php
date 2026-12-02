<?php
declare(strict_types=1);

require_once __DIR__ . '/../../helpers/bootstrap.php';

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
if (!in_array($method, ['GET', 'POST', 'PUT', 'DELETE'], true)) {
    header('Allow: GET, POST, PUT, DELETE');
    json_response(['error' => 'Metode request tidak diizinkan.'], 405);
}
$partner = require_role('mitra');
try {
    $connection = database_connection();
} catch (PDOException $exception) {
    error_log('TukangKu partner services database connection error: ' . $exception->getMessage());
    json_response(['error' => 'Database tidak dapat diakses.'], 500);
}

if ($method === 'GET') {
    try {
        $statement = $connection->prepare(
            'SELECT id_service, nama_layanan, kategori, harga, deskripsi
             FROM services WHERE id_mitra = :partner ORDER BY id_service DESC'
        );
        $statement->execute(['partner' => $partner['id_user']]);
        json_response(['data' => $statement->fetchAll()]);
    } catch (PDOException $exception) {
        error_log('TukangKu partner services database error: ' . $exception->getMessage());
        json_response(['error' => 'Daftar layanan tidak dapat dimuat.'], 500);
    }
}

$data = request_data();
$name = input_string($data, 'nama_layanan');
$category = strtolower(input_string($data, 'kategori'));
$categoryAliases = [
    'servis ac' => 'servis ac',
    'ac' => 'servis ac',
    'elektronik / ac' => 'servis ac',
    'servis pipa' => 'servis pipa',
    'pipa' => 'servis pipa',
    'plumbing / perpipaan' => 'servis pipa',
    'kelistrikan' => 'kelistrikan',
    'listrik' => 'kelistrikan',
    'instalasi listrik' => 'kelistrikan',
    'pertukangan' => 'pertukangan',
    'pertukangan / bangunan' => 'pertukangan',
    'bangunan' => 'pertukangan',
];
$category = $categoryAliases[$category] ?? '';
$price = input_string($data, 'harga');
$description = input_string($data, 'deskripsi');
$priceIsValid = preg_match('/^\d{1,8}(?:\.\d{1,2})?$/D', $price) === 1;
if ($method !== 'DELETE' && (
    $name === '' || strlen($name) > 150
    || $category === ''
    || !$priceIsValid
    || strlen($description) > 5000
)) {
    json_response(['error' => 'Nama, kategori, harga, atau deskripsi layanan tidak valid.'], 422);
}

try {
    if ($method === 'POST') {
        $statement = $connection->prepare(
            'INSERT INTO services (id_mitra, nama_layanan, kategori, harga, deskripsi)
             VALUES (:partner, :name, :category, :price, :description)'
        );
        $statement->execute([
            'partner' => $partner['id_user'],
            'name' => $name,
            'category' => $category,
            'price' => $price,
            'description' => $description !== '' ? $description : null,
        ]);
        json_response(['message' => 'Layanan berhasil ditambahkan.', 'id_service' => (int) $connection->lastInsertId()], 201);
    }

    $serviceId = positive_id($data['id_service'] ?? input_string($_GET, 'id_service'));
    if ($serviceId === null) {
        json_response(['error' => 'ID layanan tidak valid.'], 422);
    }

    if ($method === 'DELETE') {
        try {
            $connection->beginTransaction();
            $ownerStatement = $connection->prepare(
                'SELECT id_service FROM services
                 WHERE id_service = :service AND id_mitra = :partner FOR UPDATE'
            );
            $ownerStatement->execute(['service' => $serviceId, 'partner' => $partner['id_user']]);
            if (!$ownerStatement->fetch()) {
                $connection->rollBack();
                json_response(['error' => 'Layanan tidak ditemukan atau bukan milik Anda.'], 404);
            }

            $ordersStatement = $connection->prepare(
                'SELECT id_order FROM orders WHERE id_service = :service LIMIT 1'
            );
            $ordersStatement->execute(['service' => $serviceId]);
            if ($ordersStatement->fetch()) {
                $connection->rollBack();
                json_response(['error' => 'Layanan yang sudah memiliki pesanan tidak dapat dihapus.'], 409);
            }

            $deleteStatement = $connection->prepare(
                'DELETE FROM services WHERE id_service = :service AND id_mitra = :partner'
            );
            $deleteStatement->execute(['service' => $serviceId, 'partner' => $partner['id_user']]);
            $connection->commit();
            json_response(['message' => 'Layanan berhasil dihapus.']);
        } catch (PDOException $exception) {
            if ($connection->inTransaction()) {
                $connection->rollBack();
            }
            error_log('TukangKu partner service deletion database error: ' . $exception->getMessage());
            json_response(['error' => 'Layanan tidak dapat dihapus.'], 500);
        }
    }

    if ($method === 'PUT') {
        $statement = $connection->prepare(
            'UPDATE services
             SET nama_layanan = :name, kategori = :category, harga = :price, deskripsi = :description
             WHERE id_service = :service AND id_mitra = :partner'
        );
        $statement->execute([
            'name' => $name,
            'category' => $category,
            'price' => $price,
            'description' => $description !== '' ? $description : null,
            'service' => $serviceId,
            'partner' => $partner['id_user'],
        ]);
        if ($statement->rowCount() !== 1) {
            $existsStatement = $connection->prepare(
                'SELECT id_service FROM services WHERE id_service = :service AND id_mitra = :partner'
            );
            $existsStatement->execute(['service' => $serviceId, 'partner' => $partner['id_user']]);
            if (!$existsStatement->fetch()) {
                json_response(['error' => 'Layanan tidak ditemukan atau bukan milik Anda.'], 404);
            }
        }
        json_response(['message' => 'Layanan berhasil diperbarui.']);
    }
} catch (PDOException $exception) {
    error_log('TukangKu partner services database error: ' . $exception->getMessage());
    json_response(['error' => 'Perubahan layanan tidak dapat disimpan.'], 500);
}
