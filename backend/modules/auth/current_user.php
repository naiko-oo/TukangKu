<?php
declare(strict_types=1);

require_once __DIR__ . '/../../helpers/bootstrap.php';

require_method('GET');
$user = current_user();
if ($user === null) {
    json_response(['error' => 'Silakan masuk terlebih dahulu.'], 401);
}

json_response(['user' => $user]);
