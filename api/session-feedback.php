<?php
require_once __DIR__ . '/lib/auth.php';

$user = require_auth(['tutee', 'tutor', 'adviser']);

$method = $_SERVER['REQUEST_METHOD'];

// GET: Role-based session feedback retrieval
if ($method === 'GET') {
    $pdo = db();

    if ($user['role'] === 'tutee') {
        $stmt = $pdo->prepare(
            'SELECT
                s.id AS session_id,
                tutor.full_name AS tutor_name,
                s.session_date,
                s.start_time,
                s.end_time
             FROM sessions s
             JOIN users tutor ON tutor.id = s.tutor_id
             LEFT JOIN session_feedback sf
                ON sf.session_id = s.id
             WHERE s.tutee_id = ?
             AND s.status = "completed"
             AND sf.id IS NULL
             ORDER BY s.session_date DESC, s.start_time DESC'
        );
        $stmt->execute([$user['id']]);
        $pending = $stmt->fetchAll();

        $stmt2 = $pdo->prepare(
            'SELECT
                sf.id,
                sf.session_id,
                sf.rating,
                sf.comment,
                sf.created_at,
                tutor.full_name AS tutor_name,
                s.session_date,
                s.start_time,
                s.end_time
             FROM session_feedback sf
             JOIN sessions s ON s.id = sf.session_id
             JOIN users tutor ON tutor.id = s.tutor_id
             WHERE sf.tutee_id = ?
             ORDER BY sf.created_at DESC'
        );
        $stmt2->execute([$user['id']]);

        json_out([
            'feedback_sessions' => $pending,
            'feedback_list' => $stmt2->fetchAll()
        ]);
    }

    if ($user['role'] === 'tutor') {
        $stmt = $pdo->prepare(
            'SELECT
                sf.id,
                sf.session_id,
                sf.rating,
                sf.comment,
                sf.created_at,
                tutee.full_name AS tutee_name,
                s.session_date,
                s.start_time,
                s.end_time
             FROM session_feedback sf
             JOIN sessions s ON s.id = sf.session_id
             JOIN users tutee ON tutee.id = sf.tutee_id
             WHERE s.tutor_id = ?
             ORDER BY sf.created_at DESC'
        );
        $stmt->execute([$user['id']]);
        $list = $stmt->fetchAll();

        json_out([
            'feedback_sessions' => [],
            'feedback_list' => $list
        ]);
    }

    // Adviser: view all submitted feedback
    $stmt = $pdo->query(
        'SELECT
            sf.id,
            sf.session_id,
            sf.rating,
            sf.comment,
            sf.created_at,
            tutor.full_name AS tutor_name,
            tutee.full_name AS tutee_name,
            s.session_date,
            s.start_time,
            s.end_time
         FROM session_feedback sf
         JOIN sessions s ON s.id = sf.session_id
         JOIN users tutor ON tutor.id = s.tutor_id
         JOIN users tutee ON tutee.id = sf.tutee_id
         ORDER BY sf.created_at DESC'
    );

    json_out([
        'feedback_sessions' => [],
        'feedback_list' => $stmt->fetchAll()
    ]);
}

// POST: Submit feedback (tutees only)
if ($method === 'POST') {
    if ($user['role'] !== 'tutee') {
        json_out(['error' => 'Only tutees can submit session feedback'], 403);
    }

    $data = json_in();

    $sessionId = filter_var(
        $data['session_id'] ?? null,
        FILTER_VALIDATE_INT
    );

    $rating = filter_var(
        $data['rating'] ?? null,
        FILTER_VALIDATE_INT
    );

    $comment = $data['comment'] ?? '';

    // Validate session ID and rating.
    if (
        !$sessionId ||
        $rating === false ||
        $rating === null ||
        $rating < 1 ||
        $rating > 5
    ) {
        json_out([
            'error' => 'Please provide a valid session ID and a rating from 1 to 5'
        ], 422);
    }

    // Validate comment.
    if (!is_string($comment)) {
        json_out([
            'error' => 'Comment must be text'
        ], 422);
    }

    $comment = trim($comment);

    $pdo = db();

    // Check whether the session belongs to this tutee.
    $stmt = $pdo->prepare(
        'SELECT id, status
         FROM sessions
         WHERE id = ? AND tutee_id = ?
         LIMIT 1'
    );

    $stmt->execute([
        $sessionId,
        $user['id']
    ]);

    $session = $stmt->fetch();

    if (!$session) {
        json_out([
            'error' => 'Session not found or you do not own this session'
        ], 403);
    }

    // Feedback is only allowed after a session is completed.
    if ($session['status'] !== 'completed') {
        json_out([
            'error' => 'You can only submit feedback for completed sessions'
        ], 409);
    }

    // Prevent duplicate feedback.
    $stmt = $pdo->prepare(
        'SELECT id
         FROM session_feedback
         WHERE session_id = ?
         LIMIT 1'
    );

    $stmt->execute([$sessionId]);

    if ($stmt->fetch()) {
        json_out([
            'error' => 'Feedback has already been submitted for this session'
        ], 409);
    }

    // Save feedback.
    try {

        $stmt = $pdo->prepare(
            'INSERT INTO session_feedback
                (session_id, tutee_id, rating, comment)
             VALUES (?, ?, ?, ?)'
        );

        $stmt->execute([
            $sessionId,
            $user['id'],
            $rating,
            $comment !== '' ? $comment : null
        ]);

    } catch (PDOException $e) {

        // Also handle duplicate submissions caused by simultaneous requests.
        if ($e->getCode() === '23000') {
            json_out([
                'error' => 'Feedback has already been submitted for this session'
            ], 409);
        }

        throw $e;
    }

    json_out([
        'message' => 'Feedback submitted successfully',
        'session_id' => $sessionId,
        'rating' => $rating
    ], 201);
}

// Unsupported methods
json_out([
    'error' => 'Method not allowed'
], 405);
