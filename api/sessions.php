
<?php
require_once __DIR__ . '/lib/auth.php';
require_once __DIR__ . '/lib/session-service.php';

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

// POST: Accept a pending request and create its session
if ($method === 'POST') {
    if ($user['role'] !== 'tutor') {
        json_out(['error' => 'Only tutors can create booked sessions'], 403);
    }

    $data = json_in();
    $requestId = filter_var($data['request_id'] ?? null, FILTER_VALIDATE_INT);
    if (!$requestId || $requestId < 1) {
        json_out(['error' => 'A valid request ID is required'], 422);
    }

    $pdo = db();
    try {
        $pdo->beginTransaction();
        $stmt = $pdo->prepare(
            'SELECT * FROM tutoring_requests WHERE id = ? FOR UPDATE'
        );
        $stmt->execute([$requestId]);
        $request = $stmt->fetch();

        if (!$request) {
            $pdo->rollBack();
            json_out(['error' => 'Tutoring request not found'], 404);
        }

        if ((int) $request['tutor_id'] !== (int) $user['id']) {
            $pdo->rollBack();
            json_out(['error' => 'You cannot accept this request'], 403);
        }

        if ($request['status'] !== 'pending') {
            $pdo->rollBack();
            json_out(['error' => 'This request is no longer pending'], 409);
        }

        $sessionId = createSessionForRequest($pdo, $request);
        $pdo->commit();

        json_out([
            'message' => 'Request accepted and tutoring session created',
            'session_id' => $sessionId
        ], 201);
    } catch (DomainException $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        json_out(['error' => $e->getMessage()], 409);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        error_log($e->getMessage());
        json_out(['error' => 'Unable to create tutoring session'], 500);
    }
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

    try {
        $pdo->beginTransaction();
        $stmt = $pdo->prepare(
            'SELECT id, request_id, tutor_id, tutee_id, status
             FROM sessions
             WHERE id = ?
             FOR UPDATE'
        );

        $stmt->execute([$sessionId]);
        $session = $stmt->fetch();

        if (!$session) {
            $pdo->rollBack();
            json_out(['error' => 'Session not found'], 404);
        }

        if (
            (int) $session['tutor_id'] !== (int) $user['id'] &&
            (int) $session['tutee_id'] !== (int) $user['id']
        ) {
            $pdo->rollBack();
            json_out(['error' => 'You cannot manage this session'], 403);
        }

        if ($session['status'] !== 'scheduled') {
            $pdo->rollBack();
            json_out(['error' => 'This session is no longer scheduled'], 409);
        }

        $stmt = $pdo->prepare(
            'UPDATE sessions
             SET status = ?
             WHERE id = ?'
        );

        $stmt->execute([$status, $sessionId]);

        if ($status === 'cancelled') {
            $stmt = $pdo->prepare(
                "UPDATE tutoring_requests
                 SET status = 'cancelled'
                 WHERE id = ? AND status = 'accepted'"
            );
            $stmt->execute([$session['request_id']]);
        }

        $pdo->commit();
        json_out([
            'message' => 'Session status updated successfully',
            'session_id' => $sessionId,
            'status' => $status
        ]);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        error_log($e->getMessage());
        json_out(['error' => 'Unable to update session status'], 500);
    }
}

// DELETE: Remove a scheduled session and close its request
if ($method === 'DELETE') {
    if ($user['role'] !== 'tutor') {
        json_out(['error' => 'Only tutors can delete booked sessions'], 403);
    }

    $sessionId = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
    if (!$sessionId || $sessionId < 1) {
        json_out(['error' => 'A valid session ID is required'], 422);
    }

    $pdo = db();
    try {
        $pdo->beginTransaction();
        $stmt = $pdo->prepare(
            'SELECT id, request_id, tutor_id, status
             FROM sessions
             WHERE id = ?
             FOR UPDATE'
        );
        $stmt->execute([$sessionId]);
        $session = $stmt->fetch();

        if (!$session) {
            $pdo->rollBack();
            json_out(['error' => 'Session not found'], 404);
        }

        if ((int) $session['tutor_id'] !== (int) $user['id']) {
            $pdo->rollBack();
            json_out(['error' => 'You cannot delete this session'], 403);
        }

        if ($session['status'] !== 'scheduled') {
            $pdo->rollBack();
            json_out(['error' => 'Only scheduled sessions can be deleted'], 409);
        }

        $stmt = $pdo->prepare(
            'SELECT id FROM session_feedback WHERE session_id = ? LIMIT 1'
        );
        $stmt->execute([$sessionId]);
        if ($stmt->fetch()) {
            $pdo->rollBack();
            json_out(['error' => 'Sessions with feedback cannot be deleted'], 409);
        }

        $stmt = $pdo->prepare(
            "UPDATE tutoring_requests
             SET status = 'cancelled'
             WHERE id = ? AND status = 'accepted'"
        );
        $stmt->execute([$session['request_id']]);

        $stmt = $pdo->prepare('DELETE FROM sessions WHERE id = ?');
        $stmt->execute([$sessionId]);
        $pdo->commit();

        json_out(['message' => 'Session deleted and request cancelled']);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        error_log($e->getMessage());
        json_out(['error' => 'Unable to delete tutoring session'], 500);
    }
}

// Unsupported methods
json_out([
    'error' => 'Method not allowed'
], 405);
