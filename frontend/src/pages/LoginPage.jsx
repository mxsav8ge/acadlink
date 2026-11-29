import { useState } from "react";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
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

        <div className="auth-footer">
          New to AcadLink?{" "}
          <button type="button" onClick={() => onNavigate("register")}>
            Create account
          </button>
        </div>
      </section>
    </main>
  );
}
