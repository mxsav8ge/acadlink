import { useState } from "react";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { api } from "../api.js";
import logoImg from "../assets/logo.png";

const STEPS = ["Account", "Security question", "OTP", "New password"];

export default function ForgotPasswordPage({ onNavigate }) {
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState("");
  const [recoveryToken, setRecoveryToken] = useState("");
  const [securityQuestion, setSecurityQuestion] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [otp, setOtp] = useState("");
  const [demoOtp, setDemoOtp] = useState("");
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
    setLoading(true);

    try {
      if (step === 0) {
        const result = await api.post("forgot-password.php", { email });
        setRecoveryToken(result.recovery_token);
        setSecurityQuestion(result.security_question);
        setStep(1);
      } else if (step === 1) {
        const result = await api.post("verify-security-answer.php", {
          recovery_token: recoveryToken,
          security_answer: securityAnswer,
        });
        setDemoOtp(result.demo_otp);
        setMessage(result.message);
        setStep(2);
      } else if (step === 2) {
        await api.post("verify-recovery-otp.php", {
          recovery_token: recoveryToken,
          otp,
        });
        setMessage("OTP verified. Create a new password.");
        setStep(3);
      } else if (step === 3) {
        const result = await api.post("reset-password.php", {
          recovery_token: recoveryToken,
          password,
          confirm_password: confirmPassword,
        });
        setMessage(result.message);
        setPassword("");
        setConfirmPassword("");
        setRecoveryToken("");
        setDone(true);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function cancelRecovery() {
    setRecoveryToken("");
    setSecurityQuestion("");
    setSecurityAnswer("");
    setOtp("");
    setDemoOtp("");
    setPassword("");
    setConfirmPassword("");
    setError("");
    setMessage("");
    onNavigate("login");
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
          <h1>{done ? "Password updated" : "Forgot password"}</h1>
          <p className="description">
            {done
              ? "Your password has been changed. Sign in with your new password."
              : "Verify your account with your security question and a one-time code."}
          </p>
        </div>

        {!done && (
          <ol className="recovery-steps" aria-label="Password recovery steps">
            {STEPS.map((label, index) => (
              <li
                key={label}
                className={index === step ? "active" : index < step ? "done" : ""}
              >
                {label}
              </li>
            ))}
          </ol>
        )}

        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}

        {demoOtp && step === 2 && (
          <div className="recovery-demo-otp" role="status">
            <strong>OTP: {demoOtp}</strong>
            <span>Use this code within five minutes. Demo mode only.</span>
          </div>
        )}

        {!done ? (
          <form onSubmit={handleSubmit} className="auth-form">
            {step === 0 && (
              <div className="form-group">
                <label htmlFor="forgot-email">Registered email</label>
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
            )}

            {step === 1 && (
              <>
                <div className="recovery-question">{securityQuestion}</div>
                <div className="form-group">
                  <label htmlFor="forgot-security-answer">Your answer</label>
                  <input
                    id="forgot-security-answer"
                    type="text"
                    value={securityAnswer}
                    onChange={(e) => setSecurityAnswer(e.target.value)}
                    autoComplete="off"
                    required
                  />
                </div>
              </>
            )}

            {step === 2 && (
              <div className="form-group">
                <label htmlFor="forgot-otp">Six-digit OTP</label>
                <input
                  id="forgot-otp"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  autoComplete="one-time-code"
                  required
                />
              </div>
            )}

            {step === 3 && (
              <>
                <div className="form-group">
                  <label htmlFor="recovery-new-password">New password</label>
                  <div className="password-wrapper">
                    <input
                      id="recovery-new-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      minLength={8}
                      autoComplete="new-password"
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <small>At least 8 characters.</small>
                </div>
                <div className="form-group">
                  <label htmlFor="recovery-confirm-password">
                    Confirm password
                  </label>
                  <div className="password-wrapper">
                    <input
                      id="recovery-confirm-password"
                      type={showPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      minLength={8}
                      autoComplete="new-password"
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? "Hide passwords" : "Show passwords"}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              </>
            )}

            <button type="submit" className="primary-button" disabled={loading}>
              {loading
                ? "Please wait..."
                : ["Continue", "Verify answer", "Verify OTP", "Set new password"][step]}
            </button>
            {step > 0 && (
              <button
                type="button"
                className="secondary-button"
                onClick={cancelRecovery}
                disabled={loading}
              >
                Cancel
              </button>
            )}
          </form>
        ) : (
          <button
            type="button"
            className="primary-button"
            onClick={() => onNavigate("login")}
          >
            Go to sign in
          </button>
        )}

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
