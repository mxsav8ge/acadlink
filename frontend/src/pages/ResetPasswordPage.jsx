import { useState } from "react";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { api } from "../api.js";
import logoImg from "../assets/logo.png";

export default function ResetPasswordPage({ onNavigate }) {
  const params = new URLSearchParams(window.location.search);
  const token = (params.get("token") || "").trim();
  const validToken = /^[a-f0-9]{64}$/.test(token);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const result = await api.post("reset-password.php", {
        token,
        password,
        confirm_password: confirmPassword,
      });

      setMessage(
        result.message ||
          "Password reset successful. You can now sign in using your new password."
      );
      setPassword("");
      setConfirmPassword("");
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page auth-minimal">
      <div className="auth-topbar">
        <button
          type="button"
          className="auth-back-link"
          onClick={() => onNavigate("home")}
        >
          <ArrowLeft size={15} />
          Back to home
        </button>
      </div>

      <section className="auth-container auth-minimal-card">
        <button
          type="button"
          className="auth-brand auth-brand-btn"
          onClick={() => onNavigate("home")}
        >
          <img src={logoImg} alt="AcadLink logo" className="auth-logo-icon" />
          <span className="brand-wordmark">AcadLink</span>
        </button>

        <div className="auth-heading">
          <h1>Reset password</h1>
          <p className="description">
            Create a new password for your AcadLink account.
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}

        {!validToken ? (
          <div className="auth-form">
            <div className="alert alert-error">
              This reset link is invalid or incomplete. Please request a new
              one.
            </div>
            <button
              type="button"
              className="primary-button"
              onClick={() => onNavigate("forgot-password")}
            >
              Request new reset link
            </button>
          </div>
        ) : done ? (
          <div className="auth-form">
            <button
              type="button"
              className="primary-button"
              onClick={() => onNavigate("login")}
            >
              Go to sign in
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="reset-password">New password</label>
              <div className="password-wrapper">
                <input
                  id="reset-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <small>At least 8 characters.</small>
            </div>

            <div className="form-group">
              <label htmlFor="reset-confirm">Confirm password</label>
              <input
                id="reset-confirm"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={8}
                autoComplete="new-password"
                required
              />
            </div>

            <button type="submit" className="primary-button" disabled={loading}>
              {loading ? "Resetting..." : "Reset password"}
            </button>
          </form>
        )}

        <div className="auth-footer">
          <button type="button" onClick={() => onNavigate("login")}>
            Back to sign in
          </button>
        </div>
      </section>
    </main>
  );
}
