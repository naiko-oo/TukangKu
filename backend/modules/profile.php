<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/bootstrap.php';

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
if (!in_array($method, ['GET', 'PUT', 'POST'], true)) {
    header('Allow: GET, PUT, POST');
    json_response(['error' => 'Metode request tidak diizinkan.'], 405);
}

$user = require_role('pelanggan', 'mitra');
try {
    $connection = database_connection();
    ensure_mitra_profiles_table($connection);
    ensure_order_ratings_table($connection);

    if ($method === 'GET') {
        // Ambil identitas terbaru dari database agar form profil selalu terisi
        // walaupun data nama/email di session berasal dari login lama.
        $userStatement = $connection->prepare(
            'SELECT id_user, nama, email, role FROM users WHERE id_user = :id_user LIMIT 1'
        );
        $userStatement->execute(['id_user' => $user['id_user']]);
        $storedUser = $userStatement->fetch();
        if ($storedUser) {
            $user = [
                'id_user' => (int) $storedUser['id_user'],
                'nama' => (string) $storedUser['nama'],
                'email' => (string) $storedUser['email'],
                'role' => (string) $storedUser['role'],
            ];
            $_SESSION['user_name'] = $user['nama'];
            $_SESSION['user_email'] = $user['email'];
            $_SESSION['user_role'] = $user['role'];
        }
        $profile = null;
        $ratingSummary = ['rata_rata' => 0, 'jumlah' => 0];
        $reviews = [];

        if ($user['role'] === 'mitra') {
            $profileStatement = $connection->prepare(
                'SELECT hari_kerja, TIME_FORMAT(jam_mulai, \'%H:%i\') AS jam_mulai,
                        TIME_FORMAT(jam_selesai, \'%H:%i\') AS jam_selesai
                 FROM mitra_profiles WHERE id_mitra = :mitra'
            );
            $profileStatement->execute(['mitra' => $user['id_user']]);
            $profile = $profileStatement->fetch() ?: [
                'hari_kerja' => 'Senin - Sabtu',
                'jam_mulai' => '08:00',
                'jam_selesai' => '17:00',
            ];

            $summaryStatement = $connection->prepare(
                'SELECT COALESCE(ROUND(AVG(r.nilai), 1), 0) AS rata_rata, COUNT(r.id_rating) AS jumlah
                 FROM order_ratings r
                 INNER JOIN orders o ON o.id_order = r.id_order
                 INNER JOIN services s ON s.id_service = o.id_service
                 WHERE s.id_mitra = :mitra'
            );
            $summaryStatement->execute(['mitra' => $user['id_user']]);
            $ratingSummary = $summaryStatement->fetch() ?: $ratingSummary;

            $reviewStatement = $connection->prepare(
                'SELECT r.nilai, r.komentar, r.created_at, u.nama AS nama_pelanggan, s.nama_layanan
                 FROM order_ratings r
                 INNER JOIN orders o ON o.id_order = r.id_order
                 INNER JOIN services s ON s.id_service = o.id_service
                 INNER JOIN users u ON u.id_user = r.id_pelanggan
                 WHERE s.id_mitra = :mitra
                 ORDER BY r.created_at DESC'
            );
            $reviewStatement->execute(['mitra' => $user['id_user']]);
            $reviews = $reviewStatement->fetchAll();
        }

        json_response([
            'user' => $user,
            'profile' => $profile,
            'rating' => $ratingSummary,
            'reviews' => $reviews,
        ]);
    }

    $data = request_data();

    $connection->beginTransaction();
    if ($user['role'] === 'mitra') {
        $workDays = input_string($data, 'hari_kerja');
        $start = input_string($data, 'jam_mulai');
        $end = input_string($data, 'jam_selesai');
        if ($workDays === '' || strlen($workDays) > 100 || !preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $start) || !preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $end) || $start >= $end) {
            $connection->rollBack();
            json_response(['error' => 'Hari atau jam kerja tidak valid.'], 422);
        }

        $profileStatement = $connection->prepare(
            'INSERT INTO mitra_profiles (id_mitra, hari_kerja, jam_mulai, jam_selesai)
             VALUES (:mitra, :hari_kerja, :jam_mulai, :jam_selesai)
             ON DUPLICATE KEY UPDATE hari_kerja = VALUES(hari_kerja), jam_mulai = VALUES(jam_mulai), jam_selesai = VALUES(jam_selesai)'
        );
        $profileStatement->execute([
            'mitra' => $user['id_user'],
            'hari_kerja' => $workDays,
            'jam_mulai' => $start,
            'jam_selesai' => $end,
        ]);
    }

    $connection->commit();
    json_response(['message' => 'Profil berhasil diperbarui.']);
} catch (PDOException $exception) {
    if (isset($connection) && $connection->inTransaction()) {
        $connection->rollBack();
    }
    if ($exception->getCode() === '23000') {
        json_response(['error' => 'Email tersebut sudah digunakan.'], 409);
    }
    error_log('TukangKu profile database error: ' . $exception->getMessage());
    json_response(['error' => 'Profil tidak dapat dimuat atau disimpan.'], 500);
}
