import { useEffect } from "react";
import "./About.css";

export default function About() {
  useEffect(() => {
    window.scrollTo({ top: 0 });
    const obs = new IntersectionObserver(
      entries => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add("revealed"); }),
      { threshold: 0.1 }
    );
    document.querySelectorAll(".reveal").forEach(el => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  return (
    <div className="about-page">
      <section className="about-hero">
        <div className="about-container">
          <span className="section-eyebrow reveal">Our Story</span>
          <h1 className="about-title reveal gradient-text">Built for Students,<br />By Students</h1>
          <p className="about-hero-desc reveal">
            uniXclub was born from a simple idea: every student deserves a platform to discover, connect, and grow through campus organizations.
          </p>
        </div>
      </section>

      <section className="about-section">
        <div className="about-container">
          <div className="about-grid reveal">
            <div className="about-card glass-card">
              <div className="about-card-icon">🎯</div>
              <h3>Our Mission</h3>
              <p>To create a vibrant, inclusive campus ecosystem where every student has the opportunity to lead, contribute, and leave a lasting mark.</p>
            </div>
            <div className="about-card glass-card">
              <div className="about-card-icon">🌟</div>
              <h3>Our Vision</h3>
              <p>A campus where every classroom learning is complemented by real-world skills gained through clubs, events, and community engagement.</p>
            </div>
            <div className="about-card glass-card">
              <div className="about-card-icon">💡</div>
              <h3>Our Values</h3>
              <p>Inclusivity, innovation, leadership, and community. We believe the best learning happens when students take ownership of their journey.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="about-section">
        <div className="about-container">
          <div className="about-story-text reveal">
            <h2 className="gradient-text">Why uniXclub?</h2>
            <p>Traditional club management was fragmented — paper forms, manual IDs, missed announcements. We built uniXclub to solve that. One platform, six clubs, hundreds of opportunities.</p>
            <p>When you register, you get a permanent Student ID that tracks your participation, opens doors to exclusive events, and gives you a lifelong alumni network.</p>
            <p>Whether you're a first-year just finding your footing or a final-year student looking to cement your legacy — uniXclub is where it all happens.</p>
          </div>
        </div>
      </section>
    </div>
  );
}