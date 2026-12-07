
<?php
// LOCAL ONLY. Copy this file to config.local.php and edit it.
// Never commit config.local.php or real credentials to GitHub.

return [
    // Database settings
    'db_host' => '127.0.0.1',
    'db_name' => 'it304_local',
    'db_user' => 'root',
    'db_pass' => '',

    // SMTP settings used to deliver password reset emails.
    // For Gmail, use an app password and an authorized sender address.
    'smtp_host' => 'smtp.gmail.com',
    'smtp_port' => 587,
    'smtp_encryption' => 'tls',
    'smtp_username' => 'your-account@gmail.com',
    'smtp_password' => 'your-app-password',
    'smtp_from_email' => 'your-account@gmail.com',
    'smtp_from_name' => 'AcadLink',
];
