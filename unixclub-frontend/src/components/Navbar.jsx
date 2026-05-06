import { useState, useEffect, useRef } from "react";
import "./Navbar.css";
import unixClubLogo from "../images/clubs/unixclub.jpeg";

export default function Navbar({ currentPage, onNavigate, student, onProfileClick, theme, onThemeToggle }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoClicks, setLogoClicks] = useState(0);
  const [adminVisible, setAdminVisible] = useState(false);
  const [hintText, setHintText] = useState("");
  const logoClickTimer = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinks = [
    { label: "Home",  page: "home"  },
    { label: "Clubs", page: "clubs" },
    { label: "About", page: "about" },
  ];

  const nav = (p) => { onNavigate(p); setMenuOpen(false); };

  const handleLogoClick = () => {
    const next = logoClicks + 1;
    clearTimeout(logoClickTimer.current);

    if (next >= 3) {
      setAdminVisible(true);
      setLogoClicks(0);
      setHintText("");
    } else {
      setLogoClicks(next);
      setHintText(next === 1 ? "2 more…" : "1 more…");
      logoClickTimer.current = setTimeout(() => {
        setLogoClicks(0);
        setHintText("");
      }, 2000);
    }

    nav("home");
  };

  return (
    <nav className={`navbar ${scrolled ? "navbar--scrolled" : ""}`}>
      <div className="navbar__inner">

        {/* Logo */}
        <button className="navbar__logo" onClick={handleLogoClick} title="uniXclub">
          <span className="navbar__logo-mark">
            <span className="navbar__logo-ring" />
            <img src={unixClubLogo} alt="uniXclub" className="navbar__logo-image" />
          </span>
          <span className="logo-wordmark">
            <span className="logo-uni">uni</span>
            <span className="logo-x">X</span>
            <span className="logo-club">club</span>
          </span>
          {hintText && (
            <span className="logo-hint">{hintText}</span>
          )}
        </button>

        {/* Desktop links */}
        <div className={`navbar__links ${menuOpen ? "navbar__links--open" : ""}`}>
          {navLinks.map((l) => (
            <button
              key={l.page}
              className={`navbar__link ${currentPage === l.page ? "navbar__link--active" : ""}`}
              onClick={() => nav(l.page)}
            >
              {l.label}
            </button>
          ))}

          {/* Admin link — revealed by triple-clicking the logo */}
          {adminVisible && (
            <button
              className={`navbar__link navbar__link--admin ${currentPage === "admin-login" ? "navbar__link--active" : ""}`}
              onClick={() => nav("admin-login")}
            >
              ⚙ Admin
            </button>
          )}

          {/* Show profile button if student is logged in, else Member Login + Join */}
          {student ? (
            <button
              className="navbar__profile-btn"
              onClick={() => { onProfileClick(); setMenuOpen(false); }}
            >
              <span className="navbar__profile-avatar">
                {student.name?.charAt(0).toUpperCase() || "S"}
              </span>
              <span className="navbar__profile-name">{student.name?.split(" ")[0]}</span>
            </button>
          ) : (
            <>
              <button
                className={`navbar__link navbar__link--login ${currentPage === "student-login" ? "navbar__link--active" : ""}`}
                onClick={() => nav("student-login")}
              >
                Member Login
              </button>
              <button
                className="btn-primary navbar__cta"
                onClick={() => nav("clubs")}
              >
                Join a Club
              </button>
            </>
          )}
          <button
            className="navbar__theme"
            type="button"
            onClick={onThemeToggle}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            <span className="navbar__theme-glow" />
            <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
          </button>
        </div>

        {/* Hamburger */}
        <button
          className={`navbar__hamburger ${menuOpen ? "open" : ""}`}
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          <span /><span /><span />
        </button>
      </div>
    </nav>
  );
}
