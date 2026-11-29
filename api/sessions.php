
<?php
require_once __DIR__ . '/lib/auth.php';

$user = require_auth();

$method = $_SERVER['REQUEST_METHOD'];

// GET: View sessions based on user role
if ($method === 'GET') {

    $pdo = db();

    $sql = '
        SELECT
            s.id,
            s.request_id,
            s.tutor_id,
            tutor.full_name AS tutor_name,
            s.tutee_id,
            tutee.full_name AS tutee_name,
            s.session_date,
            s.start_time,
            s.end_time,
            s.status,
            s.created_at
        FROM sessions s
        JOIN users tutor ON tutor.id = s.tutor_id
        JOIN users tutee ON tutee.id = s.tutee_id
    ';

    // Adviser: View ALL sessions
    if ($user['role'] === 'adviser') {

        $sql .= '
            ORDER BY s.session_date ASC, s.start_time ASC
        ';

        $stmt = $pdo->query($sql);

    // Tutor or Tutee: View only their own sessions
    } elseif (in_array($user['role'], ['tutor', 'tutee'], true)) {

        $sql .= '
            WHERE s.tutor_id = ? OR s.tutee_id = ?
            ORDER BY s.session_date ASC, s.start_time ASC
        ';

        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            $user['id'],
            $user['id']
        ]);

    } else {
        json_out([
            'error' => 'You do not have permission to view sessions'
        ], 403);
    }

    json_out([
        'sessions' => $stmt->fetchAll()
    ]);
}

// PATCH: Update session status
if ($method === 'PATCH') {

    $data = json_in();

    $sessionId = filter_var(
        $data['session_id'] ?? null,
        FILTER_VALIDATE_INT
    );

    $status = $data['status'] ?? '';

    if (!$sessionId || !in_array(
        $status,
        ['completed', 'cancelled'],
        true
    )) {
        json_out([
            'error' => 'Please provide a valid session ID and status'
        ], 422);
    }

    $pdo = db();

    $stmt = $pdo->prepare(
        'SELECT id, tutor_id, tutee_id, status
         FROM sessions
         WHERE id = ?
         LIMIT 1'
    );

    $stmt->execute([$sessionId]);
    $session = $stmt->fetch();

    if (!$session) {
        json_out([
            'error' => 'Session not found'
        ], 404);
    }

    // Only the assigned tutor or tutee can manage the session.
    if (
        (int) $session['tutor_id'] !== (int) $user['id'] &&
        (int) $session['tutee_id'] !== (int) $user['id']
    ) {
        json_out([
            'error' => 'You cannot manage this session'
        ], 403);
    }

    if ($session['status'] !== 'scheduled') {
        json_out([
            'error' => 'This session is no longer scheduled'
        ], 409);
    }

    $stmt = $pdo->prepare(
        'UPDATE sessions
         SET status = ?
         WHERE id = ?'
    );

    $stmt->execute([
        $status,
        $sessionId
    ]);

    json_out([
        'message' => 'Session status updated successfully',
        'session_id' => $sessionId,
        'status' => $status
    ]);
}

// Unsupported methods
json_out([
    'error' => 'Method not allowed'
], 405);
