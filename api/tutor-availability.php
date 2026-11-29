<?php
require __DIR__ . '/lib/auth.php';

$user = require_auth(['tutor']);
$pdo = db();

// Find the logged-in tutor's profile
$stmt = $pdo->prepare(
    'SELECT id FROM tutor_profiles WHERE user_id = ?'
);
$stmt->execute([$user['id']]);
$profile = $stmt->fetch();

if (!$profile) {
    json_out(['error' => 'Please create your tutor profile first'], 404);
}

$profileId = (int) $profile['id'];
$method = $_SERVER['REQUEST_METHOD'];

$validDays = [
    'Monday', 'Tuesday', 'Wednesday', 'Thursday',
    'Friday', 'Saturday', 'Sunday'
];

// GET: View this tutor's availability
if ($method === 'GET') {
    $stmt = $pdo->prepare(
        'SELECT id, available_day, start_time, end_time
         FROM tutor_availability
         WHERE tutor_profile_id = ?
         ORDER BY FIELD(
             available_day,
             "Monday", "Tuesday", "Wednesday",
             "Thursday", "Friday", "Saturday", "Sunday"
         ), start_time'
    );

    $stmt->execute([$profileId]);

    json_out([
        'availability' => $stmt->fetchAll()
    ]);
}

// POST: Add availability
if ($method === 'POST') {
    $data = json_in();

    $day = trim($data['available_day'] ?? '');
    $start = trim($data['start_time'] ?? '');
    $end = trim($data['end_time'] ?? '');

    if (!in_array($day, $validDays, true)) {
        json_out(['error' => 'Please provide a valid day'], 422);
    }

    if (
        !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/', $start) ||
        !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/', $end)
    ) {
        json_out(['error' => 'Please provide valid start and end times'], 422);
    }

    if ($start >= $end) {
        json_out(['error' => 'End time must be later than start time'], 422);
    }

    // Check if the new schedule overlaps an existing schedule
    $stmt = $pdo->prepare(
        'SELECT id FROM tutor_availability
         WHERE tutor_profile_id = ?
         AND available_day = ?
         AND start_time < ?
         AND end_time > ?'
    );

    $stmt->execute([$profileId, $day, $end, $start]);

    if ($stmt->fetch()) {
        json_out([
            'error' => 'This schedule overlaps an existing availability'
        ], 409);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO tutor_availability
         (tutor_profile_id, available_day, start_time, end_time)
         VALUES (?, ?, ?, ?)'
    );

    $stmt->execute([$profileId, $day, $start, $end]);

    json_out([
        'message' => 'Tutor availability added successfully',
        'availability_id' => (int) $pdo->lastInsertId()
    ], 201);
}

// PUT: Update an existing availability slot
if ($method === 'PUT') {
    $data = json_in();

    $id = filter_var($data['id'] ?? null, FILTER_VALIDATE_INT);
    $day = trim($data['available_day'] ?? '');
    $start = trim($data['start_time'] ?? '');
    $end = trim($data['end_time'] ?? '');

    if (!$id || $id < 1) {
        json_out(['error' => 'A valid availability ID is required'], 422);
    }

    if (!in_array($day, $validDays, true)) {
        json_out(['error' => 'Please provide a valid day'], 422);
    }

    if (
        !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/', $start) ||
        !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/', $end)
    ) {
        json_out(['error' => 'Please provide valid start and end times'], 422);
    }

    if ($start >= $end) {
        json_out(['error' => 'End time must be later than start time'], 422);
    }

    // Check overlap excluding this slot itself
    $stmt = $pdo->prepare(
        'SELECT id FROM tutor_availability
         WHERE tutor_profile_id = ?
         AND available_day = ?
         AND id != ?
         AND start_time < ?
         AND end_time > ?'
    );
    $stmt->execute([$profileId, $day, $id, $end, $start]);

    if ($stmt->fetch()) {
        json_out([
            'error' => 'This schedule overlaps an existing availability'
        ], 409);
    }

    $stmt = $pdo->prepare(
        'UPDATE tutor_availability
         SET available_day = ?, start_time = ?, end_time = ?
         WHERE id = ? AND tutor_profile_id = ?'
    );
    $stmt->execute([$day, $start, $end, $id, $profileId]);

    json_out([
        'message' => 'Availability updated successfully'
    ]);
}

// DELETE: Remove one of this tutor's availability schedules
if ($method === 'DELETE') {
    $id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);

    if (!$id || $id < 1) {
        json_out(['error' => 'A valid availability ID is required'], 422);
    }

    $stmt = $pdo->prepare(
        'DELETE FROM tutor_availability
         WHERE id = ? AND tutor_profile_id = ?'
    );

    $stmt->execute([$id, $profileId]);

    if ($stmt->rowCount() === 0) {
        json_out(['error' => 'Availability not found'], 404);
    }

    json_out([
        'message' => 'Availability deleted successfully'
    ]);
}

json_out(['error' => 'Method not allowed'], 405);