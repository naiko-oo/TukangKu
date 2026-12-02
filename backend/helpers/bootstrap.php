<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

if (session_status() !== PHP_SESSION_ACTIVE) {
    ini_set('session.use_strict_mode', '1');
    session_set_cookie_params([
        'httponly' => true,
        'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'samesite' => 'Lax',
        'path' => '/',
    ]);
    session_start();
}

function app_base_path(): string
{
    $scriptName = str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? '');
    $backendPosition = strpos($scriptName, '/backend/');

    return $backendPosition === false ? '' : substr($scriptName, 0, $backendPosition);
}

function redirect_to(string $path): void
{
    header('Location: ' . app_base_path() . $path, true, 303);
    exit;
}

function flash(string $key, string $message): void
{
    $_SESSION[$key] = $message;
}

function wants_json(): bool
{
    return strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false;
}

function json_response(array $payload, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function require_method(string $method): void
{
    if (strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET') !== strtoupper($method)) {
        header('Allow: ' . strtoupper($method));
        json_response(['error' => 'Metode request tidak diizinkan.'], 405);
    }
}

function request_data(): array
{
    $contentType = strtolower($_SERVER['CONTENT_TYPE'] ?? '');
    if (strpos($contentType, 'application/json') !== false) {
        $rawBody = file_get_contents('php://input');
        $data = json_decode($rawBody === false ? '' : $rawBody, true);
        if (!is_array($data)) {
            json_response(['error' => 'Format JSON tidak valid.'], 400);
        }

        return $data;
    }

    if (in_array(strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET'), ['PUT', 'PATCH', 'DELETE'], true)) {
        $rawBody = file_get_contents('php://input');
        $data = [];
        parse_str($rawBody === false ? '' : $rawBody, $data);

        return $data;
    }

    return $_POST;
}

function input_string(array $data, string $key): string
{
    $value = $data[$key] ?? '';

    return is_scalar($value) ? trim((string) $value) : '';
}

function input_raw_string(array $data, string $key): string
{
    $value = $data[$key] ?? '';

    return is_string($value) ? $value : '';
}

function current_user(): ?array
{
    if (!isset($_SESSION['user_id'], $_SESSION['user_role'])) {
        return null;
    }

    return [
        'id_user' => (int) $_SESSION['user_id'],
        'nama' => (string) ($_SESSION['user_name'] ?? ''),
        'email' => (string) ($_SESSION['user_email'] ?? ''),
        'role' => (string) $_SESSION['user_role'],
    ];
}

function require_role(string ...$roles): array
{
    $user = current_user();
    if ($user === null) {
        json_response(['error' => 'Silakan masuk terlebih dahulu.'], 401);
    }

    if (!in_array($user['role'], $roles, true)) {
        json_response(['error' => 'Anda tidak memiliki akses ke fitur ini.'], 403);
    }

    return $user;
}

function positive_id($value): ?int
{
    $id = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);

    return $id === false ? null : $id;
}

function ensure_order_ratings_table(PDO $connection): void
{
    $connection->exec(
        'CREATE TABLE IF NOT EXISTS order_ratings (
            id_rating INT(11) NOT NULL AUTO_INCREMENT,
            id_order INT(11) NOT NULL,
            id_pelanggan INT(11) NOT NULL,
            nilai TINYINT UNSIGNED NOT NULL,
            komentar VARCHAR(500) DEFAULT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id_rating),
            UNIQUE KEY uq_order_ratings_order (id_order),
            KEY fk_order_ratings_customer (id_pelanggan),
            CONSTRAINT fk_order_ratings_order FOREIGN KEY (id_order) REFERENCES orders (id_order) ON DELETE CASCADE ON UPDATE CASCADE,
            CONSTRAINT fk_order_ratings_customer FOREIGN KEY (id_pelanggan) REFERENCES users (id_user) ON DELETE CASCADE ON UPDATE CASCADE,
            CONSTRAINT chk_order_ratings_value CHECK (nilai BETWEEN 1 AND 5)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
    );
}

function ensure_mitra_profiles_table(PDO $connection): void
{
    $connection->exec(
        'CREATE TABLE IF NOT EXISTS mitra_profiles (
            id_mitra INT(11) NOT NULL,
            hari_kerja VARCHAR(100) NOT NULL DEFAULT \'Senin - Sabtu\',
            jam_mulai TIME NOT NULL DEFAULT \'08:00:00\',
            jam_selesai TIME NOT NULL DEFAULT \'17:00:00\',
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id_mitra),
            CONSTRAINT fk_mitra_profiles_user FOREIGN KEY (id_mitra) REFERENCES users (id_user) ON DELETE CASCADE ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
    );
}

function valid_booking_date(string $date): bool
{
    $parsed = DateTimeImmutable::createFromFormat('!Y-m-d', $date);
    $errors = DateTimeImmutable::getLastErrors();
    if ($parsed === false || ($errors !== false && ($errors['warning_count'] > 0 || $errors['error_count'] > 0))) {
        return false;
    }

    return $parsed->format('Y-m-d') === $date
        && $date >= (new DateTimeImmutable('today'))->format('Y-m-d');
}

function auth_error_page(string $message, string $backPath): void
{
    http_response_code(422);
    header('Content-Type: text/html; charset=utf-8');
    $safeMessage = htmlspecialchars($message, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $safePath = htmlspecialchars(app_base_path() . $backPath, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    echo '<!doctype html><html lang="id"><meta charset="utf-8"><title>Permintaan tidak valid</title>';
    echo '<main><h1>Permintaan tidak dapat diproses</h1><p>' . $safeMessage . '</p>';
    echo '<p><a href="' . $safePath . '">Kembali</a></p></main></html>';
    exit;
}
