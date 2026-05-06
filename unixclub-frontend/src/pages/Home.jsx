import { useEffect, useRef } from "react";
import "./Home.css";

function useReveal() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("revealed");
        });
      },
      { threshold: 0.1 }
    );
    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
}

function OrbitNode({ club, index, total, onClubSelect }) {
  const angle = (index / total) * Math.PI * 2 - Math.PI / 2;
  const radius = 178;
  const x = Math.cos(angle) * radius;
  const y = Math.sin(angle) * radius;

  return (
    <button
      className="hero-orbit-node glass-card"
      style={{ transform: `translate(${x}px, ${y}px)` }}
      onClick={() => onClubSelect(club.id || club._id)}
      aria-label={`Open ${club.name}`}
    >
      <span className="hero-orbit-node-label">{club.name}</span>
    </button>
  );
}

function BentoCard({ title, value, meta, children, className = "" }) {
  return (
    <div className={`bento-card glass-card reveal ${className}`}>
      <span className="bento-label">{title}</span>
      {value !== undefined && <strong className="bento-value">{value}</strong>}
      {meta && <p className="bento-meta">{meta}</p>}
      {children}
    </div>
  );
}

function SmartFeature({ title, desc, badge, metric, accentClass }) {
  return (
    <article className={`smart-feature glass-card reveal ${accentClass || ""}`}>
      <div className="smart-feature-top">
        <span className="smart-feature-badge">{badge}</span>
        <strong className="smart-feature-metric">{metric}</strong>
      </div>
      <h3>{title}</h3>
      <p>{desc}</p>
    </article>
  );
}

