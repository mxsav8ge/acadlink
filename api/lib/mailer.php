<?php

require_once __DIR__ . '/db.php';


function send_password_reset_email(
    string $toEmail,
    string $toName,
    string $resetUrl
): bool {
    $config = load_config();

    $smtpHost = trim((string) ($config['smtp_host'] ?? ''));
    $smtpPort = filter_var(
        $config['smtp_port'] ?? 587,
        FILTER_VALIDATE_INT
    );
    $smtpUsername = (string) ($config['smtp_username'] ?? '');
    $smtpPassword = (string) ($config['smtp_password'] ?? '');
    $smtpEncryption = strtolower(
        trim((string) ($config['smtp_encryption'] ?? 'tls'))
    );

    // Use the configured sender, or AcadLink's existing sender address.
    $fromEmail = trim((string) (
        $config['smtp_from_email'] ?? 'acadlink@ismeye.site'
    ));
    $fromName = trim((string) (
        $config['smtp_from_name'] ?? 'AcadLink'
    ));

    if (
        !filter_var($toEmail, FILTER_VALIDATE_EMAIL) ||
        !filter_var($fromEmail, FILTER_VALIDATE_EMAIL) ||
        preg_match('/[\r\n]/', $fromName)
    ) {
        error_log('Password reset email has invalid recipient or sender settings.');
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

    // First attempt: Gmail SMTP, when configuration is available.
    $smtpIsConfigured =
        preg_match('/\A[a-zA-Z0-9.-]+\z/', $smtpHost) &&
        $smtpPort !== false &&
        $smtpPort >= 1 &&
        $smtpPort <= 65535 &&
        $smtpUsername !== '' &&
        $smtpPassword !== '' &&
        !preg_match('/[\r\n]/', $smtpUsername) &&
        !preg_match('/[\r\n]/', $smtpPassword) &&
        in_array($smtpEncryption, ['tls', 'ssl'], true);

    if ($smtpIsConfigured) {
        try {
            $smtpHeaders = [
                'To: ' . $toEmail,
                'Subject: AcadLink - Password Reset',
                'MIME-Version: 1.0',
                'From: ' . $encodedFromName . ' <' . $fromEmail . '>',
                'Content-Type: multipart/alternative; boundary="' . $boundary . '"',
            ];

            password_reset_smtp_send(
                $smtpHost,
                $smtpPort,
                $smtpUsername,
                $smtpPassword,
                $smtpEncryption,
                $fromEmail,
                $toEmail,
                implode("\r\n", $smtpHeaders) . "\r\n\r\n" . $body
            );

            return true;
        } catch (Throwable $e) {
            error_log(
                'Password reset SMTP delivery failed; trying PHP mail().'
            );
        }
    }

    // Second attempt: PHP's built-in mail() function.
    $mailHeaders = [
        'MIME-Version: 1.0',
        'From: ' . $encodedFromName . ' <' . $fromEmail . '>',
        'Content-Type: multipart/alternative; boundary="' . $boundary . '"',
    ];

    try {
        $sent = mail(
            $toEmail,
            'AcadLink - Password Reset',
            $body,
            implode("\r\n", $mailHeaders)
        );

        if ($sent) {
            return true;
        }

        error_log('Password reset PHP mail() function could not send the email.');
        return false;
    } catch (Throwable $e) {
        error_log('Password reset PHP mail() failed: ' . $e->getMessage());
        return false;
    }
}


function password_reset_smtp_send(
    string $host,
    int $port,
    string $username,
    string $password,
    string $encryption,
    string $fromEmail,
    string $toEmail,
    string $message
): void {
    $transport = $encryption === 'ssl' ? 'ssl' : 'tcp';
    $context = stream_context_create([
        'ssl' => [
            'verify_peer' => true,
            'verify_peer_name' => true,
        ],
    ]);

    $socket = @stream_socket_client(
        "{$transport}://{$host}:{$port}",
        $errorCode,
        $errorMessage,
        15,
        STREAM_CLIENT_CONNECT,
        $context
    );

    if (!is_resource($socket)) {
        throw new RuntimeException(
            'Could not connect to SMTP server: ' . $errorMessage,
            (int) $errorCode
        );
    }

    stream_set_timeout($socket, 15);

    try {
        password_reset_smtp_expect($socket, [220]);
        $clientName = preg_replace(
            '/[^a-zA-Z0-9.-]/',
            '',
            gethostname() ?: 'localhost'
        ) ?: 'localhost';

        password_reset_smtp_command($socket, "EHLO {$clientName}", [250]);

        if ($encryption === 'tls') {
            password_reset_smtp_command($socket, 'STARTTLS', [220]);
            $cryptoEnabled = stream_socket_enable_crypto(
                $socket,
                true,
                STREAM_CRYPTO_METHOD_TLS_CLIENT
            );
            if ($cryptoEnabled !== true) {
                throw new RuntimeException('Could not establish SMTP TLS.');
            }

            password_reset_smtp_command($socket, "EHLO {$clientName}", [250]);
        }

        password_reset_smtp_command($socket, 'AUTH LOGIN', [334]);
        password_reset_smtp_command(
            $socket,
            base64_encode($username),
            [334]
        );
        password_reset_smtp_command(
            $socket,
            base64_encode($password),
            [235]
        );
        password_reset_smtp_command(
            $socket,
            "MAIL FROM:<{$fromEmail}>",
            [250]
        );
        password_reset_smtp_command(
            $socket,
            "RCPT TO:<{$toEmail}>",
            [250, 251]
        );
        password_reset_smtp_command($socket, 'DATA', [354]);

        $message = str_replace(["\r\n", "\r"], "\n", $message);
        $message = str_replace("\n", "\r\n", $message);
        $message = preg_replace('/(?m)^\./', '..', $message) ?? $message;
        password_reset_smtp_write(
            $socket,
            $message . "\r\n.\r\n"
        );
        password_reset_smtp_expect($socket, [250]);
        password_reset_smtp_write($socket, "QUIT\r\n");
    } finally {
        fclose($socket);
    }
}

function password_reset_smtp_command(
    $socket,
    string $command,
    array $expectedCodes
): void {
    password_reset_smtp_write($socket, $command . "\r\n");
    password_reset_smtp_expect($socket, $expectedCodes);
}

function password_reset_smtp_write($socket, string $data): void {
    $length = strlen($data);
    $written = 0;

    while ($written < $length) {
        $result = fwrite($socket, substr($data, $written));
        if ($result === false || $result === 0) {
            throw new RuntimeException('Could not write to SMTP server.');
        }
        $written += $result;
    }
}

function password_reset_smtp_expect($socket, array $expectedCodes): void {
    $response = '';
    $code = null;
    $lineCount = 0;

    do {
        $line = fgets($socket, 515);
        if ($line === false) {
            $metadata = stream_get_meta_data($socket);
            $reason = !empty($metadata['timed_out'])
                ? 'SMTP server timed out.'
                : 'SMTP server closed the connection.';
            throw new RuntimeException($reason);
        }

        $response .= $line;
        $lineCount++;
        if ($lineCount > 100) {
            throw new RuntimeException('SMTP server returned an invalid response.');
        }

        if (!preg_match('/^(\d{3})([ -])/', $line, $matches)) {
            throw new RuntimeException('SMTP server returned an invalid response.');
        }

        $code = (int) $matches[1];
    } while ($matches[2] === '-');

    if (!in_array($code, $expectedCodes, true)) {
        throw new RuntimeException(
            'SMTP server rejected a request with response: ' . trim($response)
        );
    }
}
