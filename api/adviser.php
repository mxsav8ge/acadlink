
<?php
require_once __DIR__ . '/lib/auth.php';

// Only advisers can access this endpoint.
$user = require_auth(['adviser']);

$method = $_SERVER['REQUEST_METHOD'];

// GET: View all tutor accounts

if ($method === 'GET') {

    $pdo = db();

    $stmt = $pdo->prepare(
        'SELECT
            u.id,
            u.full_name,
            u.email,
            u.status AS account_status,
            tp.id AS tutor_profile_id,
            tp.bio,
            tp.status AS profile_status,
            GROUP_CONCAT(DISTINCT ts.subject ORDER BY ts.subject SEPARATOR ", ") AS subjects,
            (SELECT COUNT(*) FROM sessions s WHERE s.tutor_id = u.id) AS total_sessions,
            (SELECT COUNT(*) FROM sessions s WHERE s.tutor_id = u.id AND s.status = "completed") AS completed_sessions
         FROM users u
         LEFT JOIN tutor_profiles tp ON tp.user_id = u.id
         LEFT JOIN tutor_subjects ts ON ts.tutor_profile_id = tp.id
         WHERE u.role = ?
         GROUP BY u.id, u.full_name, u.email, u.status,
                  tp.id, tp.bio, tp.status
         ORDER BY u.full_name ASC'
    );

    $stmt->execute(['tutor']);

    json_out([
        'tutors' => $stmt->fetchAll()
    ]);
}


// PATCH: Deactivate a tutor account
if ($method === 'PATCH') {

    $data = json_in();

    $tutorId = filter_var(
        $data['tutor_id'] ?? null,
        FILTER_VALIDATE_INT
    );

    if (!$tutorId || $tutorId < 1) {
        json_out([
            'error' => 'Please provide a valid tutor ID'
        ], 422);
    }

    $pdo = db();

    // Check whether the account exists and belongs to a tutor.
    $stmt = $pdo->prepare(
        'SELECT id, status
         FROM users
         WHERE id = ? AND role = ?
         LIMIT 1'
    );

    $stmt->execute([
        $tutorId,
        'tutor'
    ]);

    $tutor = $stmt->fetch();

    if (!$tutor) {
        json_out([
            'error' => 'Tutor account not found'
        ], 404);
    }

    if ($tutor['status'] === 'deactivated') {
        json_out([
            'error' => 'Tutor account is already deactivated'
        ], 409);
    }

    try {

        $pdo->beginTransaction();

        // Deactivate the tutor's user account.
        $stmt = $pdo->prepare(
            'UPDATE users
             SET status = ?
             WHERE id = ? AND role = ?'
        );

        $stmt->execute([
            'deactivated',
            $tutorId,
            'tutor'
        ]);

        // Also deactivate the tutor profile.
        $stmt = $pdo->prepare(
            'UPDATE tutor_profiles
             SET status = ?
             WHERE user_id = ?'
        );

        $stmt->execute([
            'inactive',
            $tutorId
        ]);

        $pdo->commit();

        json_out([
            'message' => 'Tutor account deactivated successfully',
            'tutor_id' => (int) $tutorId,
            'status' => 'deactivated'
        ]);

    } catch (Throwable $e) {

        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        throw $e;
    }
}

// Unsupported methods
json_out([
    'error' => 'Method not allowed'
], 405);