export default function Home({ theme, onNavigate, onClubSelect, clubs = [], summary }) {
  useReveal();

  const orbitRef = useRef(null);

  // Scroll-linked parallax tilt on orbit sphere
  useEffect(() => {
    const handleScroll = () => {
      if (!orbitRef.current) return;
      const y = window.scrollY;
      orbitRef.current.style.transform = `translateY(${y * 0.06}px)`;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const upcomingPool = clubs.flatMap((club) =>
    (club.upcomingEvents || []).slice(0, 1).map((event) => ({
      ...event,
      clubName: club.name,
    }))
  );

  const totalEvents = clubs.reduce(
    (sum, club) => sum + (club.upcomingEvents?.length || 0),
    0
  );
  const spotlight = upcomingPool[0];

  // Leaderboard: top 3 clubs by member count
  const leaderboard = [...clubs]
    .sort((a, b) => (b.members || 0) - (a.members || 0))
    .slice(0, 3);
  const activeMembers = summary?.totalMembers || clubs.reduce((sum, club) => sum + (club.members || 0), 0);
  const recommendationClub = leaderboard[0] || clubs[0];

  return (
    <div className="home">

      {/* ══════════════════════════════════════════
          HERO
      ══════════════════════════════════════════ */}
      <section className={`hero hero--${theme}`}>
        {/* background layers */}
        <div className="hero-noise" aria-hidden="true" />
        <div className="hero-aura hero-aura--pink" aria-hidden="true" />
        <div className="hero-aura hero-aura--blue" aria-hidden="true" />
        <div className="hero-aura hero-aura--gold" aria-hidden="true" />

        <div className="home-container hero-shell">

          {/* LEFT — copy */}
          <div className="hero-copy reveal">
            <span className="hero-kicker">
              <span className="hero-kicker-dot" aria-hidden="true" />
              uniXclub Ecosystem
            </span>

            <h1 className="hero-title">
              Campus<br />
              communities,<br />
              <span className="gradient-text">redesigned</span><br />
              like a<br />
              single<br />
              platform.
            </h1>

            <p className="hero-desc">
              Discover clubs, explore immersive detail pages, register instantly,
              and move from curiosity to membership through a futuristic interface
              made for students.
            </p>

            <div className="hero-ctas">
              <button
                className="btn-primary hero-primary-btn"
                onClick={() => onNavigate("clubs")}
              >
                Explore Clubs
              </button>
              <button
                className="btn-outline"
                onClick={() => onNavigate("about")}
              >
                Our Story
              </button>
            </div>
          </div>

          {/* RIGHT — orbit */}
          <div className="hero-orbit-wrap reveal" ref={orbitRef}>
            {/* ambient glow behind orbit */}
            <div className="hero-orbit-glow hero-orbit-glow--rose" aria-hidden="true" />
            <div className="hero-orbit-glow hero-orbit-glow--sage" aria-hidden="true" />

            <div className="hero-orbit">
              {/* rings */}
              <div className="hero-orbit-ring hero-orbit-ring--outer" aria-hidden="true" />
              <div className="hero-orbit-ring hero-orbit-ring--inner" aria-hidden="true" />

              {/* motion blur trail */}
              <div className="hero-orbit-trail" aria-hidden="true" />

              {/* rotating node container */}
              <div className="hero-orbit-nodes">
                {clubs.slice(0, 6).map((club, index) => (
                  <OrbitNode
                    key={club.id || club._id}
                    club={club}
                    index={index}
                    total={Math.min(6, clubs.length)}
                    onClubSelect={onClubSelect}
                  />
                ))}
              </div>

              {/* core sphere */}
              <div className="hero-orbit-core">
                <div className="hero-orbit-core-inner">
                  <strong>{clubs.length || 6} Clubs</strong>
                  <span>1 Living Platform</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* scroll hint */}
        <div className="hero-scroll-hint" aria-hidden="true">
          <div className="hero-scroll-line" />
          <span className="hero-scroll-label">Scroll to explore</span>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          BENTO DASHBOARD PREVIEW
      ══════════════════════════════════════════ */}
      <section className="dashboard-preview">
        <div className="home-container">

          {/* section header */}
          <div className="dashboard-header reveal">
            <span className="eyebrow">
              <span className="badge-dot" />
              Live Dashboard
            </span>
            <h2 className="section-title dashboard-section-title">
              A more alive layer for<br />
              <span className="gradient-text">university students.</span>
            </h2>
          </div>

          <div className="dashboard-grid">

            {/* PANEL 1 — intro copy, spans 2 rows */}
            <div className="dashboard-panel dashboard-panel--feed glass-card reveal">
              <span className="bento-label">Student Club Feed</span>
              <h3 className="dashboard-title">
                Cleaner. More alive.<br />
                <span className="gradient-text">Built for you.</span>
              </h3>
              <p className="dashboard-copy">
                See club momentum, upcoming events, and your own engagement without
                feeling like you are using an old university portal.
              </p>
              <button
                className="btn-primary dashboard-cta"
                onClick={() => onNavigate("clubs")}
              >
                Browse All Clubs →
              </button>
            </div>

            {/* PANEL 2 — upcoming events count */}
            <BentoCard
              title="Upcoming Events"
              value={totalEvents || 0}
              meta="Live event tiles across all active clubs"
            />

            {/* PANEL 3 — participation score */}
            <div className="bento-card bento-card--score glass-card reveal">
              <span className="bento-label">Participation Score</span>
              <strong className="bento-value">84</strong>
              <div className="score-bar" role="progressbar" aria-valuenow={84} aria-valuemin={0} aria-valuemax={100}>
                <div className="score-bar-fill" style={{ width: "84%" }} />
              </div>
              <p className="bento-meta">Level 7 — member energy unlocked</p>
            </div>

            {/* PANEL 4 — next event spotlight */}
            <div className="bento-card bento-card--event glass-card reveal">
              <span className="bento-label">Next Drop</span>
              <strong className="bento-event-name">
                {spotlight?.name || "New events landing soon"}
              </strong>
              <p className="bento-meta">
                {spotlight
                  ? `${spotlight.clubName} · ${spotlight.date}`
                  : "Stay tuned for the next update"}
              </p>
              {spotlight && (
                <button
                  className="bento-event-link"
                  onClick={() => onNavigate("clubs")}
                >
                  View details →
                </button>
              )}
            </div>

            {/* PANEL 5 — gamified badges */}
            <div className="bento-card bento-card--badges glass-card reveal">
              <span className="bento-label">Gamified Layer</span>
              <div className="badge-stack">
                <span className="badge-chip">Event Hunter</span>
                <span className="badge-chip">Core Crew</span>
                <span className="badge-chip">Campus Streak</span>
                <span className="badge-chip badge-chip--muted">+4 more</span>
              </div>
            </div>

            {/* PANEL 6 — leaderboard */}
            <div className="bento-card bento-card--leaderboard glass-card reveal">
              <span className="bento-label">Leaderboard</span>
              {leaderboard.length > 0
                ? leaderboard.map((club, i) => (
                    <div className="leaderboard-row" key={club.id || club._id}>
                      <div className="leaderboard-left">
                        <span className="leaderboard-rank">#{i + 1}</span>
                        <span className="leaderboard-name">{club.name}</span>
                      </div>
                      <strong className="leaderboard-score">
                        {club.members || 0}
                      </strong>
                    </div>
                  ))
                : (
                  <>
                    <div className="leaderboard-row">
                      <div className="leaderboard-left">
                        <span className="leaderboard-rank">#1</span>
                        <span className="leaderboard-name">NSS</span>
                      </div>
                      <strong className="leaderboard-score">200</strong>
                    </div>
                    <div className="leaderboard-row">
                      <div className="leaderboard-left">
                        <span className="leaderboard-rank">#2</span>
                        <span className="leaderboard-name">Cultural</span>
                      </div>
                      <strong className="leaderboard-score">300</strong>
                    </div>
                    <div className="leaderboard-row">
                      <div className="leaderboard-left">
                        <span className="leaderboard-rank">#3</span>
                        <span className="leaderboard-name">IT Club</span>
                      </div>
                      <strong className="leaderboard-score">180</strong>
                    </div>
                  </>
                )}
            </div>

          </div>
        </div>
      </section>

      <section className="smart-layer">
        <div className="home-container">
          <div className="smart-layer-head reveal">
            <span className="eyebrow">
              <span className="badge-dot" />
              Smart Features
            </span>
            <h2 className="section-title">
              More product feel,
              <span className="gradient-text"> less plain portal.</span>
            </h2>
            <p className="smart-layer-copy">
              A recruiter-friendly club platform needs intelligence, feedback loops,
              and interaction. This layer previews recommendations, reminders,
              attendance, and reward mechanics in one premium section.
            </p>
          </div>

          <div className="smart-layer-grid">
            <div className="smart-hero-card glass-card reveal">
              <div className="smart-hero-copy">
                <span className="smart-pill">Recommended for you</span>
                <h3>
                  {recommendationClub?.name || "Cultural Club"} is trending
                  for students who love energy, leadership, and visibility.
                </h3>
                <p>
                  Use interests, skill tags, and past event activity to suggest the
                  next club or event instead of leaving discovery to luck.
                </p>
              </div>
              <div className="smart-hero-stats">
                <div className="smart-stat-box">
                  <strong>{activeMembers || 0}+</strong>
                  <span>live student network</span>
                </div>
                <div className="smart-stat-box">
                  <strong>{summary?.upcomingEvents || totalEvents || 0}</strong>
                  <span>upcoming event prompts</span>
                </div>
              </div>
            </div>

            <SmartFeature
              title="Interest-based club suggestions"
              desc="Recommend clubs and events from profile skills, achievement streaks, and recent signups."
              badge="AI Match"
              metric="96%"
              accentClass="smart-feature--mint"
            />
            <SmartFeature
              title="Auto reminders before events"
              desc="Trigger email, notification, or SMS reminders before the event so attendance actually improves."
              badge="Reminder Flow"
              metric="T-24h"
              accentClass="smart-feature--pink"
            />
            <SmartFeature
              title="Attendance forms and certificate track"
              desc="Submit event attendance with a simple form, review it on the admin side, and unlock certificates after verified participation."
              badge="Event Ops"
              metric="Verified"
              accentClass="smart-feature--violet"
            />

            <div className="quest-card glass-card reveal">
              <div className="quest-topline">
                <span className="quest-title">Campus Quest</span>
                <span className="quest-tag">Gamified journey</span>
              </div>
              <div className="quest-progress-shell">
                <div className="quest-progress-bar" style={{ width: "72%" }} />
              </div>
              <div className="quest-checks">
                <div className="quest-check quest-check--done">Join a club</div>
                <div className="quest-check quest-check--done">Register for an event</div>
                <div className="quest-check">Submit attendance form</div>
                <div className="quest-check">Unlock certificate drop</div>
              </div>
            </div>

            <div className="leaderboard-spotlight glass-card reveal">
              <div className="leaderboard-spotlight-head">
                <span className="bento-label">Most Active Members</span>
                <span className="leaderboard-spotlight-pill">Community signal</span>
              </div>
              {leaderboard.map((club, index) => (
                <div key={club.id || club._id} className="spotlight-row">
                  <div className="spotlight-rank">0{index + 1}</div>
                  <div className="spotlight-body">
                    <strong>{club.name}</strong>
                    <span>{club.members || 0}+ members driving momentum</span>
                  </div>
                  <div className="spotlight-pulse" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="faq-layer">
        <div className="home-container">
          <div className="smart-layer-head reveal">
            <span className="eyebrow">
              <span className="badge-dot" />
              FAQ
            </span>
            <h2 className="section-title">
              Questions students ask
              <span className="gradient-text"> before joining.</span>
            </h2>
          </div>

          <div className="faq-grid">
            {[
              {
                question: "How do I join a club?",
                answer: "Open any club page, complete the registration form, and your student account will be created instantly.",
              },
              {
                question: "Do I need to pay to register for events?",
                answer: "No. Event registration is now handled directly inside uniXclub without a payment step.",
              },
              {
                question: "When can I generate my certificate?",
                answer: "After admin approval and attendance confirmation, the certificate is unlocked and saved in your dashboard.",
              },
              {
                question: "Can I download my certificate later?",
                answer: "Yes. Completed event certificates remain saved in the member dashboard for future download.",
              },
            ].map((item) => (
              <article key={item.question} className="faq-card glass-card reveal">
                <h3>{item.question}</h3>
                <p>{item.answer}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
}
