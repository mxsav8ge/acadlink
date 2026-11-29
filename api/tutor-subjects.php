
<?php
require __DIR__ . '/lib/auth.php';

$user = require_auth(['tutor']);
$pdo = db();

// Get the logged-in tutor's profile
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

// GET: View tutor subjects
if ($method === 'GET') {
    $stmt = $pdo->prepare(
        'SELECT id, subject
         FROM tutor_subjects
         WHERE tutor_profile_id = ?
         ORDER BY subject ASC'
    );

    $stmt->execute([$profileId]);

    json_out([
        'subjects' => $stmt->fetchAll()
    ]);
}

// POST: Add a subject
if ($method === 'POST') {
    $data = json_in();
    $subject = trim($data['subject'] ?? '');

    if ($subject === '') {
        json_out(['error' => 'Subject is required'], 422);
    }

    if (mb_strlen($subject) > 100) {
        json_out(['error' => 'Subject must not exceed 100 characters'], 422);
    }

    // Prevent duplicate subjects for the same tutor
    $stmt = $pdo->prepare(
        'SELECT id FROM tutor_subjects
         WHERE tutor_profile_id = ?
         AND LOWER(subject) = LOWER(?)'
    );

    $stmt->execute([$profileId, $subject]);

    if ($stmt->fetch()) {
        json_out(['error' => 'You have already added this subject'], 409);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO tutor_subjects (tutor_profile_id, subject)
         VALUES (?, ?)'
    );

    $stmt->execute([$profileId, $subject]);

    json_out([
        'message' => 'Subject added successfully',
        'subject_id' => (int) $pdo->lastInsertId()
    ], 201);
}

// DELETE: Remove a subject
if ($method === 'DELETE') {
    $id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);

    if (!$id || $id < 1) {
        json_out(['error' => 'A valid subject ID is required'], 422);
    }

    $stmt = $pdo->prepare(
        'DELETE FROM tutor_subjects
         WHERE id = ? AND tutor_profile_id = ?'
    );

    $stmt->execute([$id, $profileId]);

    if ($stmt->rowCount() === 0) {
        json_out(['error' => 'Subject not found'], 404);
    }

    json_out([
        'message' => 'Subject deleted successfully'
    ]);
}

json_out(['error' => 'Method not allowed'], 405);
