import { useEffect } from "react";
import "./Clubs.css";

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

    document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);
}

function ClubCard({ club, index, onClubSelect }) {
  const accent = club.accent || "#47bfff";
  const large = index === 0 || index === 3;

  return (
    <article
      className={`clubs-card reveal ${large ? "clubs-card--large" : ""}`}
      style={{ "--club-accent": accent }}
      onClick={() => onClubSelect(club.id || club._id)}
    >
      <div className="clubs-card-media">
        <div className="clubs-card-glow" />
        {club.logo ? (
          <img src={club.logo} alt={club.name} className="clubs-card-logo" />
        ) : (
          <span className="clubs-card-icon">{club.icon}</span>
        )}
      </div>

      <div className="clubs-card-body">
        <div className="clubs-card-head">
          <span className="clubs-card-kicker">{club.fullName}</span>
          <span className="clubs-card-pill">{club.members || 0}+ members</span>
        </div>

        <h2>{club.name}</h2>
        <p className="clubs-card-tagline">{club.tagline}</p>
        <p className="clubs-card-desc">{club.description}</p>

        <div className="clubs-card-meta">
          <span>{club.events || 0} events/year</span>
          <span>{club.years || 0}+ years legacy</span>
        </div>

        <button className="clubs-card-link">
          Explore Club
        </button>
      </div>
    </article>
  );
}

export default function Clubs({ onClubSelect, clubs = [] }) {
  useReveal();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const featured = clubs[0];

  return (
    <div className="clubs-page">
      <section className="clubs-hero">
        <div className="clubs-hero-aurora clubs-hero-aurora--one" />
        <div className="clubs-hero-aurora clubs-hero-aurora--two" />
        <div className="cp-container clubs-hero-shell">
          <div className="clubs-hero-copy reveal">
            <span className="clubs-hero-kicker">Club Directory</span>
            <h1 className="clubs-hero-title">
              Choose a club
              <span className="gradient-text"> that feels like your world.</span>
            </h1>
            <p className="clubs-hero-sub">
              A more premium way to discover campus communities, with every club presented
              like a distinct identity instead of a plain card in a list.
            </p>
          </div>

          <div className="clubs-hero-panel reveal">
            {featured ? (
              <>
                <div className="clubs-hero-panel-top">
                  <span className="clubs-hero-panel-label">Featured Community</span>
                  <span className="clubs-hero-panel-chip">{featured.tagline}</span>
                </div>
                <div className="clubs-hero-panel-body">
                  <div className="clubs-hero-panel-logo">
                    {featured.logo ? (
                      <img src={featured.logo} alt={featured.name} />
                    ) : (
                      <span>{featured.icon}</span>
                    )}
                  </div>
                  <div>
                    <h2>{featured.name}</h2>
                    <p>{featured.longDescription || featured.description}</p>
                    <button className="btn-primary" onClick={() => onClubSelect(featured.id || featured._id)}>
                      Open {featured.name}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="clubs-empty">Loading featured club...</div>
            )}
          </div>
        </div>
      </section>

      <section className="clubs-gallery">
        <div className="cp-container">
          <div className="clubs-gallery-head reveal">
            <span className="eyebrow">All Communities</span>
            <h2 className="section-title">A stronger presentation for every club.</h2>
          </div>

          {!clubs.length ? (
            <div className="clubs-empty">Loading clubs...</div>
          ) : (
            <div className="clubs-grid-premium">
              {clubs.map((club, index) => (
                <ClubCard
                  key={club.id || club._id}
                  club={club}
                  index={index}
                  onClubSelect={onClubSelect}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
