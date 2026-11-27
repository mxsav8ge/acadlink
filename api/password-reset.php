
<?php

$token = $_GET['token'] ?? '';

$validToken = is_string($token)
    && preg_match('/^[a-f0-9]{64}$/', $token);

$tokenForPage = $validToken
    ? htmlspecialchars($token, ENT_QUOTES, 'UTF-8')
    : '';

header('Cache-Control: no-store, no-cache, must-revalidate');
header('Referrer-Policy: no-referrer');
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reset Password | AcadLink</title>

    <style>
        * {
            box-sizing: border-box;
        }

        body {
            font-family: Arial, sans-serif;
            background: #f4f6fb;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            padding: 20px;
        }

        .container {
            background: white;
            width: 100%;
            max-width: 420px;
            padding: 35px;
            border-radius: 12px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.08);
        }

        h2 {
            text-align: center;
            color: #1e293b;
        }

        p {
            text-align: center;
            color: #64748b;
            line-height: 1.5;
        }

        label {
            display: block;
            margin: 18px 0 7px;
            color: #334155;
            font-size: 14px;
        }

        input {
            width: 100%;
            padding: 12px;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            font-size: 15px;
        }

        button {
            width: 100%;
            margin-top: 22px;
            padding: 13px;
            border: none;
            border-radius: 6px;
            background: #2563eb;
            color: white;
            font-size: 15px;
            cursor: pointer;
        }

        button:hover {
            background: #1d4ed8;
        }

        button:disabled {
            opacity: 0.6;
            cursor: not-allowed;
        }

        #message {
            margin-top: 18px;
            font-size: 14px;
        }
    </style>
</head>
<body>

<div class="container">

    <h2>Reset Your Password</h2>

    <p>Create a new password for your AcadLink account.</p>

    <?php if (!$validToken): ?>

        <p>This reset link is invalid. Please request a new one.</p>

    <?php else: ?>

        <form id="resetForm">

            <input
                type="hidden"
                id="token"
                value="<?= $tokenForPage ?>"
            >

            <label for="password">New Password</label>
            <input
                type="password"
                id="password"
                minlength="8"
                required
                autocomplete="new-password"
                placeholder="Enter new password"
            >

            <label for="confirm_password">Confirm Password</label>
            <input
                type="password"
                id="confirm_password"
                minlength="8"
                required
                autocomplete="new-password"
                placeholder="Confirm new password"
            >

            <button type="submit" id="submitButton">
                Reset Password
            </button>

        </form>

        <div id="message" role="status" aria-live="polite"></div>

    <?php endif; ?>

</div>

<script>
const form = document.getElementById('resetForm');

if (form) {
    form.addEventListener('submit', async function(event) {
        event.preventDefault();

        const button = document.getElementById('submitButton');
        const message = document.getElementById('message');

        const token = document.getElementById('token').value;
        const password = document.getElementById('password').value;
        const confirmPassword =
            document.getElementById('confirm_password').value;

        if (password !== confirmPassword) {
            message.textContent = 'Passwords do not match.';
            return;
        }

        button.disabled = true;
        button.textContent = 'Resetting...';
        message.textContent = '';

        try {
            const response = await fetch('reset-password.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    token: token,
                    password: password,
                    confirm_password: confirmPassword
                })
            });

            const result = await response.json();

            message.textContent =
                result.message || result.error || 'Something went wrong.';

            if (response.ok) {
                form.reset();
                form.remove();
            } else {
                button.disabled = false;
                button.textContent = 'Reset Password';
            }

        } catch (error) {
            message.textContent =
                'Unable to connect to the server. Please try again.';

            button.disabled = false;
            button.textContent = 'Reset Password';
        }
    });
}
</script>

</body>
</html>
