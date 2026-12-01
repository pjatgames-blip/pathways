<?php
declare(strict_types=1);

function hydrateProjectPost(array $post, ?string $currentStudentId = null): array
{
    $pdo = getDb();
    $imgSt = $pdo->prepare('SELECT * FROM project_images WHERE postId = ? ORDER BY orderIndex ASC');
    $imgSt->execute([$post['id']]);
    $post['images'] = $imgSt->fetchAll();
    $post['likesCount'] = (int)($post['likesCount'] ?? 0);
    $post['commentsCount'] = (int)($post['commentsCount'] ?? 0);
    $post['isLiked'] = false;
    $post['isBookmarked'] = false;
    if ($currentStudentId) {
        $l = $pdo->prepare('SELECT 1 FROM project_likes WHERE postId = ? AND studentId = ? LIMIT 1');
        $l->execute([$post['id'], $currentStudentId]);
        $post['isLiked'] = (bool)$l->fetchColumn();
        $bm = $pdo->prepare('SELECT 1 FROM project_bookmarks WHERE postId = ? AND studentId = ? LIMIT 1');
        $bm->execute([$post['id'], $currentStudentId]);
        $post['isBookmarked'] = (bool)$bm->fetchColumn();
    }
    return $post;
}

function handleProjectRoutes(string $method, string $path): bool
{
    if (!str_starts_with($path, '/api/projects')) {
        return false;
    }

    $pdo = getDb();
    $currentStudentId = $_GET['currentStudentId'] ?? ($_GET['studentId'] ?? null);

    if ($path === '/api/projects' && $method === 'GET') {
        $limit = max(1, min(100, (int)($_GET['limit'] ?? 50)));
        $where = ["status = 'active'"];
        $params = [];
        if (!empty($_GET['category']) && $_GET['category'] !== 'All') {
            $where[] = 'category = ?';
            $params[] = $_GET['category'];
        }
        if (!empty($_GET['studentId']) && empty($_GET['currentStudentId'])) {
            $where[] = 'studentId = ?';
            $params[] = $_GET['studentId'];
        }
        if (!empty($_GET['search'])) {
            $s = '%' . $_GET['search'] . '%';
            $where[] = '(title LIKE ? OR description LIKE ? OR tags LIKE ?)';
            array_push($params, $s, $s, $s);
        }
        $sql = 'SELECT * FROM project_posts WHERE ' . implode(' AND ', $where) . " ORDER BY createdAt DESC LIMIT {$limit}";
        $st = $pdo->prepare($sql);
        $st->execute($params);
        $rows = $st->fetchAll();
        $out = array_map(fn($p) => hydrateProjectPost($p, $currentStudentId), $rows);
        jsonResponse($out);
    }

    if ($path === '/api/projects' && $method === 'POST') {
        $b = getJsonBody();
        $title = trim((string)($b['title'] ?? ''));
        $desc = trim((string)($b['description'] ?? ''));
        $studentId = trim((string)($b['studentId'] ?? ''));
        if (!$title || !$desc || !$studentId) {
            jsonError('Title, description, and studentId are required.', 422);
        }
        $id = randomId('prj-');
        $now = nowDt();
        $tags = is_array($b['tags'] ?? null) ? implode(', ', $b['tags']) : (string)($b['tags'] ?? '');
        $pdo->prepare('INSERT INTO project_posts (id, studentId, studentName, studentAvatar, studentCourse, studentSemester, title, description, category, demoUrl, githubUrl, youtubeUrl, tags, likesCount, commentsCount, status, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?)')
            ->execute([
                $id, $studentId, $b['studentName'] ?? 'Student', $b['studentAvatar'] ?? null,
                $b['studentCourse'] ?? 'BCA', $b['studentSemester'] ?? 'V',
                $title, $desc, $b['category'] ?? 'Web Development',
                $b['demoUrl'] ?? null, $b['githubUrl'] ?? null, $b['youtubeUrl'] ?? null,
                $tags, 'active', $now, $now,
            ]);
        if (!empty($b['images']) && is_array($b['images'])) {
            $ins = $pdo->prepare('INSERT INTO project_images (id, postId, imageUrl, caption, orderIndex, createdAt) VALUES (?, ?, ?, ?, ?, ?)');
            foreach ($b['images'] as $idx => $img) {
                $url = is_array($img) ? ($img['imageUrl'] ?? ($img['url'] ?? '')) : (string)$img;
                if ($url !== '') {
                    $ins->execute([randomId('img-'), $id, $url, is_array($img) ? ($img['caption'] ?? null) : null, $idx, $now]);
                }
            }
        }
        $pdo->prepare('UPDATE students SET projects = projects + 1 WHERE id = ?')->execute([$studentId]);
        $st = $pdo->prepare('SELECT * FROM project_posts WHERE id = ?');
        $st->execute([$id]);
        jsonResponse(hydrateProjectPost($st->fetch(), $studentId), 201);
    }

    if ($path === '/api/projects/categories') {
        if ($method === 'GET') {
            jsonResponse($pdo->query('SELECT * FROM project_categories ORDER BY orderIndex ASC, name ASC')->fetchAll());
        }
        if ($method === 'POST') {
            $b = getJsonBody();
            $name = trim((string)($b['name'] ?? ''));
            if (!$name) {
                jsonError('Category name is required.', 422);
            }
            $id = randomId('cat-');
            $slug = strtolower(trim((string)preg_replace('/[^a-z0-9]+/i', '-', $name), '-'));
            $pdo->prepare('INSERT INTO project_categories (id, name, slug, icon, color, orderIndex, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)')
                ->execute([$id, $name, $slug, $b['icon'] ?? 'Code', $b['color'] ?? '#0d9488', (int)($b['orderIndex'] ?? 99), nowDt()]);
            $st = $pdo->prepare('SELECT * FROM project_categories WHERE id = ?');
            $st->execute([$id]);
            jsonResponse($st->fetch(), 201);
        }
    }

    if (preg_match('#^/api/projects/categories/([^/]+)$#', $path, $m) && $method === 'DELETE') {
        $pdo->prepare('DELETE FROM project_categories WHERE id = ?')->execute([urldecode($m[1])]);
        jsonResponse(['success' => true]);
    }

    if ($path === '/api/projects/admin/reports' && $method === 'GET') {
        jsonResponse($pdo->query('SELECT * FROM project_reports ORDER BY createdAt DESC')->fetchAll());
    }

    if (preg_match('#^/api/projects/admin/reports/([^/]+)$#', $path, $m) && $method === 'DELETE') {
        $pdo->prepare('DELETE FROM project_reports WHERE id = ?')->execute([urldecode($m[1])]);
        jsonResponse(['success' => true]);
    }

    if ($path === '/api/projects/admin/stats' && $method === 'GET') {
        jsonResponse([
            'totalPosts' => (int)$pdo->query('SELECT COUNT(*) FROM project_posts')->fetchColumn(),
            'totalLikes' => (int)$pdo->query('SELECT COUNT(*) FROM project_likes')->fetchColumn(),
            'totalComments' => (int)$pdo->query('SELECT COUNT(*) FROM project_comments')->fetchColumn(),
            'pendingReports' => (int)$pdo->query("SELECT COUNT(*) FROM project_reports WHERE status = 'pending'")->fetchColumn(),
        ]);
    }

    if ($path === '/api/projects/notifications' && $method === 'GET') {
        $sid = $_GET['studentId'] ?? '';
        $st = $pdo->prepare('SELECT * FROM project_notifications WHERE studentId = ? ORDER BY createdAt DESC LIMIT 50');
        $st->execute([$sid]);
        jsonResponse($st->fetchAll());
    }

    if ($path === '/api/projects/notifications/read' && $method === 'PUT') {
        $b = getJsonBody();
        if (!empty($b['studentId'])) {
            $pdo->prepare('UPDATE project_notifications SET isRead = 1 WHERE studentId = ?')->execute([$b['studentId']]);
        }
        jsonResponse(['success' => true]);
    }

    if (preg_match('#^/api/projects/comments/([^/]+)$#', $path, $m) && $method === 'DELETE') {
        $cid = urldecode($m[1]);
        $st = $pdo->prepare('SELECT postId FROM project_comments WHERE id = ? LIMIT 1');
        $st->execute([$cid]);
        $postId = $st->fetchColumn();
        $pdo->prepare('DELETE FROM project_comments WHERE id = ?')->execute([$cid]);
        if ($postId) {
            $pdo->prepare('UPDATE project_posts SET commentsCount = GREATEST(0, commentsCount - 1) WHERE id = ?')->execute([$postId]);
        }
        jsonResponse(['success' => true]);
    }

    if (preg_match('#^/api/projects/([^/]+)/(like|bookmark|comments|report)$#', $path, $m)) {
        $postId = urldecode($m[1]);
        $action = $m[2];
        $b = getJsonBody();

        if ($action === 'like' && $method === 'POST') {
            $sid = (string)($b['studentId'] ?? '');
            $chk = $pdo->prepare('SELECT id FROM project_likes WHERE postId = ? AND studentId = ? LIMIT 1');
            $chk->execute([$postId, $sid]);
            $existing = $chk->fetchColumn();
            if ($existing) {
                $pdo->prepare('DELETE FROM project_likes WHERE id = ?')->execute([$existing]);
                $pdo->prepare('UPDATE project_posts SET likesCount = GREATEST(0, likesCount - 1) WHERE id = ?')->execute([$postId]);
                $liked = false;
            } else {
                $pdo->prepare('INSERT INTO project_likes (id, postId, studentId, createdAt) VALUES (?, ?, ?, ?)')->execute([randomId('lik-'), $postId, $sid, nowDt()]);
                $pdo->prepare('UPDATE project_posts SET likesCount = likesCount + 1 WHERE id = ?')->execute([$postId]);
                $liked = true;
            }
            $cnt = (int)$pdo->query("SELECT likesCount FROM project_posts WHERE id = " . $pdo->quote($postId))->fetchColumn();
            jsonResponse(['liked' => $liked, 'likesCount' => $cnt]);
        }

        if ($action === 'bookmark' && $method === 'POST') {
            $sid = (string)($b['studentId'] ?? '');
            $chk = $pdo->prepare('SELECT id FROM project_bookmarks WHERE postId = ? AND studentId = ? LIMIT 1');
            $chk->execute([$postId, $sid]);
            $existing = $chk->fetchColumn();
            if ($existing) {
                $pdo->prepare('DELETE FROM project_bookmarks WHERE id = ?')->execute([$existing]);
                jsonResponse(['bookmarked' => false]);
            }
            $pdo->prepare('INSERT INTO project_bookmarks (id, postId, studentId, createdAt) VALUES (?, ?, ?, ?)')->execute([randomId('bmk-'), $postId, $sid, nowDt()]);
            jsonResponse(['bookmarked' => true]);
        }

        if ($action === 'comments' && $method === 'GET') {
            $st = $pdo->prepare('SELECT * FROM project_comments WHERE postId = ? ORDER BY createdAt ASC');
            $st->execute([$postId]);
            jsonResponse($st->fetchAll());
        }

        if ($action === 'comments' && $method === 'POST') {
            $content = trim((string)($b['content'] ?? ''));
            if (!$content) {
                jsonError('Comment content is required.', 422);
            }
            $cid = randomId('cmt-');
            $now = nowDt();
            $pdo->prepare('INSERT INTO project_comments (id, postId, parentId, studentId, studentName, studentAvatar, content, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
                ->execute([$cid, $postId, $b['parentId'] ?? null, $b['studentId'] ?? '', $b['studentName'] ?? 'Student', $b['studentAvatar'] ?? null, $content, $now, $now]);
            $pdo->prepare('UPDATE project_posts SET commentsCount = commentsCount + 1 WHERE id = ?')->execute([$postId]);
            $st = $pdo->prepare('SELECT * FROM project_comments WHERE id = ?');
            $st->execute([$cid]);
            jsonResponse($st->fetch(), 201);
        }

        if ($action === 'report' && $method === 'POST') {
            $rid = randomId('rep-');
            $pdo->prepare('INSERT INTO project_reports (id, postId, reporterId, reporterName, reason, details, status, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
                ->execute([$rid, $postId, $b['reporterId'] ?? '', $b['reporterName'] ?? 'Student', $b['reason'] ?? 'Inappropriate content', $b['details'] ?? null, 'pending', nowDt()]);
            jsonResponse(['success' => true, 'id' => $rid], 201);
        }
    }

    if (preg_match('#^/api/projects/([^/]+)$#', $path, $m)) {
        $id = urldecode($m[1]);
        $st = $pdo->prepare('SELECT * FROM project_posts WHERE id = ? LIMIT 1');
        $st->execute([$id]);
        $post = $st->fetch();
        if (!$post) {
            jsonError('Project not found.', 404);
        }
        if ($method === 'GET') {
            jsonResponse(hydrateProjectPost($post, $currentStudentId));
        }
        if ($method === 'PUT') {
            $b = getJsonBody();
            $sets = [];
            $vals = [];
            foreach (['title', 'description', 'category', 'demoUrl', 'githubUrl', 'youtubeUrl', 'status'] as $col) {
                if (array_key_exists($col, $b)) {
                    $sets[] = "`{$col}` = ?";
                    $vals[] = $b[$col];
                }
            }
            if (array_key_exists('tags', $b)) {
                $sets[] = '`tags` = ?';
                $vals[] = is_array($b['tags']) ? implode(', ', $b['tags']) : (string)$b['tags'];
            }
            $sets[] = '`updatedAt` = ?';
            $vals[] = nowDt();
            $vals[] = $id;
            $pdo->prepare('UPDATE project_posts SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);
            $st->execute([$id]);
            jsonResponse(hydrateProjectPost($st->fetch(), $currentStudentId));
        }
        if ($method === 'DELETE') {
            $pdo->prepare('DELETE FROM project_images WHERE postId = ?')->execute([$id]);
            $pdo->prepare('DELETE FROM project_comments WHERE postId = ?')->execute([$id]);
            $pdo->prepare('DELETE FROM project_likes WHERE postId = ?')->execute([$id]);
            $pdo->prepare('DELETE FROM project_bookmarks WHERE postId = ?')->execute([$id]);
            $pdo->prepare('DELETE FROM project_posts WHERE id = ?')->execute([$id]);
            jsonResponse(['success' => true]);
        }
    }

    return false;
}
