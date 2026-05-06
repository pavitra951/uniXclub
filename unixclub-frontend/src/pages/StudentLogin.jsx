import { useState } from "react";
import {
  loginStudent,
  requestPasswordResetOtp,
  resetPasswordWithOtp,
} from "../services/api";
import "./StudentLogin.css";

export default function StudentLogin({ onLogin, onNavigate, pendingEvent }) {
  const [mode, setMode] = useState("login");
  const [loginForm, setLoginForm] = useState({ studentId: "", password: "" });
  const [resetForm, setResetForm] = useState({
    studentId: "",
    email: "",
    phone: "",
    deliveryMethod: "both",
    otp: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const data = await loginStudent(loginForm.studentId, loginForm.password);
      onLogin(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const sendOtp = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      await requestPasswordResetOtp({
        studentId: resetForm.studentId,
        email: resetForm.email,
        phone: resetForm.phone,
        deliveryMethod: resetForm.deliveryMethod,
      });
      setOtpSent(true);
      setMessage(`OTP sent via ${resetForm.deliveryMethod === "both" ? "email and SMS" : resetForm.deliveryMethod.toUpperCase()}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    if (resetForm.newPassword !== resetForm.confirmPassword) {
      return setError("New passwords do not match");
    }
    setLoading(true);
    try {
      const data = await resetPasswordWithOtp({
        studentId: resetForm.studentId,
        email: resetForm.email,
        phone: resetForm.phone,
        otp: resetForm.otp,
        newPassword: resetForm.newPassword,
      });
      setMessage("Password reset successful. Redirecting to your member area.");
      onLogin(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="sl-page">
      <div className="sl-shell">
        <div className="sl-hero">
          <span className="sl-eyebrow">Member Access</span>
          <h1 className="sl-title">
            A refined space for
            <span className="gradient-text"> every uniXclub member.</span>
          </h1>
          <p className="sl-sub">
            Sign in to view your club identity, upcoming events, participation details,
            and all the updates tied to your membership.
          </p>
          {pendingEvent?.eventId && (
            <div className="sl-pending-note">
              You opened a direct event registration link. Sign in and we will take you straight to that event.
            </div>
          )}
          <div className="sl-points">
            <div className="sl-point">Live event access for your club</div>
            <div className="sl-point">Secure password reset via OTP over email, SMS, or both</div>
            <div className="sl-point">Smooth member dashboard experience</div>
          </div>
        </div>

        <div className="sl-card">
          <div className="sl-tabs">
            <button className={`sl-tab ${mode === "login" ? "active" : ""}`} onClick={() => { setMode("login"); setError(""); setMessage(""); }}>
              Sign In
            </button>
            <button className={`sl-tab ${mode === "reset" ? "active" : ""}`} onClick={() => { setMode("reset"); setError(""); setMessage(""); }}>
              Forgot Password
            </button>
          </div>

          {error && <div className="sl-alert sl-alert--error">{error}</div>}
          {message && <div className="sl-alert sl-alert--success">{message}</div>}

          {mode === "login" ? (
            <form className="sl-form" onSubmit={handleLogin}>
              <div className="sl-field">
                <label>Student ID</label>
                <input
                  type="text"
                  placeholder="Example: NC25001"
                  value={loginForm.studentId}
                  onChange={(e) => setLoginForm((f) => ({ ...f, studentId: e.target.value.toUpperCase() }))}
                  required
                />
              </div>
              <div className="sl-field">
                <label>Password</label>
                <input
                  type="password"
                  placeholder="Enter your password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm((f) => ({ ...f, password: e.target.value }))}
                  required
                />
              </div>
              <button className="btn-primary sl-submit" type="submit" disabled={loading}>
                {loading ? "Signing in..." : "Open Member Dashboard"}
              </button>
              <button className="sl-link" type="button" onClick={() => setMode("reset")}>
                Forgot your password?
              </button>
            </form>
          ) : (
            <form className="sl-form" onSubmit={otpSent ? resetPassword : sendOtp}>
              <div className="sl-field">
                <label>Student ID</label>
                <input
                  type="text"
                  placeholder="Enter your student ID"
                  value={resetForm.studentId}
                  onChange={(e) => setResetForm((f) => ({ ...f, studentId: e.target.value.toUpperCase() }))}
                  required
                />
              </div>
              <div className="sl-field">
                <label>Registered Email</label>
                <input
                  type="email"
                  placeholder="Enter your registered email"
                  value={resetForm.email}
                  onChange={(e) => setResetForm((f) => ({ ...f, email: e.target.value }))}
                  required={resetForm.deliveryMethod !== "sms"}
                />
              </div>
              <div className="sl-field">
                <label>Registered Phone</label>
                <input
                  type="tel"
                  placeholder="10-digit phone number"
                  value={resetForm.phone}
                  onChange={(e) => setResetForm((f) => ({ ...f, phone: e.target.value }))}
                  required={resetForm.deliveryMethod !== "email"}
                />
              </div>
              <div className="sl-field">
                <label>Send OTP Via</label>
                <div className="sl-delivery-row">
                  {[
                    { id: "email", label: "Email" },
                    { id: "sms", label: "SMS" },
                    { id: "both", label: "Both" },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`sl-delivery-btn ${resetForm.deliveryMethod === item.id ? "active" : ""}`}
                      onClick={() => setResetForm((f) => ({ ...f, deliveryMethod: item.id }))}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {otpSent && (
                <>
                  <div className="sl-field">
                    <label>OTP</label>
                    <input
                      type="text"
                      placeholder="6-digit OTP"
                      value={resetForm.otp}
                      onChange={(e) => setResetForm((f) => ({ ...f, otp: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="sl-field">
                    <label>New Password</label>
                    <input
                      type="password"
                      placeholder="At least 8 characters"
                      value={resetForm.newPassword}
                      onChange={(e) => setResetForm((f) => ({ ...f, newPassword: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="sl-field">
                    <label>Confirm Password</label>
                    <input
                      type="password"
                      placeholder="Re-enter new password"
                      value={resetForm.confirmPassword}
                      onChange={(e) => setResetForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                      required
                    />
                  </div>
                </>
              )}

              <button className="btn-primary sl-submit" type="submit" disabled={loading}>
                {loading ? (otpSent ? "Resetting..." : "Sending OTP...") : (otpSent ? "Reset Password" : "Send OTP")}
              </button>

              {otpSent && (
                <button className="sl-link" type="button" onClick={sendOtp}>
                  Resend OTP
                </button>
              )}
            </form>
          )}

          <div className="sl-footer">
            <span>New member?</span>
            <button className="sl-link" type="button" onClick={() => onNavigate("clubs")}>
              Register through your club page
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
