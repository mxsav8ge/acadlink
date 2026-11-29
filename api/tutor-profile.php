
<?php
require __DIR__ . '/lib/auth.php';

$user = require_auth(['tutor']);

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $stmt = db()->prepare(
        'SELECT id, user_id, bio, status, created_at
         FROM tutor_profiles
         WHERE user_id = ?'
    );

    $stmt->execute([$user['id']]);
    $profile = $stmt->fetch();

    json_out([
        'profile' => $profile ?: null
    ]);
}

if ($method === 'POST' || $method === 'PUT') {
    $data = json_in();
    $bio = trim($data['bio'] ?? '');

    if ($bio === '') {
        json_out(['error' => 'Bio is required'], 422);
    }

    if (mb_strlen($bio) > 1000) {
        json_out(['error' => 'Bio must not exceed 1000 characters'], 422);
    }

    $stmt = db()->prepare(
        'SELECT id FROM tutor_profiles WHERE user_id = ?'
    );

    $stmt->execute([$user['id']]);
    $existing = $stmt->fetch();

    if ($method === 'POST') {
        if ($existing) {
            json_out(['error' => 'Tutor profile already exists. Use PUT to update it.'], 409);
        }

        $stmt = db()->prepare(
            'INSERT INTO tutor_profiles (user_id, bio)
             VALUES (?, ?)'
        );

        $stmt->execute([$user['id'], $bio]);

        json_out([
            'message' => 'Tutor profile created successfully',
            'profile_id' => (int) db()->lastInsertId()
        ], 201);
    }

    if (!$existing) {
        json_out(['error' => 'Tutor profile not found'], 404);
    }

    $stmt = db()->prepare(
        'UPDATE tutor_profiles
         SET bio = ?
         WHERE user_id = ?'
    );

    $stmt->execute([$bio, $user['id']]);

    json_out([
        'message' => 'Tutor profile updated successfully'
    ]);
}

json_out(['error' => 'Method not allowed'], 405);
