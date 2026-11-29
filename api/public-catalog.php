<?php
require_once __DIR__ . '/lib/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_out(['error' => 'Method not allowed'], 405);
}

$pdo = db();

// Public, non-sensitive list of active tutors
$tutorsStmt = $pdo->query(
    'SELECT
        u.id AS tutor_id,
        u.full_name,
        tp.id AS profile_id,
        tp.bio
     FROM users u
     INNER JOIN tutor_profiles tp ON tp.user_id = u.id
     WHERE u.role = "tutor"
       AND u.status = "active"
       AND tp.status = "active"
     ORDER BY u.full_name ASC'
);
$tutors = $tutorsStmt->fetchAll();

// Subjects per tutor profile
$subjectsStmt = $pdo->query(
    'SELECT tutor_profile_id, subject
     FROM tutor_subjects
     ORDER BY subject ASC'
);
$subjectsByProfile = [];
$allSubjectsMap = [];
foreach ($subjectsStmt->fetchAll() as $row) {
    $pid = (int) $row['tutor_profile_id'];
    $subj = trim((string) $row['subject']);
    if ($subj === '') continue;
    $subjectsByProfile[$pid][] = $subj;
    $allSubjectsMap[$subj] = true;
}

// Available days per tutor profile
$availStmt = $pdo->query(
    'SELECT DISTINCT tutor_profile_id, available_day
     FROM tutor_availability
     ORDER BY FIELD(
         available_day,
         "Monday", "Tuesday", "Wednesday",
         "Thursday", "Friday", "Saturday", "Sunday"
     )'
);
$daysByProfile = [];
foreach ($availStmt->fetchAll() as $row) {
    $pid = (int) $row['tutor_profile_id'];
    $daysByProfile[$pid][] = $row['available_day'];
}

// Average rating & review count per tutor
$ratingStmt = $pdo->query(
    'SELECT
        s.tutor_id,
        ROUND(AVG(sf.rating), 1) AS avg_rating,
        COUNT(sf.id) AS review_count
     FROM session_feedback sf
     INNER JOIN sessions s ON s.id = sf.session_id
     GROUP BY s.tutor_id'
);
$ratingsByTutor = [];
foreach ($ratingStmt->fetchAll() as $row) {
    $tid = (int) $row['tutor_id'];
    $ratingsByTutor[$tid] = [
        'avg_rating' => (float) $row['avg_rating'],
        'review_count' => (int) $row['review_count'],
    ];
}

$catalog = [];
foreach ($tutors as $t) {
    $pid = (int) $t['profile_id'];
    $tid = (int) $t['tutor_id'];
    $rating = $ratingsByTutor[$tid] ?? ['avg_rating' => null, 'review_count' => 0];

    $catalog[] = [
        'tutor_id' => $tid,
        'full_name' => $t['full_name'],
        'bio' => $t['bio'],
        'subjects' => array_values(array_unique($subjectsByProfile[$pid] ?? [])),
        'available_days' => $daysByProfile[$pid] ?? [],
        'avg_rating' => $rating['avg_rating'],
        'review_count' => $rating['review_count'],
    ];
}

$allSubjects = array_keys($allSubjectsMap);
sort($allSubjects);

json_out([
    'subjects' => $allSubjects,
    'tutors' => $catalog,
]);
