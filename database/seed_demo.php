<?php
declare(strict_types=1);

require_once __DIR__ . '/../backend/config/database.php';

$accounts = [
    [
        'nama' => 'Pelanggan Demo',
        'email' => 'pelanggan.demo@tukangku.local',
        'password' => 'DemoPelanggan123!',
        'role' => 'pelanggan',
    ],
    [
        'nama' => 'Budi Teknik',
        'email' => 'budi.ac@tukangku.local',
        'password' => 'DemoTukang123!',
        'role' => 'mitra',
    ],
    [
        'nama' => 'Sari Plumbing',
        'email' => 'sari.pipa@tukangku.local',
        'password' => 'DemoTukang123!',
        'role' => 'mitra',
    ],
    [
        'nama' => 'Joko Listrik',
        'email' => 'joko.listrik@tukangku.local',
        'password' => 'DemoTukang123!',
        'role' => 'mitra',
    ],
    [
        'nama' => 'Rudi Bangunan',
        'email' => 'rudi.bangunan@tukangku.local',
        'password' => 'DemoTukang123!',
        'role' => 'mitra',
    ],
];

$services = [
    ['email' => 'budi.ac@tukangku.local', 'nama_layanan' => 'Servis AC Rumah', 'kategori' => 'servis ac', 'harga' => 85000, 'deskripsi' => 'Pembersihan dan pemeriksaan AC rumah.'],
    ['email' => 'sari.pipa@tukangku.local', 'nama_layanan' => 'Perbaikan Pipa Bocor', 'kategori' => 'servis pipa', 'harga' => 100000, 'deskripsi' => 'Perbaikan kebocoran pipa dan keran rumah.'],
    ['email' => 'joko.listrik@tukangku.local', 'nama_layanan' => 'Perbaikan Instalasi Listrik', 'kategori' => 'kelistrikan', 'harga' => 125000, 'deskripsi' => 'Pemeriksaan dan perbaikan instalasi listrik rumah.'],
    ['email' => 'rudi.bangunan@tukangku.local', 'nama_layanan' => 'Perbaikan Rumah Ringan', 'kategori' => 'pertukangan', 'harga' => 150000, 'deskripsi' => 'Pekerjaan kayu, perbaikan dinding, dan perawatan rumah ringan.'],
];

try {
    $connection = database_connection();
    $connection->beginTransaction();

    $findUser = $connection->prepare('SELECT id_user, role FROM users WHERE email = :email LIMIT 1');
    $insertUser = $connection->prepare(
        'INSERT INTO users (nama, email, password, role)
         VALUES (:nama, :email, :password, :role)'
    );

    $userIds = [];
    foreach ($accounts as $account) {
        $findUser->execute(['email' => $account['email']]);
        $existing = $findUser->fetch();

        if ($existing) {
            if ($existing['role'] !== $account['role']) {
                throw new RuntimeException("Peran akun {$account['email']} tidak sesuai.");
            }
            $userIds[$account['email']] = (int) $existing['id_user'];
            continue;
        }

        $insertUser->execute([
            'nama' => $account['nama'],
            'email' => $account['email'],
            'password' => password_hash($account['password'], PASSWORD_DEFAULT),
            'role' => $account['role'],
        ]);
        $userIds[$account['email']] = (int) $connection->lastInsertId();
    }

    $findService = $connection->prepare(
        'SELECT id_service FROM services WHERE id_mitra = :mitra AND nama_layanan = :nama LIMIT 1'
    );
    $insertService = $connection->prepare(
        'INSERT INTO services (id_mitra, nama_layanan, kategori, harga, deskripsi)
         VALUES (:mitra, :nama, :kategori, :harga, :deskripsi)'
    );

    foreach ($services as $service) {
        $findService->execute([
            'mitra' => $userIds[$service['email']],
            'nama' => $service['nama_layanan'],
        ]);
        if ($findService->fetch()) {
            continue;
        }

        $insertService->execute([
            'mitra' => $userIds[$service['email']],
            'nama' => $service['nama_layanan'],
            'kategori' => $service['kategori'],
            'harga' => $service['harga'],
            'deskripsi' => $service['deskripsi'],
        ]);
    }

    $connection->commit();
    echo "Akun dan layanan demo siap digunakan.\n";
} catch (Throwable $exception) {
    if (isset($connection) && $connection->inTransaction()) {
        $connection->rollBack();
    }
    fwrite(STDERR, "Seeder gagal: {$exception->getMessage()}\n");
    exit(1);
}
