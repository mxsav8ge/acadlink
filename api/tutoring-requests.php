
<?php
require __DIR__ . '/lib/auth.php';
require_once __DIR__ . '/lib/session-service.php';

$user = require_auth();
$pdo = db();

$method = $_SERVER['REQUEST_METHOD'];

// GET: Search matching tutors or view requests
if ($method === 'GET') {

    // Tutee: Search matching tutors
    if ($user['role'] === 'tutee' && isset($_GET['subject'])) {
        $subject = trim($_GET['subject']);
        $date = $_GET['date'] ?? '';
        $start = $_GET['start_time'] ?? '';
        $end = $_GET['end_time'] ?? '';

        $validDate = DateTime::createFromFormat('!Y-m-d', $date);

        if (
            $subject === '' ||
            !$validDate ||
            $validDate->format('Y-m-d') !== $date ||
            $date < date('Y-m-d') ||
            !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/', $start) ||
            !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/', $end) ||
            $start >= $end
        ) {
            json_out(['error' => 'Please provide a valid subject, date, and time range'], 422);
        }

        $day = date('l', strtotime($date));

        $stmt = $pdo->prepare(
            "SELECT DISTINCT
                u.id AS tutor_id,
                u.full_name,
                tp.bio,
                ts.subject AS matched_subject,
                ta.available_day,
                ta.start_time AS available_start_time,
                ta.end_time AS available_end_time
             FROM users u
             JOIN tutor_profiles tp ON tp.user_id = u.id
             JOIN tutor_subjects ts ON ts.tutor_profile_id = tp.id
             JOIN tutor_availability ta ON ta.tutor_profile_id = tp.id
             WHERE u.role = 'tutor'
             AND u.status = 'active'
             AND tp.status = 'active'
             AND LOWER(ts.subject) = LOWER(?)
             AND ta.available_day = ?
             AND ta.start_time <= ?
             AND ta.end_time >= ?
             AND NOT EXISTS (
                 SELECT 1 FROM sessions s
                 WHERE s.tutor_id = u.id
                 AND s.session_date = ?
                 AND s.status = 'scheduled'
                 AND s.start_time < ?
                 AND s.end_time > ?
             )
             ORDER BY u.full_name"
        );

        $stmt->execute([
            $subject,
            $day,
            $start,
            $end,
            $date,
            $end,
            $start
        ]);

        json_out([
            'matching_tutors' => $stmt->fetchAll()
        ]);
    }

    // Tutee: View own requests
    if ($user['role'] === 'tutee') {
        $stmt = $pdo->prepare(
            'SELECT * FROM tutoring_requests
             WHERE tutee_id = ?
             ORDER BY created_at DESC'
        );
        $stmt->execute([$user['id']]);

        json_out(['requests' => $stmt->fetchAll()]);
    }

    // Tutor: View incoming requests
    if ($user['role'] === 'tutor') {
        $stmt = $pdo->prepare(
            'SELECT tr.*, u.full_name AS tutee_name
             FROM tutoring_requests tr
             JOIN users u ON u.id = tr.tutee_id
             WHERE tr.tutor_id = ?
             ORDER BY tr.created_at DESC'
        );
        $stmt->execute([$user['id']]);

        json_out(['requests' => $stmt->fetchAll()]);
    }

    json_out(['error' => 'You do not have permission to view requests'], 403);
}

// POST: Tutee creates a tutoring request
if ($method === 'POST') {
    if ($user['role'] !== 'tutee') {
        json_out(['error' => 'Only tutees can create tutoring requests'], 403);
    }

    $data = json_in();

    $tutorId = filter_var($data['tutor_id'] ?? null, FILTER_VALIDATE_INT);
    $subject = trim($data['subject'] ?? '');
    $date = $data['preferred_date'] ?? '';
    $start = $data['preferred_start_time'] ?? '';
    $end = $data['preferred_end_time'] ?? '';

    $validDate = DateTime::createFromFormat('!Y-m-d', $date);

    if (
        !$tutorId ||
        $subject === '' ||
        mb_strlen($subject) > 100 ||
        !$validDate ||
        $validDate->format('Y-m-d') !== $date ||
        $date < date('Y-m-d') ||
        !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/', $start) ||
        !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/', $end) ||
        $start >= $end
    ) {
        json_out(['error' => 'Please provide valid tutoring request details'], 422);
    }

    if ($tutorId === (int) $user['id']) {
        json_out(['error' => 'You cannot send a request to yourself'], 422);
    }

    // Check tutor, subject, and availability
    if (!findMatchingTutor($pdo, $tutorId, $subject, $date, $start, $end)) {
        json_out([
            'error' => 'The selected tutor does not match this subject or schedule'
        ], 422);
    }

    // Check for an existing scheduled session at this time
    $stmt = $pdo->prepare(
        "SELECT id FROM sessions
         WHERE tutor_id = ?
         AND session_date = ?
         AND status = 'scheduled'
         AND start_time < ?
         AND end_time > ?"
    );
    $stmt->execute([$tutorId, $date, $end, $start]);

    if ($stmt->fetch()) {
        json_out(['error' => 'Tutor already has a session at this time'], 409);
    }

    // Check whether the tutee already has a session at this time
    $stmt = $pdo->prepare(
        "SELECT id FROM sessions
         WHERE tutee_id = ?
         AND session_date = ?
         AND status = 'scheduled'
         AND start_time < ?
         AND end_time > ?"
    );
    $stmt->execute([$user['id'], $date, $end, $start]);

    if ($stmt->fetch()) {
        json_out(['error' => 'You already have a session at this time'], 409);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO tutoring_requests
         (tutee_id, tutor_id, subject, preferred_date,
          preferred_start_time, preferred_end_time)
         VALUES (?, ?, ?, ?, ?, ?)'
    );

    $stmt->execute([
        $user['id'],
        $tutorId,
        $subject,
        $date,
        $start,
        $end
    ]);

    json_out([
        'message' => 'Tutoring request sent successfully',
        'request_id' => (int) $pdo->lastInsertId(),
        'status' => 'pending'
    ], 201);
}

