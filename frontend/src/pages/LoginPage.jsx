import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, Italic } from "lucide-react";
import { api } from "../api.js";
import logoImg from "../assets/logo.png";

export default function LoginPage({ onLoginSuccess, onNavigate, onToast }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await api.post("login.php", { email, password });

      if (!result.user) {
        throw new Error("Invalid login response.");
      }

      onLoginSuccess(result.user);
    } catch (err) {
      onToast?.("error", err.message);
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

      <section className="auth-container auth-minimal-card auth-split-card">
        <aside className="auth-welcome-panel">
          <button
            type="button"
            className="auth-brand auth-brand-btn auth-split-brand"
            onClick={() => onNavigate("home")}
          >
            <img src={logoImg} alt="AcadLink logo" className="auth-logo-icon" />
            <span className="brand-wordmark">AcadLink</span>
          </button>
          <div className="auth-welcome-copy">
            <p className="auth-welcome-eyebrow">PEER LEARNING, TOGETHER</p>
            <h2>Welcome back.</h2>
            <p>
              Connect with your campus community and make every study session
              count.
            </p>
          </div>
          <div className="auth-welcome-decoration" aria-hidden="true" />
        </aside>

        <div className="auth-form-panel">
          <div className="auth-heading">
            <h1>Sign in</h1>
            <p className="description">Enter your credentials to continue.</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                placeholder="you@lcc.edu.ph"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="form-group">
              <div className="auth-password-row">
                <label htmlFor="login-password">Password</label>
                <button
                  type="button"
                  className="auth-forgot-link"
                  onClick={() => onNavigate("forgot-password")}
                >
                  Forgot password?
                </button>
              </div>

              <div className="password-wrapper">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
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
            </div>

            <button type="submit" className="primary-button" disabled={loading}>
              {loading ? "Please wait..." : "Sign in"}
            </button>
          </form>

          <aside className="demo-accounts" aria-label="Demo accounts">
            <div className="demo-accounts-heading">
              <strong>Demo accounts</strong>
              <span>For presentation</span>
            </div>
            <div className="demo-account-list">
              <div className="demo-account-item">
                <span className="demo-account-avatar">A</span>
                <span>
                  <strong>Alex · Tutee</strong>
                  <small>tutee@acadlink.com</small>
                </span>
              </div>
              <div className="demo-account-item">
                <span className="demo-account-avatar">J</span>
                <span>
                  <strong>Jamie · Tutor</strong>
                  <small>tutor1@acadlink.com</small>
                </span>
              </div>
              <div className="demo-account-item">
                <span className="demo-account-avatar">M</span>
                <span>
                  <strong>Morgan · Adviser</strong>
                  <small>adviser@acadlink.com</small>
                </span>
              </div>
            </div>
            <p className="demo-account-password-note">
              For passwords? <b>Name+12345</b>.
            </p>
          </aside>

          <div className="auth-footer">
            New to AcadLink?{" "}
            <button type="button" onClick={() => onNavigate("register")}>
              Create account
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
