<?php
declare(strict_types=1);

require_once __DIR__ . '/../../helpers/bootstrap.php';

if (strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    header('Allow: POST');
    json_response(['error' => 'Metode request tidak diizinkan.'], 405);
}

$data = request_data();
$name = input_string($data, 'name');
$email = strtolower(input_string($data, 'email'));
$password = input_raw_string($data, 'password');
$confirmation = input_raw_string($data, 'confirm_password');
$role = input_string($data, 'role');
$backPath = '/frontend/views/register.html';

$error = null;
if ($name === '' || strlen($name) > 100) {
    $error = 'Nama wajib diisi dan maksimal 100 karakter.';
} elseif (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 100) {
    $error = 'Alamat email tidak valid.';
} elseif (strlen($password) < 6) {
    $error = 'Kata sandi minimal 6 karakter.';
} elseif ($password !== $confirmation) {
    $error = 'Konfirmasi kata sandi tidak cocok.';
} elseif (!in_array($role, ['pelanggan', 'mitra'], true)) {
    $error = 'Pilih peran pelanggan atau mitra.';
}

if ($error !== null) {
    if (wants_json()) {
        json_response(['error' => $error], 422);
    }

    auth_error_page($error, $backPath);
}

try {
    $statement = database_connection()->prepare(
        'INSERT INTO users (nama, email, password, role) VALUES (:nama, :email, :password, :role)'
    );
    $statement->execute([
        'nama' => $name,
        'email' => $email,
        'password' => password_hash($password, PASSWORD_DEFAULT),
        'role' => $role,
    ]);
} catch (PDOException $exception) {
    if ($exception->getCode() === '23000') {
        if (wants_json()) {
            json_response(['error' => 'Email tersebut sudah terdaftar.'], 409);
        }

        auth_error_page('Email tersebut sudah terdaftar.', $backPath);
    }

    error_log('TukangKu registration database error: ' . $exception->getMessage());
    if (wants_json()) {
        json_response(['error' => 'Pendaftaran gagal karena layanan database bermasalah. Coba lagi nanti.'], 500);
    }

    auth_error_page('Pendaftaran gagal karena layanan database bermasalah. Coba lagi nanti.', $backPath);
}

if (wants_json()) {
    json_response(['message' => 'Pendaftaran berhasil. Silakan masuk dengan akun Anda.'], 201);
}

flash('auth_success', 'Pendaftaran berhasil. Silakan masuk dengan akun Anda.');
redirect_to('/login.php');