// DELETE: Remove a request without a booked session
if ($method === 'DELETE') {
    if ($user['role'] !== 'tutee') {
        json_out(['error' => 'Only tutees can delete their requests'], 403);
    }

    $requestId = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
    if (!$requestId || $requestId < 1) {
        json_out(['error' => 'A valid request ID is required'], 422);
    }

    try {
        $pdo->beginTransaction();
        $stmt = $pdo->prepare(
            'SELECT id, tutee_id, status
             FROM tutoring_requests
             WHERE id = ?
             FOR UPDATE'
        );
        $stmt->execute([$requestId]);
        $request = $stmt->fetch();

        if (!$request) {
            $pdo->rollBack();
            json_out(['error' => 'Tutoring request not found'], 404);
        }

        if ((int) $request['tutee_id'] !== (int) $user['id']) {
            $pdo->rollBack();
            json_out(['error' => 'You cannot delete this request'], 403);
        }

        if ($request['status'] === 'accepted') {
            $pdo->rollBack();
            json_out(['error' => 'Accepted requests cannot be deleted'], 409);
        }

        $stmt = $pdo->prepare(
            'SELECT id FROM sessions WHERE request_id = ? LIMIT 1'
        );
        $stmt->execute([$requestId]);
        if ($stmt->fetch()) {
            $pdo->rollBack();
            json_out(['error' => 'Requests with session history cannot be deleted'], 409);
        }

        $stmt = $pdo->prepare(
            'DELETE FROM tutoring_requests WHERE id = ?'
        );
        $stmt->execute([$requestId]);
        $pdo->commit();

        json_out(['message' => 'Tutoring request deleted successfully']);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        error_log($e->getMessage());
        json_out(['error' => 'Unable to delete tutoring request'], 500);
    }
}

// PATCH: Accept, decline, or cancel a request
if ($method === 'PATCH') {
    $data = json_in();

    $requestId = filter_var(
        $data['request_id'] ?? null,
        FILTER_VALIDATE_INT
    );

    $action = $data['action'] ?? '';

    if (!$requestId || !in_array($action, ['accept', 'decline', 'cancel'], true)) {
        json_out(['error' => 'Please provide a valid request ID and action'], 422);
    }

    try {
        $pdo->beginTransaction();

        $stmt = $pdo->prepare(
            'SELECT * FROM tutoring_requests
             WHERE id = ?
             FOR UPDATE'
        );
        $stmt->execute([$requestId]);
        $request = $stmt->fetch();

        if (!$request) {
            $pdo->rollBack();
            json_out(['error' => 'Tutoring request not found'], 404);
        }

        if ($request['status'] !== 'pending') {
            $pdo->rollBack();
            json_out(['error' => 'This request is no longer pending'], 409);
        }

        // Tutor accepts or declines
        if (in_array($action, ['accept', 'decline'], true)) {
            if ($user['role'] !== 'tutor' ||
                (int) $request['tutor_id'] !== (int) $user['id']) {
                $pdo->rollBack();
                json_out(['error' => 'You cannot manage this request'], 403);
            }

            if ($action === 'decline') {
                $stmt = $pdo->prepare(
                    "UPDATE tutoring_requests
                     SET status = 'declined'
                     WHERE id = ?"
                );
                $stmt->execute([$requestId]);

                $pdo->commit();

                json_out(['message' => 'Request declined successfully']);
            }

            $sessionId = createSessionForRequest($pdo, $request);

            $pdo->commit();

            json_out([
                'message' => 'Request accepted and tutoring session created',
                'session_id' => $sessionId
            ]);
        }

        // Tutee cancels their own pending request
        if ($action === 'cancel') {
            if ($user['role'] !== 'tutee' ||
                (int) $request['tutee_id'] !== (int) $user['id']) {
                $pdo->rollBack();
                json_out(['error' => 'You cannot cancel this request'], 403);
            }

            $stmt = $pdo->prepare(
                "UPDATE tutoring_requests
                 SET status = 'cancelled'
                 WHERE id = ?"
            );
            $stmt->execute([$requestId]);

            $pdo->commit();

            json_out(['message' => 'Request cancelled successfully']);
        }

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
        json_out(['error' => 'Unable to process tutoring request'], 500);
    }
}

json_out(['error' => 'Method not allowed'], 405);
