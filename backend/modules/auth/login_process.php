<?php
declare(strict_types=1);

require_once __DIR__ . '/../../helpers/bootstrap.php';

if (strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    header('Allow: POST');
    json_response(['error' => 'Metode request tidak diizinkan.'], 405);
}

$data = request_data();
$email = strtolower(input_string($data, 'email'));
$password = input_raw_string($data, 'password');
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $password === '') {
    if (wants_json()) {
        json_response(['error' => 'Email atau kata sandi tidak valid.'], 422);
    }

    flash('auth_error', 'Email atau kata sandi tidak valid.');
    redirect_to('/login.php');
}

try {
    $statement = database_connection()->prepare(
        'SELECT id_user, nama, email, password, role FROM users WHERE email = :email LIMIT 1'
    );
    $statement->execute(['email' => $email]);
    $user = $statement->fetch();
} catch (PDOException $exception) {
    error_log('TukangKu login database error: ' . $exception->getMessage());
    if (wants_json()) {
        json_response(['error' => 'Login sementara tidak tersedia. Coba lagi nanti.'], 500);
    }

    flash('auth_error', 'Login sementara tidak tersedia. Coba lagi nanti.');
    redirect_to('/login.php');
}

if (!$user || !password_verify($password, $user['password'])) {
    if (wants_json()) {
        json_response(['error' => 'Email atau kata sandi salah.'], 401);
    }

    flash('auth_error', 'Email atau kata sandi salah.');
    redirect_to('/login.php');
}

session_regenerate_id(true);
$_SESSION['user_id'] = (int) $user['id_user'];
$_SESSION['user_name'] = (string) $user['nama'];
$_SESSION['user_email'] = (string) $user['email'];
$_SESSION['user_role'] = (string) $user['role'];
unset($_SESSION['auth_error'], $_SESSION['auth_success']);

if (wants_json()) {
    json_response([
        'message' => 'Login berhasil.',
        'user' => [
            'id_user' => (int) $user['id_user'],
            'nama' => (string) $user['nama'],
            'email' => (string) $user['email'],
            'role' => (string) $user['role'],
        ],
    ]);
}

redirect_to(
    $user['role'] === 'mitra'
        ? '/frontend/views/partner-dashboard.html'
        : '/frontend/views/dashboard.html'
);
