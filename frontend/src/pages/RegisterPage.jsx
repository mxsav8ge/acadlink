import { useState } from "react";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { api } from "../api.js";
import logoImg from "../assets/logo.png";

export default function RegisterPage({ onRegisterSuccess, onNavigate, onToast }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("tutee");
  const [password, setPassword] = useState("");
  const [securityQuestion, setSecurityQuestion] = useState(
    "What was the name of your first school?",
  );
  const [securityAnswer, setSecurityAnswer] = useState("");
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
        security_question: securityQuestion,
        security_answer: securityAnswer,
      });

      const successMsg =
        (result.message || "Registration successful") +
        ". You can now sign in.";

      setFullName("");
      setEmail("");
      setPassword("");
      setSecurityAnswer("");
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
            <h2>Find your people.</h2>
            <p>
              Join a welcoming campus community where students learn and grow
              together.
            </p>
          </div>
          <div className="auth-welcome-decoration" aria-hidden="true" />
        </aside>

        <div className="auth-form-panel">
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

            <div className="register-form-row">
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
            </div>

            <div className="form-group">
              <label htmlFor="register-security-question">
                Password recovery question
              </label>
              <select
                id="register-security-question"
                value={securityQuestion}
                onChange={(e) => setSecurityQuestion(e.target.value)}
                required
              >
                <option>What was the name of your first school?</option>
                <option>What city were you born in?</option>
                <option>What was the name of your first pet?</option>
                <option>What is your mother's maiden name?</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="register-security-answer">Your answer</label>
              <input
                id="register-security-answer"
                type="text"
                placeholder="Enter an answer you will remember"
                value={securityAnswer}
                onChange={(e) => setSecurityAnswer(e.target.value)}
                minLength={2}
                maxLength={200}
                autoComplete="off"
                required
              />
              <small>Your answer will be stored as a secure hash.</small>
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
        </div>
      </section>
    </main>
  );
}
