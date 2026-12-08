<?php

function findMatchingTutor(
    PDO $pdo,
    int $tutorId,
    string $subject,
    string $date,
    string $start,
    string $end
): bool {
    $day = date('l', strtotime($date));

    $stmt = $pdo->prepare(
        "SELECT u.id
         FROM users u
         JOIN tutor_profiles tp ON tp.user_id = u.id
         JOIN tutor_subjects ts ON ts.tutor_profile_id = tp.id
         JOIN tutor_availability ta ON ta.tutor_profile_id = tp.id
         WHERE u.id = ?
         AND u.role = 'tutor'
         AND u.status = 'active'
         AND tp.status = 'active'
         AND LOWER(ts.subject) = LOWER(?)
         AND ta.available_day = ?
         AND ta.start_time <= ?
         AND ta.end_time >= ?
         LIMIT 1"
    );

    $stmt->execute([$tutorId, $subject, $day, $start, $end]);

    return (bool) $stmt->fetch();
}

function createSessionForRequest(PDO $pdo, array $request): int {
    $tutorId = (int) $request['tutor_id'];
    $tuteeId = (int) $request['tutee_id'];
    $date = $request['preferred_date'];
    $start = $request['preferred_start_time'];
    $end = $request['preferred_end_time'];

    $participantIds = array_unique([$tutorId, $tuteeId]);
    sort($participantIds, SORT_NUMERIC);
    $lock = $pdo->prepare('SELECT id FROM users WHERE id = ? FOR UPDATE');
    foreach ($participantIds as $participantId) {
        $lock->execute([$participantId]);
        $lock->fetch();
    }

    if (!findMatchingTutor($pdo, $tutorId, $request['subject'], $date, $start, $end)) {
        throw new DomainException('Tutor availability no longer matches this request');
    }

    $stmt = $pdo->prepare(
        "SELECT id FROM sessions
         WHERE (tutor_id = ? OR tutee_id = ?)
         AND session_date = ?
         AND status = 'scheduled'
         AND start_time < ?
         AND end_time > ?
         LIMIT 1"
    );
    $stmt->execute([$tutorId, $tuteeId, $date, $end, $start]);

    if ($stmt->fetch()) {
        throw new DomainException('A booking conflict was found');
    }

    $stmt = $pdo->prepare(
        "UPDATE tutoring_requests
         SET status = 'accepted'
         WHERE id = ? AND status = 'pending'"
    );
    $stmt->execute([$request['id']]);

    if ($stmt->rowCount() !== 1) {
        throw new DomainException('This request is no longer pending');
    }

    $stmt = $pdo->prepare(
        "INSERT INTO sessions
         (request_id, tutor_id, tutee_id, session_date,
          start_time, end_time, status)
         VALUES (?, ?, ?, ?, ?, ?, 'scheduled')"
    );
    $stmt->execute([
        $request['id'],
        $tutorId,
        $tuteeId,
        $date,
        $start,
        $end
    ]);

    return (int) $pdo->lastInsertId();
}
