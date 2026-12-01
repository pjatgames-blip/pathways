<?php
declare(strict_types=1);

function formatProgramRow(array $row): array
{
    foreach (['tags', 'lessons'] as $j) {
        if (isset($row[$j]) && is_string($row[$j])) {
            $d = json_decode($row[$j], true);
            $row[$j] = is_array($d) ? $d : [];
        } elseif (!isset($row[$j])) {
            $row[$j] = [];
        }
    }
    foreach (['rewardPoints', 'viewsCount', 'avgCompletion'] as $i) {
        if (array_key_exists($i, $row)) {
            $row[$i] = (int)$row[$i];
        }
    }
    return $row;
}

function handleProgramCertNotifRoutes(string $method, string $path): bool
{
    $pdo = getDb();

    // --- PROGRAMS & COURSES ---
    if (preg_match('#^/api/(?:programs|courses)(?:/(.*))?$#', $path, $m)) {
        $sub = $m[1] ?? '';

        if ($sub === '' && $method === 'GET') {
            $status = $_GET['status'] ?? 'active';
            $studio = ($_GET['studio'] ?? '') === '1';
            $where = [];
            $params = [];
            if ($status !== 'all') {
                $where[] = 'status = ?';
                $params[] = $status;
            }
            if (!$studio) {
                $where[] = "(visibility = 'Public' OR visibility IS NULL)";
            }
            $sql = 'SELECT * FROM programs' . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY createdAt DESC';
            $st = $pdo->prepare($sql);
            $st->execute($params);
            jsonResponse(array_map('formatProgramRow', $st->fetchAll()));
        }

        if ($sub === '' && $method === 'POST') {
            $b = getJsonBody();
            $title = trim((string)($b['title'] ?? ''));
            $issuer = trim((string)($b['issuer'] ?? ''));
            $visibility = (string)($b['visibility'] ?? 'Public');
            $link = trim((string)($b['link'] ?? ''));
            if (!$link && $visibility === 'Draft') {
                $link = '#';
            }
            if (!$title || !$issuer || !$link) {
                jsonError('Title, issuer, and link are required.', 422);
            }
            $id = (string)($b['id'] ?? randomId('prg-'));
            $now = nowDt();
            $pdo->prepare('INSERT INTO programs (id, title, issuer, description, link, bannerImg, targetCourse, targetSemester, deadline, rewardPoints, status, visibility, restrictions, scheduledAt, tags, lessons, viewsCount, avgCompletion, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
                ->execute([
                    $id, $title, $issuer, $b['description'] ?? null, $link, $b['bannerImg'] ?? null,
                    $b['targetCourse'] ?? 'All', $b['targetSemester'] ?? 'All', $b['deadline'] ?? '2026-12-31',
                    (int)($b['rewardPoints'] ?? 15), $b['status'] ?? 'active', $visibility,
                    $b['restrictions'] ?? 'None', $b['scheduledAt'] ?? null,
                    json_encode($b['tags'] ?? []), json_encode($b['lessons'] ?? []),
                    (int)($b['viewsCount'] ?? 0), (int)($b['avgCompletion'] ?? 0), $now, $now,
                ]);
            $st = $pdo->prepare('SELECT * FROM programs WHERE id = ?');
            $st->execute([$id]);
            jsonResponse(formatProgramRow($st->fetch()), 201);
        }

        if ($sub === 'all-clicks' && $method === 'GET') {
            jsonResponse($pdo->query('SELECT * FROM program_clicks ORDER BY clickedAt DESC LIMIT 500')->fetchAll());
        }

        if (preg_match('#^([^/]+)/click$#', $sub, $cm) && $method === 'POST') {
            $progId = urldecode($cm[1]);
            $b = getJsonBody();
            $studentId = (string)($b['studentId'] ?? '');
            $studentName = (string)($b['studentName'] ?? 'Student');
            $studentPhone = $b['studentPhone'] ?? null;
            if (!$studentId) {
                $st = $pdo->prepare('SELECT id, name, phone FROM students WHERE name = ? LIMIT 1');
                $st->execute([$studentName]);
                if ($s = $st->fetch()) {
                    $studentId = $s['id'];
                    $studentPhone = $s['phone'];
                }
            }
            $clickId = randomId('clk-');
            $pdo->prepare('INSERT INTO program_clicks (id, programId, studentId, studentName, studentPhone, clickedAt) VALUES (?, ?, ?, ?, ?, ?)')
                ->execute([$clickId, $progId, $studentId, $studentName, $studentPhone, nowDt()]);
            $st = $pdo->prepare('SELECT * FROM program_clicks WHERE id = ?');
            $st->execute([$clickId]);
            jsonResponse($st->fetch(), 201);
        }

        if (preg_match('#^([^/]+)/clicks$#', $sub, $cm) && $method === 'GET') {
            $st = $pdo->prepare('SELECT * FROM program_clicks WHERE programId = ? ORDER BY clickedAt DESC');
            $st->execute([urldecode($cm[1])]);
            jsonResponse($st->fetchAll());
        }

        if ($sub !== '' && !str_contains($sub, '/')) {
            $id = urldecode($sub);
            $st = $pdo->prepare('SELECT * FROM programs WHERE id = ? LIMIT 1');
            $st->execute([$id]);
            $prog = $st->fetch();
            if (!$prog) {
                jsonError('Program not found.', 404);
            }
            if ($method === 'GET') {
                jsonResponse(formatProgramRow($prog));
            }
            if ($method === 'PUT') {
                $b = getJsonBody();
                $cols = ['title', 'issuer', 'description', 'link', 'bannerImg', 'targetCourse', 'targetSemester', 'deadline', 'rewardPoints', 'status', 'visibility', 'restrictions', 'scheduledAt', 'viewsCount', 'avgCompletion'];
                $sets = [];
                $vals = [];
                foreach ($cols as $col) {
                    if (array_key_exists($col, $b)) {
                        $sets[] = "`{$col}` = ?";
                        $vals[] = $b[$col];
                    }
                }
                foreach (['tags', 'lessons'] as $j) {
                    if (array_key_exists($j, $b)) {
                        $sets[] = "`{$j}` = ?";
                        $vals[] = is_string($b[$j]) ? $b[$j] : json_encode($b[$j]);
                    }
                }
                $sets[] = '`updatedAt` = ?';
                $vals[] = nowDt();
                $vals[] = $id;
                $pdo->prepare('UPDATE programs SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);
                $st->execute([$id]);
                jsonResponse(formatProgramRow($st->fetch()));
            }
            if ($method === 'DELETE') {
                $pdo->prepare('DELETE FROM programs WHERE id = ?')->execute([$id]);
                jsonResponse(['success' => true]);
            }
        }
    }

    // --- CERTIFICATES ---
    if ($path === '/api/certificates' && $method === 'GET') {
        $where = [];
        $params = [];
        if (!empty($_GET['status'])) {
            $where[] = 'status = ?';
            $params[] = $_GET['status'];
        }
        if (!empty($_GET['studentName'])) {
            $where[] = 'studentName = ?';
            $params[] = $_GET['studentName'];
        }
        $sql = 'SELECT * FROM certificates' . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY createdAt DESC';
        $st = $pdo->prepare($sql);
        $st->execute($params);
        jsonResponse($st->fetchAll());
    }

    if ($path === '/api/certificates' && $method === 'POST') {
        $b = getJsonBody();
        $programTitle = trim((string)($b['programTitle'] ?? ''));
        $studentName = trim((string)($b['studentName'] ?? ''));
        if (!$programTitle || !$studentName) {
            jsonError('Program title and student name are required.', 422);
        }
        $id = (string)($b['id'] ?? randomId('cert-'));
        $now = nowDt();
        $pdo->prepare('INSERT INTO certificates (id, programTitle, studentName, certificateImg, status, createdAt) VALUES (?, ?, ?, ?, ?, ?)')
            ->execute([$id, $programTitle, $studentName, $b['certificateImg'] ?? null, 'pending', $now]);
        $st = $pdo->prepare('SELECT * FROM certificates WHERE id = ?');
        $st->execute([$id]);
        jsonResponse($st->fetch(), 201);
    }

    if (preg_match('#^/api/certificates/verify/([^/]+)$#', $path, $m) && $method === 'GET') {
        $certNo = urldecode($m[1]);
        $st = $pdo->prepare('SELECT id, programTitle, studentName, verifiedBy, status, createdAt FROM certificates WHERE id = ? LIMIT 1');
        $st->execute([$certNo]);
        $cert = $st->fetch();
        if (!$cert) {
            jsonError('Certificate number not found in Podar Pathways registry.', 404);
        }
        jsonResponse(['verified' => $cert['status'] === 'verified', 'certificate' => $cert]);
    }

    if (preg_match('#^/api/certificates/([^/]+)/verify$#', $path, $m) && $method === 'PUT') {
        $id = urldecode($m[1]);
        $b = getJsonBody();
        $status = (string)($b['status'] ?? 'verified');
        $verifiedBy = (string)($b['verifiedBy'] ?? 'Podar Administration');
        $st = $pdo->prepare('SELECT * FROM certificates WHERE id = ? LIMIT 1');
        $st->execute([$id]);
        $cert = $st->fetch();
        if (!$cert) {
            jsonError('Certificate not found.', 404);
        }
        $pdo->prepare('UPDATE certificates SET status = ?, verifiedBy = ? WHERE id = ?')->execute([$status, $verifiedBy, $id]);
        if ($status === 'verified' && $cert['status'] !== 'verified') {
            $pdo->prepare('UPDATE students SET certificates = certificates + 1, score = LEAST(100, score + 10) WHERE name = ?')
                ->execute([$cert['studentName']]);
        }
        $st->execute([$id]);
        jsonResponse($st->fetch());
    }

    if (preg_match('#^/api/certificates/([^/]+)$#', $path, $m) && $method === 'DELETE') {
        $id = urldecode($m[1]);
        $pdo->prepare('DELETE FROM certificates WHERE id = ?')->execute([$id]);
        jsonResponse(['success' => true]);
    }

    // --- NOTIFICATIONS ---
    if ($path === '/api/notifications' && $method === 'GET') {
        $studentId = $_GET['studentId'] ?? null;
        if ($studentId) {
            $st = $pdo->prepare('SELECT * FROM notifications WHERE studentId = ? OR studentId = ? ORDER BY createdAt DESC LIMIT 100');
            $st->execute([$studentId, 'all']);
            jsonResponse($st->fetchAll());
        }
        jsonResponse($pdo->query('SELECT * FROM notifications ORDER BY createdAt DESC LIMIT 100')->fetchAll());
    }

    if ($path === '/api/notifications/read-all' && $method === 'PUT') {
        $b = getJsonBody();
        $studentId = $b['studentId'] ?? null;
        if ($studentId) {
            $pdo->prepare('UPDATE notifications SET isRead = 1 WHERE studentId = ? OR studentId = ?')->execute([$studentId, 'all']);
        } else {
            $pdo->exec('UPDATE notifications SET isRead = 1');
        }
        jsonResponse(['success' => true]);
    }

    if ($path === '/api/notifications/clear/read' && $method === 'DELETE') {
        $studentId = $_GET['studentId'] ?? null;
        if ($studentId) {
            $pdo->prepare('DELETE FROM notifications WHERE isRead = 1 AND studentId = ?')->execute([$studentId]);
        } else {
            $pdo->exec('DELETE FROM notifications WHERE isRead = 1');
        }
        jsonResponse(['success' => true]);
    }

    if (preg_match('#^/api/notifications/([^/]+)/read$#', $path, $m) && $method === 'PUT') {
        $pdo->prepare('UPDATE notifications SET isRead = 1 WHERE id = ?')->execute([urldecode($m[1])]);
        jsonResponse(['success' => true]);
    }

    if (preg_match('#^/api/notifications/([^/]+)$#', $path, $m) && $method === 'DELETE') {
        $pdo->prepare('DELETE FROM notifications WHERE id = ?')->execute([urldecode($m[1])]);
        jsonResponse(['success' => true]);
    }

    return false;
}
