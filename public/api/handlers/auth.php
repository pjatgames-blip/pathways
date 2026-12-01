<?php
declare(strict_types=1);

function handleAuthRoutes(string $method, string $path): bool
{
    if ($method === 'GET' && $path === '/api/auth/session') {
        $auth = currentAuth();
        if (!$auth) {
            jsonResponse(['authenticated' => false, 'session' => null]);
        }
        jsonResponse(['authenticated' => true, 'session' => $auth]);
    }

    if ($method === 'POST' && $path === '/api/auth/logout') {
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'] ?? '', $params['secure'], $params['httponly']);
        }
        @session_destroy();
        jsonResponse(['success' => true, 'message' => 'Signed out successfully.']);
    }

    if ($method !== 'POST') {
        return false;
    }

    $body = getJsonBody();
    $pdo = getDb();

    if ($path === '/api/auth/student/send-otp') {
        $email = strtolower(trim((string)($body['email'] ?? '')));
        if (!$email || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            jsonError('Please provide a valid college email address.', 422);
        }
        $st = $pdo->prepare('SELECT * FROM students WHERE LOWER(email) = ? LIMIT 1');
        $st->execute([$email]);
        $student = $st->fetch();
        if (!$student) {
            jsonError('This email is not on the college roster. Ask your college administrator to add or update your record.', 403);
        }
        if ($student['status'] === 'suspended') {
            jsonError('Your student account has been suspended. Contact your college administrator.', 403);
        }
        if (!empty($student['isRegistered']) && !empty($student['passwordHash'])) {
            jsonError('This student account is already registered. Please sign in or use Forgot Password.', 409);
        }
        generateAndSendOtp($email, $student['name'], 'registration', 'student');
        jsonResponse(['success' => true, 'message' => 'Verification code sent to your email address.', 'email' => $email]);
    }

    if ($path === '/api/auth/student/register') {
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $otp = trim((string)($body['otp'] ?? ''));
        $password = (string)($body['password'] ?? '');
        if (!$email || !$otp || !$password) {
            jsonError('Email, OTP, and password are required.', 422);
        }
        if (strlen($password) < 6) {
            jsonError('Password must be at least 6 characters long.', 422);
        }
        $st = $pdo->prepare('SELECT * FROM students WHERE LOWER(email) = ? LIMIT 1');
        $st->execute([$email]);
        $student = $st->fetch();
        if (!$student) {
            jsonError('Student record not found.', 404);
        }
        if (!verifyOtpCode($email, $otp, 'registration')) {
            jsonError('Invalid or expired verification code.', 400);
        }
        $hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
        $pdo->prepare('UPDATE students SET passwordHash = ?, isRegistered = 1, status = ?, updatedAt = ? WHERE id = ?')
            ->execute([$hash, 'active', nowDt(), $student['id']]);
        $st->execute([$email]);
        $fresh = sanitizeStudent($st->fetch());

        $_SESSION['auth'] = ['id' => $fresh['id'], 'name' => $fresh['name'], 'email' => $fresh['email'], 'role' => 'student'];
        jsonResponse([
            'success' => true,
            'message' => 'Registration completed successfully.',
            'session' => [
                'id' => $fresh['id'],
                'name' => $fresh['name'],
                'email' => $fresh['email'],
                'role' => 'student',
                'student' => $fresh,
            ],
        ]);
    }

    if ($path === '/api/auth/student/login') {
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $password = (string)($body['password'] ?? '');
        if (!$email || !$password) {
            jsonError('Email and password are required.', 422);
        }
        $st = $pdo->prepare('SELECT * FROM students WHERE LOWER(email) = ? LIMIT 1');
        $st->execute([$email]);
        $student = $st->fetch();
        if (!$student || empty($student['passwordHash']) || !password_verify($password, $student['passwordHash'])) {
            jsonError('Invalid email or password.', 401);
        }
        if ($student['status'] === 'suspended') {
            jsonError('Your student account has been suspended. Contact administrator.', 403);
        }
        $clean = sanitizeStudent($student);
        $_SESSION['auth'] = ['id' => $clean['id'], 'name' => $clean['name'], 'email' => $clean['email'], 'role' => 'student'];
        jsonResponse([
            'success' => true,
            'session' => [
                'id' => $clean['id'],
                'name' => $clean['name'],
                'email' => $clean['email'],
                'role' => 'student',
                'student' => $clean,
            ],
        ]);
    }

    if ($path === '/api/auth/student/forgot-password/send-otp') {
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $st = $pdo->prepare('SELECT * FROM students WHERE LOWER(email) = ? LIMIT 1');
        $st->execute([$email]);
        $student = $st->fetch();
        if (!$student) {
            jsonError('No student account found with this email address.', 404);
        }
        generateAndSendOtp($email, $student['name'], 'reset-password', 'student');
        jsonResponse(['success' => true, 'message' => 'Password reset verification code sent to your email.']);
    }

    if ($path === '/api/auth/student/forgot-password/reset') {
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $otp = trim((string)($body['otp'] ?? ''));
        $password = (string)($body['password'] ?? '');
        if (!$email || !$otp || !$password) {
            jsonError('Email, OTP, and new password are required.', 422);
        }
        if (strlen($password) < 6) {
            jsonError('Password must be at least 6 characters long.', 422);
        }
        $st = $pdo->prepare('SELECT * FROM students WHERE LOWER(email) = ? LIMIT 1');
        $st->execute([$email]);
        $student = $st->fetch();
        if (!$student) {
            jsonError('Student account not found.', 404);
        }
        if (!verifyOtpCode($email, $otp, 'reset-password')) {
            jsonError('Invalid or expired verification code.', 400);
        }
        $hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
        $pdo->prepare('UPDATE students SET passwordHash = ?, isRegistered = 1, updatedAt = ? WHERE id = ?')
            ->execute([$hash, nowDt(), $student['id']]);
        jsonResponse(['success' => true, 'message' => 'Password reset successfully. You can now log in with your new password.']);
    }

    if ($path === '/api/auth/admin/login-step1') {
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $password = (string)($body['password'] ?? '');
        if (!$email || !$password) {
            jsonError('Email and password are required.', 422);
        }
        $st = $pdo->prepare('SELECT * FROM admins WHERE LOWER(email) = ? LIMIT 1');
        $st->execute([$email]);
        $admin = $st->fetch();
        if (!$admin || empty($admin['passwordHash']) || !password_verify($password, $admin['passwordHash'])) {
            jsonError('Invalid administrator credentials.', 401);
        }
        if ($admin['status'] === 'suspended') {
            jsonError('Administrator account is suspended.', 403);
        }
        generateAndSendOtp($email, $admin['name'], 'admin-login', 'admin');
        jsonResponse([
            'success' => true,
            'requireOtp' => true,
            'email' => $email,
            'message' => 'A two-factor authentication code has been sent to your administrator email.',
        ]);
    }

    if ($path === '/api/auth/admin/verify-otp') {
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $otp = trim((string)($body['otp'] ?? ''));
        if (!$email || !$otp) {
            jsonError('Email and OTP are required.', 422);
        }
        $st = $pdo->prepare('SELECT * FROM admins WHERE LOWER(email) = ? LIMIT 1');
        $st->execute([$email]);
        $admin = $st->fetch();
        if (!$admin) {
            jsonError('Administrator account not found.', 404);
        }
        if (!verifyOtpCode($email, $otp, 'admin-login')) {
            jsonError('Invalid or expired verification code.', 400);
        }
        $clean = sanitizeAdmin($admin);
        $_SESSION['auth'] = ['id' => $clean['id'], 'name' => $clean['name'], 'email' => $clean['email'], 'role' => 'admin'];
        jsonResponse([
            'success' => true,
            'session' => [
                'id' => $clean['id'],
                'name' => $clean['name'],
                'email' => $clean['email'],
                'role' => 'admin',
                'admin' => $clean,
            ],
        ]);
    }

    if ($path === '/api/auth/resend-otp') {
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $purpose = (string)($body['purpose'] ?? 'registration');
        $role = (string)($body['role'] ?? 'student');
        if (!$email) {
            jsonError('Email address is required.', 422);
        }
        $table = $role === 'admin' ? 'admins' : 'students';
        $st = $pdo->prepare("SELECT name FROM {$table} WHERE LOWER(email) = ? LIMIT 1");
        $st->execute([$email]);
        $name = $st->fetchColumn() ?: 'User';
        generateAndSendOtp($email, (string)$name, $purpose, $role);
        jsonResponse(['success' => true, 'message' => 'A new verification code has been sent to your email.']);
    }

    return false;
}
