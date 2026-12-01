<?php
declare(strict_types=1);

function formatTestRow(array $row): array
{
    if (isset($row['questions']) && is_string($row['questions'])) {
        $d = json_decode($row['questions'], true);
        $row['questions'] = is_array($d) ? $d : [];
    }
    foreach (['durationMinutes', 'totalMarks', 'passingMarks', 'rewardPoints'] as $i) {
        if (array_key_exists($i, $row)) {
            $row[$i] = (int)$row[$i];
        }
    }
    return $row;
}

function handleAcademicRoutes(string $method, string $path): bool
{
    $pdo = getDb();

    // --- TESTS ---
    if ($path === '/api/tests' && $method === 'GET') {
        $status = $_GET['status'] ?? null;
        if ($status && $status !== 'all') {
            $st = $pdo->prepare('SELECT * FROM tests WHERE status = ? ORDER BY createdAt DESC');
            $st->execute([$status]);
            jsonResponse(array_map('formatTestRow', $st->fetchAll()));
        }
        jsonResponse(array_map('formatTestRow', $pdo->query('SELECT * FROM tests ORDER BY createdAt DESC')->fetchAll()));
    }

    if ($path === '/api/tests' && $method === 'POST') {
        $b = getJsonBody();
        $title = trim((string)($b['title'] ?? ''));
        if (!$title) {
            jsonError('Test title is required.', 422);
        }
        $id = (string)($b['id'] ?? randomId('tst-'));
        $now = nowDt();
        $pdo->prepare('INSERT INTO tests (id, title, category, description, targetCourse, targetSemester, durationMinutes, totalMarks, passingMarks, rewardPoints, status, questions, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([
                $id, $title, $b['category'] ?? 'Technical', $b['description'] ?? null,
                $b['targetCourse'] ?? 'All', $b['targetSemester'] ?? 'All',
                (int)($b['durationMinutes'] ?? 20), (int)($b['totalMarks'] ?? 100),
                (int)($b['passingMarks'] ?? 40), (int)($b['rewardPoints'] ?? 15),
                $b['status'] ?? 'active', json_encode($b['questions'] ?? []), $now, $now,
            ]);
        $st = $pdo->prepare('SELECT * FROM tests WHERE id = ?');
        $st->execute([$id]);
        jsonResponse(formatTestRow($st->fetch()), 201);
    }

    if (preg_match('#^/api/tests/([^/]+)/submit$#', $path, $m) && $method === 'POST') {
        $testId = urldecode($m[1]);
        $st = $pdo->prepare('SELECT * FROM tests WHERE id = ? LIMIT 1');
        $st->execute([$testId]);
        $test = $st->fetch();
        if (!$test) {
            jsonError('Test not found.', 404);
        }
        $test = formatTestRow($test);
        $b = getJsonBody();
        $studentId = (string)($b['studentId'] ?? '');
        $answers = $b['answers'] ?? [];
        $questions = $test['questions'] ?? [];
        $score = 0;
        $totalMarks = 0;
        foreach ($questions as $idx => $q) {
            $marks = (int)($q['marks'] ?? 10);
            $totalMarks += $marks;
            $qKey = $q['id'] ?? $idx;
            $chosen = $answers[$qKey] ?? ($answers[$idx] ?? null);
            if ($chosen !== null && (int)$chosen === (int)($q['correctIndex'] ?? -1)) {
                $score += $marks;
            }
        }
        $totalMarks = $totalMarks > 0 ? $totalMarks : max(1, (int)$test['totalMarks']);
        $pct = (int)round(($score / $totalMarks) * 100);
        $status = $score >= (int)$test['passingMarks'] ? 'passed' : 'completed';

        $studentName = (string)($b['studentName'] ?? 'Student');
        $studentCourse = $b['studentCourse'] ?? null;
        $studentSemester = $b['studentSemester'] ?? null;
        $studentPhone = $b['studentPhone'] ?? null;
        if ($studentId) {
            $sst = $pdo->prepare('SELECT name, phone, course, semester FROM students WHERE id = ? LIMIT 1');
            $sst->execute([$studentId]);
            if ($s = $sst->fetch()) {
                $studentName = $s['name'];
                $studentPhone = $s['phone'];
                $studentCourse = $s['course'];
                $studentSemester = $s['semester'];
            }
        }

        $subId = randomId('sub-');
        $now = nowDt();
        $pdo->prepare('INSERT INTO test_submissions (id, testId, testTitle, studentId, studentName, studentPhone, studentCourse, studentSemester, score, totalMarks, percentage, status, timeSpentSeconds, answers, submittedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([$subId, $testId, $test['title'], $studentId, $studentName, $studentPhone, $studentCourse, $studentSemester, $score, $totalMarks, $pct, $status, (int)($b['timeSpentSeconds'] ?? 0), json_encode($answers), $now]);
        $out = $pdo->prepare('SELECT * FROM test_submissions WHERE id = ?');
        $out->execute([$subId]);
        jsonResponse($out->fetch(), 201);
    }

    if (preg_match('#^/api/tests/([^/]+)$#', $path, $m)) {
        $id = urldecode($m[1]);
        $st = $pdo->prepare('SELECT * FROM tests WHERE id = ? LIMIT 1');
        $st->execute([$id]);
        $test = $st->fetch();
        if (!$test) {
            jsonError('Test not found.', 404);
        }
        if ($method === 'GET') {
            jsonResponse(formatTestRow($test));
        }
        if ($method === 'PUT') {
            $b = getJsonBody();
            $sets = [];
            $vals = [];
            foreach (['title', 'category', 'description', 'targetCourse', 'targetSemester', 'durationMinutes', 'totalMarks', 'passingMarks', 'rewardPoints', 'status'] as $col) {
                if (array_key_exists($col, $b)) {
                    $sets[] = "`{$col}` = ?";
                    $vals[] = $b[$col];
                }
            }
            if (array_key_exists('questions', $b)) {
                $sets[] = '`questions` = ?';
                $vals[] = is_string($b['questions']) ? $b['questions'] : json_encode($b['questions']);
            }
            $sets[] = '`updatedAt` = ?';
            $vals[] = nowDt();
            $vals[] = $id;
            $pdo->prepare('UPDATE tests SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);
            $st->execute([$id]);
            jsonResponse(formatTestRow($st->fetch()));
        }
        if ($method === 'DELETE') {
            $pdo->prepare('DELETE FROM tests WHERE id = ?')->execute([$id]);
            jsonResponse(['success' => true]);
        }
    }

    // --- TEST SUBMISSIONS ---
    if ($path === '/api/test-submissions' && $method === 'GET') {
        $where = [];
        $params = [];
        if (!empty($_GET['testId'])) {
            $where[] = 'testId = ?';
            $params[] = $_GET['testId'];
        }
        if (!empty($_GET['studentId'])) {
            $where[] = 'studentId = ?';
            $params[] = $_GET['studentId'];
        }
        $sql = 'SELECT * FROM test_submissions' . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY submittedAt DESC';
        $st = $pdo->prepare($sql);
        $st->execute($params);
        jsonResponse($st->fetchAll());
    }

    if (preg_match('#^/api/test-submissions/([^/]+)/review$#', $path, $m) && $method === 'PUT') {
        $id = urldecode($m[1]);
        $b = getJsonBody();
        $pdo->prepare('UPDATE test_submissions SET adminRemarks = ?, status = ?, checkedAt = ? WHERE id = ?')
            ->execute([$b['adminRemarks'] ?? null, $b['status'] ?? 'reviewed', nowDt(), $id]);
        $st = $pdo->prepare('SELECT * FROM test_submissions WHERE id = ?');
        $st->execute([$id]);
        jsonResponse($st->fetch() ?: ['success' => true]);
    }

    if (preg_match('#^/api/test-submissions/([^/]+)$#', $path, $m) && $method === 'GET') {
        $st = $pdo->prepare('SELECT * FROM test_submissions WHERE id = ? LIMIT 1');
        $st->execute([urldecode($m[1])]);
        $row = $st->fetch();
        if (!$row) {
            jsonError('Submission not found.', 404);
        }
        jsonResponse($row);
    }

    // --- SCHEDULES ---
    if ($path === '/api/schedules' && $method === 'GET') {
        jsonResponse($pdo->query('SELECT * FROM schedules ORDER BY date ASC, startTime ASC')->fetchAll());
    }

    if ($path === '/api/schedules' && $method === 'POST') {
        $b = getJsonBody();
        $title = trim((string)($b['title'] ?? ''));
        $date = trim((string)($b['date'] ?? ''));
        if (!$title || !$date) {
            jsonError('Title and date are required.', 422);
        }
        $id = (string)($b['id'] ?? randomId('sch-'));
        $now = nowDt();
        $pdo->prepare('INSERT INTO schedules (id, title, category, date, startTime, endTime, location, meetLink, targetCourse, targetSemester, instructor, description, isMandatory, createdBy, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([
                $id, $title, $b['category'] ?? 'Lecture', $date, $b['startTime'] ?? null, $b['endTime'] ?? null,
                $b['location'] ?? null, $b['meetLink'] ?? null, $b['targetCourse'] ?? 'All', $b['targetSemester'] ?? 'All',
                $b['instructor'] ?? null, $b['description'] ?? null, !empty($b['isMandatory']) ? 1 : 0,
                $b['createdBy'] ?? 'Admin', $now, $now,
            ]);
        $st = $pdo->prepare('SELECT * FROM schedules WHERE id = ?');
        $st->execute([$id]);
        jsonResponse($st->fetch(), 201);
    }

    if (preg_match('#^/api/schedules/([^/]+)$#', $path, $m)) {
        $id = urldecode($m[1]);
        $st = $pdo->prepare('SELECT * FROM schedules WHERE id = ? LIMIT 1');
        $st->execute([$id]);
        $row = $st->fetch();
        if (!$row) {
            jsonError('Schedule not found.', 404);
        }
        if ($method === 'GET') {
            jsonResponse($row);
        }
        if ($method === 'PUT') {
            $b = getJsonBody();
            $sets = [];
            $vals = [];
            foreach (['title', 'category', 'date', 'startTime', 'endTime', 'location', 'meetLink', 'targetCourse', 'targetSemester', 'instructor', 'description', 'isMandatory'] as $col) {
                if (array_key_exists($col, $b)) {
                    $sets[] = "`{$col}` = ?";
                    $vals[] = $col === 'isMandatory' ? (!empty($b[$col]) ? 1 : 0) : $b[$col];
                }
            }
            $sets[] = '`updatedAt` = ?';
            $vals[] = nowDt();
            $vals[] = $id;
            $pdo->prepare('UPDATE schedules SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);
            $st->execute([$id]);
            jsonResponse($st->fetch());
        }
        if ($method === 'DELETE') {
            $pdo->prepare('DELETE FROM schedules WHERE id = ?')->execute([$id]);
            jsonResponse(['success' => true]);
        }
    }

    // --- ATTENDANCE ---
    if ($path === '/api/attendance' && $method === 'GET') {
        $where = [];
        $params = [];
        if (!empty($_GET['scheduleId'])) {
            $where[] = 'scheduleId = ?';
            $params[] = $_GET['scheduleId'];
        }
        if (!empty($_GET['studentId'])) {
            $where[] = 'studentId = ?';
            $params[] = $_GET['studentId'];
        }
        $sql = 'SELECT * FROM attendance' . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY markedAt DESC';
        $st = $pdo->prepare($sql);
        $st->execute($params);
        jsonResponse($st->fetchAll());
    }

    if ($path === '/api/attendance/mark' && $method === 'POST') {
        $b = getJsonBody();
        $scheduleId = (string)($b['scheduleId'] ?? '');
        $records = $b['records'] ?? [];
        if (!$scheduleId || !is_array($records)) {
            jsonError('scheduleId and records are required.', 422);
        }
        $now = nowDt();
        $stmt = $pdo->prepare('INSERT INTO attendance (id, scheduleId, studentId, studentName, course, semester, status, markedAt, markedBy, remarks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE status = VALUES(status), markedAt = VALUES(markedAt), markedBy = VALUES(markedBy), remarks = VALUES(remarks)');
        foreach ($records as $r) {
            if (empty($r['studentId']) || empty($r['status'])) {
                continue;
            }
            $stmt->execute([
                randomId('att-'), $scheduleId, $r['studentId'], $r['studentName'] ?? null,
                $r['course'] ?? null, $r['semester'] ?? null, $r['status'],
                $now, $b['markedBy'] ?? 'Admin', $r['remarks'] ?? null,
            ]);
        }
        jsonResponse(['success' => true]);
    }

    if ($path === '/api/attendance/summary/overview' && $method === 'GET') {
        $rows = $pdo->query("SELECT status, COUNT(*) AS cnt FROM attendance GROUP BY status")->fetchAll();
        $summary = ['Present' => 0, 'Absent' => 0, 'Late' => 0, 'Excused' => 0];
        foreach ($rows as $r) {
            $summary[$r['status']] = (int)$r['cnt'];
        }
        jsonResponse($summary);
    }

    if (preg_match('#^/api/attendance/student/([^/]+)$#', $path, $m) && $method === 'GET') {
        $st = $pdo->prepare('SELECT * FROM attendance WHERE studentId = ? ORDER BY markedAt DESC');
        $st->execute([urldecode($m[1])]);
        jsonResponse($st->fetchAll());
    }

    return false;
}
