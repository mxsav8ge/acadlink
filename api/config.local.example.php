
<?php
// LOCAL ONLY. Copy this file to config.local.php and edit it.
// Never commit config.local.php or real credentials to GitHub.

return [
    // Database settings
    'db_host' => '127.0.0.1',
    'db_name' => 'it304_local',
    'db_user' => 'root',
    'db_pass' => '',

    // Gmail SMTP settings
    'smtp_host' => 'smtp.gmail.com',
    'smtp_port' => 587,
    'smtp_username' => 'YOUR_GMAIL_ADDRESS@gmail.com',
    'smtp_password' => 'YOUR_GMAIL_APP_PASSWORD',

    // AcadLink sender information
    'smtp_from_email' => 'acadlink@ismeye.site',
    'smtp_from_name' => 'AcadLink',
];
