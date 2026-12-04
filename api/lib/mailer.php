<?php

require_once __DIR__ . '/db.php';

function send_password_reset_email(
    string $toEmail,
    string $toName,
    string $resetUrl
): bool {
    $config = load_config();
    $fromEmail = $config['smtp_from_email'] ?? '';
    $fromName = $config['smtp_from_name'] ?? '';

    if (
        !filter_var($toEmail, FILTER_VALIDATE_EMAIL) ||
        !filter_var($fromEmail, FILTER_VALIDATE_EMAIL) ||
        preg_match('/[\r\n]/', $fromName)
    ) {
        error_log('Password reset email has invalid recipient or sender settings.');
        return false;
    }

    if (!function_exists('mail')) {
        error_log('Password reset email could not be sent: PHP mail() is unavailable.');
        return false;
    }

    $boundary = 'acadlink_' . bin2hex(random_bytes(16));
    $safeName = htmlspecialchars($toName, ENT_QUOTES, 'UTF-8');
    $safeUrl = htmlspecialchars($resetUrl, ENT_QUOTES, 'UTF-8');
    $plainName = preg_replace('/[\r\n]+/', ' ', $toName) ?? '';

    $textBody =
        "Hello {$plainName},\r\n\r\n" .
        "Reset your AcadLink password using this link:\r\n" .
        "{$resetUrl}\r\n\r\n" .
        "This link expires in 30 minutes.";

    $htmlBody = "
        <h2>Password Reset Request</h2>
        <p>Hello {$safeName},</p>
        <p>We received a request to reset your AcadLink password.</p>
        <p>Click the button below to create a new password:</p>
        <p>
            <a href=\"{$safeUrl}\"
               style=\"background:#2563eb;color:white;padding:12px 20px;
               text-decoration:none;border-radius:6px;display:inline-block;\">
               Reset Password
            </a>
        </p>
        <p>This link will expire in 30 minutes.</p>
        <p>If you did not request this, you can ignore this email.</p>
        <p>AcadLink Team</p>
    ";

    $body =
        "--{$boundary}\r\n" .
        "Content-Type: text/plain; charset=UTF-8\r\n" .
        "Content-Transfer-Encoding: 8bit\r\n\r\n" .
        "{$textBody}\r\n\r\n" .
        "--{$boundary}\r\n" .
        "Content-Type: text/html; charset=UTF-8\r\n" .
        "Content-Transfer-Encoding: 8bit\r\n\r\n" .
        "{$htmlBody}\r\n\r\n" .
        "--{$boundary}--\r\n";

    $encodedFromName = '=?UTF-8?B?' . base64_encode($fromName) . '?=';
    $headers = [
        'MIME-Version: 1.0',
        'From: ' . $encodedFromName . ' <' . $fromEmail . '>',
        'Content-Type: multipart/alternative; boundary="' . $boundary . '"',
    ];

    try {
        $sent = mail(
            $toEmail,
            'AcadLink - Password Reset',
            $body,
            implode("\r\n", $headers)
        );

        if (!$sent) {
            error_log('PHP mail() returned false for a password reset email.');
        }

        return $sent;
    } catch (Throwable $e) {
        error_log('Password reset mail() error: ' . $e->getMessage());
        return false;
    }
}
