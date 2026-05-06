import { useState } from "react";
import { adminLogin } from "../services/adminApi";
import "./AdminLogin.css";

export default function AdminLogin({ onLogin }) {
  const [form, setForm]   = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      const data = await adminLogin(form.email, form.password);
      onLogin(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="al-wrap">
      <div className="al-bg">
        <div className="al-orb al-orb1" />
        <div className="al-orb al-orb2" />
      </div>
      <div className="al-card">
        <div className="al-logo">
          <span className="al-badge">uniX</span>
          <span className="al-sub">Admin Portal</span>
        </div>
        <h1 className="al-title">Welcome back</h1>
        <p className="al-desc">Sign in to manage clubs, students and events</p>

        {error && <div className="al-error">⚠ {error}</div>}

        <form onSubmit={submit} className="al-form">
          <div className="al-field">
            <label>Email Address</label>
            <input
              type="email"
              placeholder="admin@unixclub.edu"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              required
            />
          </div>
          <div className="al-field">
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              required
            />
          </div>
          <button type="submit" className="al-btn" disabled={loading}>
            {loading ? "Signing in..." : "Sign In →"}
          </button>
        </form>

        <p className="al-back">
          Not an admin? <a href="/">Back to website</a>
        </p>
      </div>
    </div>
  );
}