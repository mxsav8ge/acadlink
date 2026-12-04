
<?php
// LOCAL ONLY. Copy this file to config.local.php and edit it.
// Never commit config.local.php or real credentials to GitHub.

return [
    // Database settings
    'db_host' => '127.0.0.1',
    'db_name' => 'it304_local',
    'db_user' => 'root',
    'db_pass' => '',

    // Sender identity for PHP mail() (the host must provide mail transport)
    'smtp_from_email' => 'acadlink@ismeye.site',
    'smtp_from_name' => 'AcadLink',
];
