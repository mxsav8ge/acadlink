import { useState } from "react";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { api } from "../api.js";
import logoImg from "../assets/logo.png";

export default function RegisterPage({ onRegisterSuccess, onNavigate, onToast }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("tutee");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    if (password.length < 8) {
      onToast?.("error", "Password must be at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const result = await api.post("register.php", {
        full_name: fullName,
        email,
        password,
        role,
      });

      const successMsg =
        (result.message || "Registration successful") +
        ". You can now sign in.";

      setFullName("");
      setEmail("");
      setPassword("");
      setRole("tutee");
      onRegisterSuccess(successMsg);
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
          <h1>Create account</h1>
          <p className="description">
            Join AcadLink as a tutee or peer tutor.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="register-name">Full name</label>
            <input
              id="register-name"
              type="text"
              placeholder="Jane Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              maxLength={100}
              autoComplete="name"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="register-email">Email</label>
            <input
              id="register-email"
              type="email"
              placeholder="you@lcc.edu.ph"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="register-role">Role</label>
            <select
              id="register-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="tutee">Tutee</option>
              <option value="tutor">Tutor</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="register-password">Password</label>
            <div className="password-wrapper">
              <input
                id="register-password"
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

          <button type="submit" className="primary-button" disabled={loading}>
            {loading ? "Please wait..." : "Create account"}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account?{" "}
          <button type="button" onClick={() => onNavigate("login")}>
            Sign in
          </button>
        </div>
      </section>
    </main>
  );
}
