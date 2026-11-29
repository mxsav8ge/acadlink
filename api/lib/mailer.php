
<?php

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/../../vendor/autoload.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

function send_password_reset_email(
    string $toEmail,
    string $toName,
    string $resetUrl
): bool {
    $config = load_config();

    $mail = new PHPMailer(true);

    try {
        // SMTP configuration
        $mail->isSMTP();
        $mail->Host = $config['smtp_host'];
        $mail->SMTPAuth = true;
        $mail->Username = $config['smtp_username'];
        $mail->Password = $config['smtp_password'];
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port = (int) $config['smtp_port'];

        // Sender and recipient
        $mail->setFrom(
            $config['smtp_from_email'],
            $config['smtp_from_name']
        );

        $mail->addAddress($toEmail, $toName);

        // Email content
        $mail->isHTML(true);
        $mail->CharSet = 'UTF-8';
        $mail->Subject = 'AcadLink - Password Reset';

        $safeName = htmlspecialchars(
            $toName,
            ENT_QUOTES,
            'UTF-8'
        );

        $safeUrl = htmlspecialchars(
            $resetUrl,
            ENT_QUOTES,
            'UTF-8'
        );

        $mail->Body = "
            <h2>Password Reset Request</h2>
            <p>Hello {$safeName},</p>
            <p>We received a request to reset your AcadLink password.</p>
            <p>Click the button below to create a new password:</p>
            <p>
                <a href=\"{$safeUrl}\"
                   style=\"background:#2563eb;color:white;
                   padding:12px 20px;text-decoration:none;
                   border-radius:6px;display:inline-block;\">
                   Reset Password
                </a>
            </p>
            <p>This link will expire in 30 minutes.</p>
            <p>If you did not request this, you can ignore this email.</p>
            <p>AcadLink Team</p>
        ";

        $mail->AltBody =
            "Hello {$toName},\n\n" .
            "Reset your AcadLink password using this link:\n" .
            "{$resetUrl}\n\n" .
            "This link expires in 30 minutes.";

        $mail->send();

        return true;

    } catch (Exception $e) {
        error_log('AcadLink email error: ' . $mail->ErrorInfo);
        return false;
    }
}
