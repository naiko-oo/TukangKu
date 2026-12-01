<?php
declare(strict_types=1);

require_once __DIR__ . '/../../helpers/bootstrap.php';

require_method('GET');

$search = input_string($_GET, 'q');
$category = input_string($_GET, 'kategori');
$categoryAliases = [
    'servis-ac' => ['ac', 'servis ac', 'elektronik / ac'],
    'servis-pipa' => ['pipa', 'servis pipa', 'plumbing / perpipaan'],
    'kelistrikan' => ['listrik', 'kelistrikan', 'instalasi listrik'],
    'pertukangan' => ['pertukangan', 'pertukangan / bangunan', 'bangunan'],
];
$sql = 'SELECT s.id_service, s.id_mitra, s.nama_layanan, s.kategori, s.harga, s.deskripsi, u.nama AS nama_mitra
        FROM services s INNER JOIN users u ON u.id_user = s.id_mitra AND u.role = \'mitra\'';
$conditions = [];
$parameters = [];
if ($search !== '') {
    $conditions[] = '(s.nama_layanan LIKE :search_name OR s.kategori LIKE :search_category OR u.nama LIKE :search_provider)';
    $term = '%' . $search . '%';
    $parameters['search_name'] = $term;
    $parameters['search_category'] = $term;
    $parameters['search_provider'] = $term;
}
if ($category !== '') {
    $categoryValues = $categoryAliases[strtolower($category)] ?? [$category];
    $categoryPlaceholders = [];
    foreach ($categoryValues as $index => $categoryValue) {
        $parameter = 'category_' . $index;
        $categoryPlaceholders[] = ':' . $parameter;
        $parameters[$parameter] = strtolower($categoryValue);
    }
    $conditions[] = 'LOWER(s.kategori) IN (' . implode(', ', $categoryPlaceholders) . ')';
}
if ($conditions !== []) {
    $sql .= ' WHERE ' . implode(' AND ', $conditions);
}
$sql .= ' ORDER BY s.id_service DESC';

try {
    $statement = database_connection()->prepare($sql);
    $statement->execute($parameters);
    json_response(['data' => $statement->fetchAll()]);
} catch (PDOException $exception) {
    error_log('TukangKu service catalog database error: ' . $exception->getMessage());
    json_response(['error' => 'Katalog layanan tidak dapat dimuat.'], 500);
}
