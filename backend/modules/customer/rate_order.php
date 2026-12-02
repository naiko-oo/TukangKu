<?php
declare(strict_types=1);

require_once __DIR__ . '/../../helpers/bootstrap.php';

require_method('POST');
$customer = require_role('pelanggan');
$data = request_data();
$orderId = positive_id(input_string($data, 'id_order'));
$rating = filter_var($data['nilai'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 5]]);
$comment = input_string($data, 'komentar');

if ($orderId === null || $rating === false || strlen($comment) > 500) {
    json_response(['error' => 'Rating atau komentar tidak valid.'], 422);
}

try {
    $connection = database_connection();
    ensure_order_ratings_table($connection);
    $statement = $connection->prepare(
        'INSERT INTO order_ratings (id_order, id_pelanggan, nilai, komentar)
         SELECT id_order, id_pelanggan, :rating, :comment
         FROM orders
         WHERE id_order = :order_id AND id_pelanggan = :customer AND status = \'selesai\''
    );
    $statement->execute([
        'rating' => $rating,
        'comment' => $comment !== '' ? $comment : null,
        'order_id' => $orderId,
        'customer' => $customer['id_user'],
    ]);

    if ($statement->rowCount() !== 1) {
        json_response(['error' => 'Pesanan tidak ditemukan, belum selesai, atau sudah diberi rating.'], 409);
    }

    json_response(['message' => 'Terima kasih, rating Anda berhasil disimpan.']);
} catch (PDOException $exception) {
    error_log('TukangKu order rating database error: ' . $exception->getMessage());
    if ((int) ($exception->errorInfo[1] ?? 0) === 1062) {
        json_response(['error' => 'Pesanan ini sudah diberi rating.'], 409);
    }
    json_response(['error' => 'Rating tidak dapat disimpan.'], 500);
}
