import { ArrowLeft } from "lucide-react";
import logoImg from "../assets/logo.png";

export default function ResetPasswordPage({ onNavigate }) {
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
          <h1>Reset password</h1>
          <p className="description">
            Password recovery now uses your security question and a one-time
            demo code instead of reset links.
          </p>
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={() => onNavigate("forgot-password")}
        >
          Start password recovery
        </button>
      </section>
    </main>
  );
}
