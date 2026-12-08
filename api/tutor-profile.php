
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

if ($method === 'DELETE') {
    $pdo = db();

    try {
        $pdo->beginTransaction();
        $stmt = $pdo->prepare(
            'SELECT id FROM users WHERE id = ? FOR UPDATE'
        );
        $stmt->execute([$user['id']]);
        $stmt->fetch();

        $stmt = $pdo->prepare(
            'SELECT id FROM tutor_profiles WHERE user_id = ? FOR UPDATE'
        );
        $stmt->execute([$user['id']]);
        $profile = $stmt->fetch();

        if (!$profile) {
            $pdo->rollBack();
            json_out(['error' => 'Tutor profile not found'], 404);
        }

        $stmt = $pdo->prepare(
            "SELECT id FROM tutoring_requests
             WHERE tutor_id = ? AND status = 'pending'
             LIMIT 1"
        );
        $stmt->execute([$user['id']]);
        if ($stmt->fetch()) {
            $pdo->rollBack();
            json_out(['error' => 'Resolve pending requests before deleting your profile'], 409);
        }

        $stmt = $pdo->prepare(
            "SELECT id FROM sessions
             WHERE tutor_id = ? AND status = 'scheduled'
             LIMIT 1"
        );
        $stmt->execute([$user['id']]);
        if ($stmt->fetch()) {
            $pdo->rollBack();
            json_out(['error' => 'Complete or cancel scheduled sessions before deleting your profile'], 409);
        }

        $stmt = $pdo->prepare('DELETE FROM tutor_profiles WHERE id = ?');
        $stmt->execute([$profile['id']]);
        $pdo->commit();

        json_out(['message' => 'Tutor profile deleted successfully']);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        error_log($e->getMessage());
        json_out(['error' => 'Unable to delete tutor profile'], 500);
    }
}

json_out(['error' => 'Method not allowed'], 405);
