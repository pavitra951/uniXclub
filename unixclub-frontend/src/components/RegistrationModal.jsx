import { registerStudent } from "../services/api";

import { useState } from "react";
import "./RegistrationModal.css";

const STEPS = ["Personal", "Motivation", "Availability"];

export default function RegistrationModal({ club, onClose, onAuthSuccess }) {
  const [step, setStep] = useState(0);
  const [success, setSuccess] = useState(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "", email: "", phone: "", branch: "", year: "",
    motivation: "", experience: "", contribution: "",
    availability: "", commitment: "",
  });
  const [errors, setErrors] = useState({});

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const validate = () => {
    const e = {};
    if (step === 0) {
      if (!form.name.trim()) e.name = "Name is required";
      if (!form.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) e.email = "Valid email required";
      if (!form.phone.match(/^\d{10}$/)) e.phone = "10-digit phone number required";
      if (!form.branch) e.branch = "Select your branch";
      if (!form.year) e.year = "Select your year";
    }
    if (step === 1) {
      if (form.motivation.trim().length < 10) e.motivation = "Please write at least 10 characters";
    }
    if (step === 2) {
      if (!form.availability) e.availability = "Select availability";
      if (!form.commitment) e.commitment = "Select commitment level";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => { if (validate()) setStep((s) => s + 1); };
  const back = () => setStep((s) => s - 1);

  const submit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const result = await registerStudent({
        name:         form.name,
        email:        form.email,
        phone:        form.phone,
        branch:       form.branch,
        year:         form.year,
        clubId:       club.id,
        motivation:   form.motivation,
        experience:   form.experience   || "",
        contribution: form.contribution || "",
        availability: form.availability,
        commitment:   form.commitment,
      });
      onAuthSuccess?.(result);
      setSuccess(result);
    } catch (err) {
      alert("Registration failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (success) return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal success-modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <div className="success-icon">🎉</div>
        <h2 className="success-title gradient-text">Registration Complete!</h2>
        <p className="success-sub">Welcome to <strong>{success.clubFullName || club.fullName}</strong></p>

        <div className="id-card">
          <div className="id-card__header">
            <span className="id-card__logo">uniXclub</span>
            <span className="id-card__club">{success.clubFullName || club.fullName}</span>
          </div>
          <div className="id-card__body">
            <div className="id-card__name">{success.name}</div>
            <div className="id-card__meta">
              <div><span className="id-card__label">Student ID</span><span className="id-card__value">{success.studentId}</span></div>
              <div><span className="id-card__label">Branch</span><span className="id-card__value">{success.branch}</span></div>
              <div><span className="id-card__label">Year</span><span className="id-card__value">{success.year}</span></div>
              <div><span className="id-card__label">Email</span><span className="id-card__value">{success.email}</span></div>
            </div>
          </div>
          <div className="id-card__footer">
            <span>Issued 2025 • Valid for Academic Year</span>
          </div>
        </div>

        <div className="creds-box">
          <div className="creds-row">
            <span className="creds-label">Student ID</span>
            <code className="creds-value">{success.studentId}</code>
          </div>
          <div className="creds-row">
            <span className="creds-label">Password</span>
            <code className="creds-value">{success.password}</code>
          </div>
        </div>

        <p className="email-notice">
          📧 Credentials have been sent to <strong>{success.email}</strong>
        </p>
        <button className="btn-primary" onClick={onClose} style={{width:"100%", justifyContent:"center", marginTop:16}}>
          Done 🚀
        </button>
      </div>
    </div>
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>

        <div className="modal-header">
          {/* Use club.logo image if available, fall back to icon emoji */}
          {club.logo
            ? <img className="modal-club-logo" src={club.logo} alt={club.name} />
            : <span className="modal-club-icon">{club.icon}</span>
          }
          <div>
            <h2 className="modal-title">Join {club.name}</h2>
            <p className="modal-sub">{club.fullName}</p>
          </div>
        </div>

        {/* Stepper */}
        <div className="stepper">
          {STEPS.map((s, i) => (
            <div key={s} className={`step ${i < step ? "done" : i === step ? "active" : ""}`}>
              <div className="step-dot">{i < step ? "✓" : i + 1}</div>
              <span>{s}</span>
            </div>
          ))}
        </div>

        {/* Step 0 */}
        {step === 0 && (
          <div className="form-section">
            <Field label="Full Name" error={errors.name}>
              <input placeholder="Your full name" value={form.name} onChange={e => set("name", e.target.value)} />
            </Field>
            <Field label="Email Address" error={errors.email}>
              <input type="email" placeholder="yourname@college.edu" value={form.email} onChange={e => set("email", e.target.value)} />
            </Field>
            <Field label="Phone Number" error={errors.phone}>
              <input type="tel" placeholder="10-digit mobile number" value={form.phone} onChange={e => set("phone", e.target.value)} />
            </Field>
            <div className="form-row">
              <Field label="Branch" error={errors.branch}>
                <select value={form.branch} onChange={e => set("branch", e.target.value)}>
                  <option value="">Select branch</option>
                  {["MCOM","BA","BCOM","BCA","BBA","MBA","BSc"].map(b=><option key={b}>{b}</option>)}
                </select>
              </Field>
              <Field label="Year" error={errors.year}>
                <select value={form.year} onChange={e => set("year", e.target.value)}>
                  <option value="">Select year</option>
                  {["1st Year","2nd Year","3rd Year","4th Year","PG 1st Year","PG 2nd Year"].map(y=><option key={y}>{y}</option>)}
                </select>
              </Field>
            </div>
          </div>
        )}

        {/* Step 1 */}
        {step === 1 && (
          <div className="form-section">
            <Field label={`Why do you want to join ${club.name}?`} error={errors.motivation}>
              <textarea rows={3} placeholder="Tell us your motivation..." value={form.motivation} onChange={e => set("motivation", e.target.value)} />
            </Field>
            <Field label="Relevant experience (if any)">
              <textarea rows={2} placeholder="Any prior experience or skills..." value={form.experience} onChange={e => set("experience", e.target.value)} />
            </Field>
            <Field label="How can you contribute to the club?">
              <textarea rows={2} placeholder="Skills, ideas, or roles you'd like to take..." value={form.contribution} onChange={e => set("contribution", e.target.value)} />
            </Field>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div className="form-section">
            <Field label="Availability" error={errors.availability}>
              <select value={form.availability} onChange={e => set("availability", e.target.value)}>
                <option value="">Select availability</option>
                {["Weekdays","Weekends","Both","Flexible"].map(a => <option key={a}>{a}</option>)}
              </select>
            </Field>
            <Field label="Commitment Level" error={errors.commitment}>
              <select value={form.commitment} onChange={e => set("commitment", e.target.value)}>
                <option value="">Select commitment level</option>
                {["Casual","Regular","Dedicated","Core Member"].map(c => <option key={c}>{c}</option>)}
              </select>
            </Field>
          </div>
        )}

        <div className="modal-actions">
          {step > 0 && <button className="btn-outline" onClick={back}>← Back</button>}
          {step < STEPS.length - 1
            ? <button className="btn-primary" onClick={next}>Next →</button>
            : <button className="btn-primary" onClick={submit} disabled={loading}>
                {loading ? "Submitting..." : "Submit & Get ID 🎉"}
              </button>
          }
        </div>
      </div>
    </div>
  );
}

function Field({ label, error, children }) {
  return (
    <div className={`field ${error ? "field--error" : ""}`}>
      <label className="field-label">{label}</label>
      {children}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}