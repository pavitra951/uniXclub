import { useState, useEffect } from "react";
import RegistrationModal from "../components/RegistrationModal";
import "./ClubDetail.css";

/* ── Club Logo component — handles missing image gracefully ─────────────── */
function ClubLogo({ logo, icon, name, size = "large", accent }) {
  const [failed, setFailed] = useState(false);

  if (!logo || failed) {
    return (
      <div
        className={`cd-logo-fallback cd-logo-fallback--${size}`}
        style={{ borderColor: `${accent}40`, background: `${accent}10` }}
      >
        <span className="cd-logo-emoji">{icon}</span>
      </div>
    );
  }

  return (
    <img
      src={logo}
      alt={name}
      className={`cd-logo-img cd-logo-img--${size}`}
      onError={() => setFailed(true)}
    />
  );
}

/* ── Stat pill ──────────────────────────────────────────────────────────── */
function StatPill({ value, label, accent }) {
  return (
    <div className="cd-stat-pill" style={{ borderColor: `${accent}30` }}>
      <span className="cd-stat-pill-num" style={{ color: accent }}>{value}</span>
      <span className="cd-stat-pill-label">{label}</span>
    </div>
  );
}

/* ── Event card ─────────────────────────────────────────────────────────── */
function EventCard({ ev, accent, upcoming = false }) {
  return (
    <div
      className={`cd-event-card ${upcoming ? "cd-event-card--upcoming" : ""}`}
      style={upcoming ? { borderColor: `${accent}35`, background: `${accent}06` } : {}}
    >
      {upcoming && ev.badge && (
        <span
          className="cd-event-badge"
          style={{ background: accent, color: "#060A0F" }}
        >
          {ev.badge}
        </span>
      )}
      <div className="cd-event-row">
        <div className="cd-event-date-col">
          <span className="cd-event-date-icon">{upcoming ? "📅" : "🗓"}</span>
          <span className="cd-event-date">{ev.date}</span>
        </div>
        <div className="cd-event-info-col">
          <h4 className="cd-event-name">{ev.name || ev.title}</h4>
          <p className="cd-event-desc">{ev.description}</p>
        </div>
      </div>
    </div>
  );
}

