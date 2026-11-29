import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { api } from "../api.js";
import logoImg from "../assets/logo.png";

export default function ForgotPasswordPage({ onNavigate }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const result = await api.post("forgot-password.php", { email });
      setMessage(
        result.message ||
          "If an active account exists with that email, a password reset link will be sent."
      );
      setEmail("");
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
          onClick={() => onNavigate("login")}
        >
          <ArrowLeft size={15} />
          Back to sign in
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
          <h1>Forgot password</h1>
          <p className="description">
            Enter your registered email and we&apos;ll send you a reset link.
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="forgot-email">Email</label>
            <input
              id="forgot-email"
              type="email"
              placeholder="you@lcc.edu.ph"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <button type="submit" className="primary-button" disabled={loading}>
            {loading ? "Sending..." : "Send reset link"}
          </button>
        </form>

        <div className="auth-footer">
          Remembered your password?{" "}
          <button type="button" onClick={() => onNavigate("login")}>
            Sign in
          </button>
        </div>
      </section>
    </main>
  );
}
