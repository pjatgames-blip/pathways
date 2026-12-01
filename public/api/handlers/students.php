<?php
declare(strict_types=1);

function handleStudentAndAdminRoutes(string $method, string $path): bool
{
    $pdo = getDb();

    // --- STUDENTS ---
    if ($path === '/api/students' && $method === 'GET') {
        $where = [];
        $params = [];
        if (!empty($_GET['course'])) {
            $where[] = 'course = ?';
            $params[] = $_GET['course'];
        }
        if (!empty($_GET['semester'])) {
            $where[] = 'semester = ?';
            $params[] = $_GET['semester'];
        }
        if (!empty($_GET['status'])) {
            $where[] = 'status = ?';
            $params[] = $_GET['status'];
        }
        if (!empty($_GET['search'])) {
            $s = '%' . $_GET['search'] . '%';
            $where[] = '(name LIKE ? OR email LIKE ? OR phone LIKE ? OR rollNo LIKE ?)';
            array_push($params, $s, $s, $s, $s);
        }
        $sql = 'SELECT * FROM students' . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY createdAt DESC';
        $st = $pdo->prepare($sql);
        $st->execute($params);
        jsonResponse(array_map('sanitizeStudent', $st->fetchAll()));
    }

    if ($path === '/api/students' && $method === 'POST') {
        $b = getJsonBody();
        $name = trim((string)($b['name'] ?? ''));
        $course = trim((string)($b['course'] ?? ''));
        $semester = trim((string)($b['semester'] ?? 'I'));
        $email = strtolower(trim((string)($b['email'] ?? '')));
        $phone = trim((string)($b['phone'] ?? ''));
        if (!$name || !$course || !$email) {
            jsonError('Name, course, and email are required.', 422);
        }
        $chk = $pdo->prepare('SELECT id FROM students WHERE LOWER(email) = ? LIMIT 1');
        $chk->execute([$email]);
        if ($chk->fetchColumn()) {
            jsonError('A student with this email address already exists.', 409);
        }
        $id = (string)($b['id'] ?? randomId('std-'));
        $now = nowDt();
        $pdo->prepare('INSERT INTO students (id, name, fathersName, phone, course, semester, section, email, rollNo, gender, addedByAdmin, isRegistered, status, score, completion, applications, projects, certificates, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, 0, 28, 0, 0, 0, ?, ?)')
            ->execute([$id, $name, $b['fathersName'] ?? null, $phone ?: null, $course, $semester, $b['section'] ?? null, $email, $b['rollNo'] ?? null, $b['gender'] ?? null, 'active', $now, $now]);
        $st = $pdo->prepare('SELECT * FROM students WHERE id = ?');
        $st->execute([$id]);
        jsonResponse(sanitizeStudent($st->fetch()), 201);
    }

    if ($path === '/api/students/import-csv' && $method === 'POST') {
        $b = getJsonBody();
        $rows = $b['students'] ?? [];
        if (!is_array($rows) || empty($rows)) {
            jsonError('No student records provided for import.', 422);
        }
        $imported = 0;
        $skipped = 0;
        $chk = $pdo->prepare('SELECT id FROM students WHERE LOWER(email) = ? LIMIT 1');
        $ins = $pdo->prepare('INSERT INTO students (id, name, email, phone, course, semester, rollNo, addedByAdmin, isRegistered, status, score, completion, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, ?, 0, 28, ?, ?)');
        $now = nowDt();
        foreach ($rows as $row) {
            $email = strtolower(trim((string)($row['email'] ?? '')));
            $name = trim((string)($row['name'] ?? ''));
            if (!$email || !$name) {
                $skipped++;
                continue;
            }
            $chk->execute([$email]);
            if ($chk->fetchColumn()) {
                $skipped++;
                continue;
            }
            $ins->execute([randomId('std-'), $name, $email, $row['phone'] ?? null, trim((string)($row['course'] ?? 'BCA')), trim((string)($row['semester'] ?? 'I')), $row['rollNo'] ?? null, 'active', $now, $now]);
            $imported++;
        }
        jsonResponse(['success' => true, 'imported' => $imported, 'skipped' => $skipped, 'message' => "Imported {$imported} student(s). {$skipped} skipped."]);
    }

    if (preg_match('#^/api/students/([^/]+)/(certificates|public-certificates|test-submissions|change-password)$#', $path, $m)) {
        $id = urldecode($m[1]);
        $action = $m[2];
        $st = $pdo->prepare('SELECT * FROM students WHERE id = ? LIMIT 1');
        $st->execute([$id]);
        $student = $st->fetch();
        if (!$student) {
            jsonError('Student not found.', 404);
        }
        if ($action === 'certificates' && $method === 'GET') {
            $c = $pdo->prepare('SELECT * FROM certificates WHERE studentName = ? ORDER BY createdAt DESC');
            $c->execute([$student['name']]);
            jsonResponse($c->fetchAll());
        }
        if ($action === 'public-certificates' && $method === 'GET') {
            $c = $pdo->prepare('SELECT id, programTitle, studentName, verifiedBy, status, createdAt FROM certificates WHERE studentName = ? AND status = ? ORDER BY createdAt DESC');
            $c->execute([$student['name'], 'verified']);
            jsonResponse($c->fetchAll());
        }
        if ($action === 'test-submissions' && $method === 'GET') {
            $ts = $pdo->prepare('SELECT * FROM test_submissions WHERE studentId = ? ORDER BY submittedAt DESC');
            $ts->execute([$id]);
            jsonResponse($ts->fetchAll());
        }
        if ($action === 'change-password' && $method === 'POST') {
            $b = getJsonBody();
            $cur = (string)($b['currentPassword'] ?? '');
            $new = (string)($b['newPassword'] ?? '');
            if (!$cur || !$new) {
                jsonError('Current and new password are required.', 422);
            }
            if (strlen($new) < 6) {
                jsonError('New password must be at least 6 characters.', 422);
            }
            if (empty($student['passwordHash']) || !password_verify($cur, $student['passwordHash'])) {
                jsonError('Current password is incorrect.', 400);
            }
            $pdo->prepare('UPDATE students SET passwordHash = ?, updatedAt = ? WHERE id = ?')
                ->execute([password_hash($new, PASSWORD_BCRYPT, ['cost' => 12]), nowDt(), $id]);
            jsonResponse(['success' => true, 'message' => 'Password changed successfully.']);
        }
    }

    if (preg_match('#^/api/students/([^/]+)$#', $path, $m)) {
        $id = urldecode($m[1]);
        $st = $pdo->prepare('SELECT * FROM students WHERE id = ? LIMIT 1');
        $st->execute([$id]);
        $student = $st->fetch();
        if (!$student) {
            jsonError('Student not found.', 404);
        }
        if ($method === 'GET') {
            jsonResponse(sanitizeStudent($student));
        }
        if ($method === 'PUT') {
            $b = getJsonBody();
            $allowed = ['name', 'fathersName', 'phone', 'course', 'semester', 'section', 'email', 'linkedin', 'github', 'skills', 'goal', 'score', 'completion', 'applications', 'projects', 'certificates', 'avatar', 'bio', 'portfolio', 'gender', 'houseNo', 'district', 'state', 'pinCode', 'dob', 'profileCompletedAt', 'rollNo', 'graduationYear', 'jobType', 'city', 'address', 'softSkills', 'resumeUrl', 'status'];
            $auth = currentAuth();
            $isAdmin = ($auth['role'] ?? '') === 'admin';
            if (!$isAdmin) {
                $allowed = array_diff($allowed, ['score', 'completion', 'applications', 'projects', 'certificates', 'status']);
            }
            $sets = [];
            $vals = [];
            foreach ($allowed as $col) {
                if (array_key_exists($col, $b)) {
                    $sets[] = "`{$col}` = ?";
                    $vals[] = $b[$col] === '' && $col === 'dob' ? null : $b[$col];
                }
            }
            $newGoal = (string)($b['goal'] ?? $student['goal'] ?? '');
            $newPhone = (string)($b['phone'] ?? $student['phone'] ?? '');
            if (empty($student['profileCompletedAt']) && !array_key_exists('profileCompletedAt', $b) && trim($newGoal) !== '' && preg_match('/^[0-9]{10}$/', $newPhone)) {
                $sets[] = '`profileCompletedAt` = ?';
                $vals[] = nowDt();
            }
            $sets[] = '`updatedAt` = ?';
            $vals[] = nowDt();
            $vals[] = $id;
            if ($sets) {
                $pdo->prepare('UPDATE students SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);
            }
            $st->execute([$id]);
            jsonResponse(sanitizeStudent($st->fetch()));
        }
        if ($method === 'DELETE') {
            $pdo->prepare('DELETE FROM students WHERE id = ?')->execute([$id]);
            jsonResponse(['success' => true]);
        }
    }

    // --- ADMINS ---
    if ($path === '/api/admins' && $method === 'GET') {
        $rows = $pdo->query('SELECT * FROM admins ORDER BY createdAt DESC')->fetchAll();
        jsonResponse(array_map('sanitizeAdmin', $rows));
    }

    if ($path === '/api/admins' && $method === 'POST') {
        $b = getJsonBody();
        $name = trim((string)($b['name'] ?? ''));
        $email = strtolower(trim((string)($b['email'] ?? '')));
        $phone = trim((string)($b['phone'] ?? ''));
        $password = (string)($b['password'] ?? 'Admin@123');
        if (!$name || !$email || !$phone) {
            jsonError('Name, email, and phone are required.', 422);
        }
        $chk = $pdo->prepare('SELECT id FROM admins WHERE LOWER(email) = ? LIMIT 1');
        $chk->execute([$email]);
        if ($chk->fetchColumn()) {
            jsonError('An administrator with this email already exists.', 409);
        }
        $id = (string)($b['id'] ?? randomId('adm-'));
        $now = nowDt();
        $perms = json_encode($b['permissions'] ?? []);
        $pdo->prepare('INSERT INTO admins (id, name, phone, email, passwordHash, role, department, permissions, avatar, status, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([$id, $name, $phone, $email, password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]), $b['role'] ?? 'Admin', $b['department'] ?? 'Career & Placement Cell', $perms, $b['avatar'] ?? null, 'active', $now, $now]);
        $st = $pdo->prepare('SELECT * FROM admins WHERE id = ?');
        $st->execute([$id]);
        jsonResponse(sanitizeAdmin($st->fetch()), 201);
    }

    if (preg_match('#^/api/admins/([^/]+)$#', $path, $m)) {
        $id = urldecode($m[1]);
        $st = $pdo->prepare('SELECT * FROM admins WHERE id = ? LIMIT 1');
        $st->execute([$id]);
        $admin = $st->fetch();
        if (!$admin) {
            jsonError('Administrator not found.', 404);
        }
        if ($method === 'GET') {
            jsonResponse(sanitizeAdmin($admin));
        }
        if ($method === 'PUT') {
            $b = getJsonBody();
            $sets = [];
            $vals = [];
            foreach (['name', 'phone', 'department', 'avatar', 'status', 'role'] as $col) {
                if (array_key_exists($col, $b)) {
                    $sets[] = "`{$col}` = ?";
                    $vals[] = $b[$col];
                }
            }
            if (array_key_exists('permissions', $b)) {
                $sets[] = '`permissions` = ?';
                $vals[] = is_string($b['permissions']) ? $b['permissions'] : json_encode($b['permissions']);
            }
            if (!empty($b['password'])) {
                $sets[] = '`passwordHash` = ?';
                $vals[] = password_hash((string)$b['password'], PASSWORD_BCRYPT, ['cost' => 12]);
            }
            $sets[] = '`updatedAt` = ?';
            $vals[] = nowDt();
            $vals[] = $id;
            $pdo->prepare('UPDATE admins SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);
            $st->execute([$id]);
            jsonResponse(sanitizeAdmin($st->fetch()));
        }
        if ($method === 'DELETE') {
            if ($admin['id'] === 'admin-root' || $admin['id'] === 'admin-jatp-main') {
                jsonError('The primary institutional administrator cannot be removed.', 403);
            }
            $pdo->prepare('DELETE FROM admins WHERE id = ?')->execute([$id]);
            jsonResponse(['success' => true]);
        }
    }

    return false;
}