/* ── Main page ──────────────────────────────────────────────────────────── */
export default function ClubDetail({ club, onBack, onStudentLogin }) {
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) e.target.classList.add("revealed");
        }),
      { threshold: 0.08 }
    );
    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  if (!club)
    return <div style={{ padding: "40px", color: "#F0F4F8" }}>Club not found.</div>;

  const accent         = club.accent || "#00E5FF";
  const pastEvents     = club.pastEvents     || [];
  const upcomingEvents = club.upcomingEvents || [];
  const benefits       = club.benefits       || ["Networking", "Skill development", "Certificate", "Exclusive events"];

  return (
    <div className="cd-page">

      {/* ══════════════════════════════════════════════════════════════════
          HERO
          ══════════════════════════════════════════════════════════════════ */}
      <section className="cd-hero">
        {/* ambient glow */}
        <div
          className="cd-hero-glow"
          style={{
            background: `radial-gradient(ellipse 60% 50% at 80% 30%, ${accent}18 0%, transparent 65%)`,
          }}
        />
        <div
          className="cd-hero-glow cd-hero-glow--left"
          style={{
            background: `radial-gradient(ellipse 40% 40% at 10% 70%, ${accent}0C 0%, transparent 65%)`,
          }}
        />

        <div className="cd-container">
          {/* Back */}
          <button className="cd-back" onClick={onBack}>
            ← Back to Clubs
          </button>

          <div className="cd-hero-grid">

            {/* LEFT — text */}
            <div className="cd-hero-left">
              <div className="cd-breadcrumb reveal">
                <span
                  className="cd-breadcrumb-eyebrow"
                  style={{
                    color: accent,
                    borderColor: `${accent}30`,
                    background: `${accent}0E`,
                  }}
                >
                  {club.fullName}
                </span>
              </div>

              <h1 className="cd-title reveal">
                <span className="cd-title-name gradient-text">{club.name}</span>
              </h1>

              <p className="cd-tagline reveal" style={{ color: accent }}>
                — {club.tagline}
              </p>

              <p className="cd-desc reveal">
                {club.longDescription || club.description}
              </p>

              {/* stats row */}
              <div className="cd-stats-row reveal">
                <StatPill value={`${club.members || 0}+`} label="Members"   accent={accent} />
                <StatPill value={club.events || 0}         label="Events/yr" accent={accent} />
                <StatPill value={`${club.years || 0}yrs`}  label="Legacy"    accent={accent} />
              </div>

              <div className="cd-actions reveal">
                <button
                  className="btn-primary cd-join-btn"
                  style={{
                    background: `linear-gradient(135deg, ${accent}, ${accent}99)`,
                    color: "#060A0F",
                  }}
                  onClick={() => setShowModal(true)}
                >
                  Join {club.name} →
                </button>
              </div>
            </div>

            {/* RIGHT — logo card */}
            <div className="cd-hero-right reveal">
              <div
                className="cd-logo-card"
                style={{
                  borderColor: `${accent}25`,
                  boxShadow: `0 0 60px ${accent}12`,
                }}
              >
                <div className="cd-logo-card-inner">
                  <ClubLogo
                    logo={club.logo}
                    icon={club.icon}
                    name={club.name}
                    size="large"
                    accent={accent}
                  />
                  <div className="cd-logo-card-label">
                    <span className="cd-logo-card-name">{club.name}</span>
                    <span className="cd-logo-card-full">{club.fullName}</span>
                  </div>
                </div>
                <div className="cd-logo-card-corner" style={{ background: accent }} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          BODY
          ══════════════════════════════════════════════════════════════════ */}
      <div className="cd-container cd-body">

        {/* MAIN — events (no tabs, both sections shown) */}
        <main className="cd-main">

          {/* Upcoming Events */}
          {upcomingEvents.length > 0 ? (
            <div className="cd-section reveal">
              <div className="cd-section-header">
                <span className="cd-section-icon">📅</span>
                <h3 className="cd-section-title">Upcoming Events</h3>
                <span
                  className="cd-section-count"
                  style={{ background: accent, color: "#060A0F" }}
                >
                  {upcomingEvents.length}
                </span>
              </div>
              <div className="cd-events-list">
                {upcomingEvents.map((ev, i) => (
                  <EventCard key={i} ev={ev} accent={accent} upcoming />
                ))}
              </div>
            </div>
          ) : (
            <div className="cd-section reveal">
              <div className="cd-section-header">
                <span className="cd-section-icon">📅</span>
                <h3 className="cd-section-title">Upcoming Events</h3>
              </div>
              <div className="cd-empty">
                <span className="cd-empty-icon">📭</span>
                <p>No upcoming events right now. Check back soon!</p>
              </div>
            </div>
          )}

          {/* Past Events */}
          {pastEvents.length > 0 ? (
            <div className="cd-section reveal">
              <div className="cd-section-header">
                <span className="cd-section-icon">📋</span>
                <h3 className="cd-section-title">Past Events</h3>
                <span
                  className="cd-section-count"
                  style={{ background: `${accent}25`, color: accent }}
                >
                  {pastEvents.length}
                </span>
              </div>
              <div className="cd-events-list">
                {pastEvents.map((ev, i) => (
                  <EventCard key={i} ev={ev} accent={accent} />
                ))}
              </div>
            </div>
          ) : (
            <div className="cd-section reveal">
              <div className="cd-section-header">
                <span className="cd-section-icon">📋</span>
                <h3 className="cd-section-title">Past Events</h3>
              </div>
              <div className="cd-empty">
                <span className="cd-empty-icon">📂</span>
                <p>No past events recorded yet.</p>
              </div>
            </div>
          )}
        </main>

        {/* SIDEBAR */}
        <aside className="cd-sidebar">

          {/* Benefits card */}
          <div
            className="cd-sidebar-card reveal"
            style={{ borderColor: `${accent}20` }}
          >
            <div
              className="cd-sidebar-card-header"
              style={{ borderColor: `${accent}20` }}
            >
              <span className="cd-sidebar-card-icon">✨</span>
              <h3 className="cd-sidebar-card-title">Why Join {club.name}?</h3>
            </div>
            <ul className="cd-benefits">
              {benefits.map((b, i) => (
                <li key={i} className="cd-benefit">
                  <span
                    className="cd-benefit-check"
                    style={{ color: accent, background: `${accent}15` }}
                  >
                    ✓
                  </span>
                  <span className="cd-benefit-text">{b}</span>
                </li>
              ))}
            </ul>
            <button
              className="cd-register-btn"
              style={{
                background: `linear-gradient(135deg, ${accent}, ${accent}99)`,
                color: "#060A0F",
              }}
              onClick={() => setShowModal(true)}
            >
              Register Now
            </button>
          </div>

          {/* Advisor card */}
          {club.advisor && (
            <div
              className="cd-sidebar-card cd-advisor-card reveal"
              style={{ borderColor: `${accent}20` }}
            >
              <div
                className="cd-sidebar-card-header"
                style={{ borderColor: `${accent}20` }}
              >
                <span className="cd-sidebar-card-icon">👤</span>
                <h3 className="cd-sidebar-card-title">Faculty Advisor</h3>
              </div>
              <div className="cd-advisor-body">
                <div className="cd-advisor-logo-wrap">
                  <ClubLogo
                    logo={club.logo}
                    icon={club.icon}
                    name={club.name}
                    size="small"
                    accent={accent}
                  />
                </div>
                <div className="cd-advisor-info">
                  <p className="cd-advisor-name">{club.advisor.name}</p>
                  <p className="cd-advisor-title">{club.advisor.title}</p>
                  <a
                    href={`mailto:unixclub.noreply@gmail.com`}
                    className="cd-advisor-email"
                    style={{ color: accent }}
                  >
                    unixclub.noreply@gmail.com
                  </a>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          BOTTOM CTA
          ══════════════════════════════════════════════════════════════════ */}
      <section className="cd-bottom-cta">
        <div className="cd-container">
          <div
            className="cd-cta-card reveal"
            style={{ borderColor: `${accent}25` }}
          >
            <div
              className="cd-cta-glow"
              style={{
                background: `radial-gradient(circle, ${accent}15, transparent 65%)`,
              }}
            />
            <div className="cd-cta-logo-wrap">
              <ClubLogo
                logo={club.logo}
                icon={club.icon}
                name={club.name}
                size="cta"
                accent={accent}
              />
            </div>
            <h3 className="cd-cta-title gradient-text">
              Ready to be part of {club.name}?
            </h3>
            <p className="cd-cta-sub">
              Register today and get your Student ID instantly. No fees, no waiting.
            </p>
            <button
              className="cd-cta-btn"
              style={{
                background: `linear-gradient(135deg, ${accent}, ${accent}88)`,
                color: "#060A0F",
              }}
              onClick={() => setShowModal(true)}
            >
              Join Now — It's Free
            </button>
          </div>
        </div>
      </section>

      {showModal && (
        <RegistrationModal
          club={{ ...club, id: club.id || club._id }}
          onAuthSuccess={onStudentLogin}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}