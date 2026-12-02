<?php
declare(strict_types=1);

require_once __DIR__ . '/../../helpers/bootstrap.php';

require_method('GET');
$viewer = require_role('pelanggan', 'mitra');
$mitraId = positive_id($_GET['id_mitra'] ?? null);
if ($mitraId === null) {
    json_response(['error' => 'ID tukang tidak valid.'], 422);
}

try {
    $connection = database_connection();
    ensure_mitra_profiles_table($connection);
    ensure_order_ratings_table($connection);

    $userStatement = $connection->prepare(
        'SELECT id_user, nama, email FROM users WHERE id_user = :mitra AND role = \'mitra\' LIMIT 1'
    );
    $userStatement->execute(['mitra' => $mitraId]);
    $mitra = $userStatement->fetch();
    if (!$mitra) {
        json_response(['error' => 'Profil tukang tidak ditemukan.'], 404);
    }

    $profileStatement = $connection->prepare(
        'SELECT hari_kerja, TIME_FORMAT(jam_mulai, \'%H:%i\') AS jam_mulai,
                TIME_FORMAT(jam_selesai, \'%H:%i\') AS jam_selesai
         FROM mitra_profiles WHERE id_mitra = :mitra'
    );
    $profileStatement->execute(['mitra' => $mitraId]);
    $profile = $profileStatement->fetch() ?: [
        'hari_kerja' => 'Senin - Sabtu', 'jam_mulai' => '08:00', 'jam_selesai' => '17:00'
    ];

    $summaryStatement = $connection->prepare(
        'SELECT COALESCE(ROUND(AVG(r.nilai), 1), 0) AS rata_rata, COUNT(r.id_rating) AS jumlah
         FROM order_ratings r INNER JOIN orders o ON o.id_order = r.id_order
         INNER JOIN services s ON s.id_service = o.id_service WHERE s.id_mitra = :mitra'
    );
    $summaryStatement->execute(['mitra' => $mitraId]);
    $rating = $summaryStatement->fetch() ?: ['rata_rata' => 0, 'jumlah' => 0];

    $reviewStatement = $connection->prepare(
        'SELECT r.nilai, r.komentar, r.created_at, u.nama AS nama_pelanggan, s.nama_layanan
         FROM order_ratings r INNER JOIN orders o ON o.id_order = r.id_order
         INNER JOIN services s ON s.id_service = o.id_service
         INNER JOIN users u ON u.id_user = r.id_pelanggan
         WHERE s.id_mitra = :mitra ORDER BY r.created_at DESC'
    );
    $reviewStatement->execute(['mitra' => $mitraId]);

    json_response([
        'mitra' => ['id_user' => (int) $mitra['id_user'], 'nama' => $mitra['nama']],
        'profile' => $profile,
        'rating' => $rating,
        'reviews' => $reviewStatement->fetchAll(),
    ]);
} catch (PDOException $exception) {
    error_log('TukangKu partner profile database error: ' . $exception->getMessage());
    json_response(['error' => 'Profil tukang tidak dapat dimuat.'], 500);
}
