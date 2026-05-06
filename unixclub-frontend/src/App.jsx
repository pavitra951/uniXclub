import { useState, useEffect } from "react";
import Navbar         from "./components/Navbar";
import Home           from "./pages/Home";
import Clubs          from "./pages/Clubs";
import ClubDetail     from "./pages/ClubDetail";
import About          from "./pages/About";
import AdminLogin     from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import StudentLogin   from "./pages/StudentLogin";
import UserProfile    from "./pages/UserProfile";
import { fetchClubs, fetchSummary, getMyProfile } from "./services/api";
import { clubs as staticClubs } from "./data/clubs";
import "./styles/global.css";
import "./styles/light-theme-final.css";

function ParticleField({ theme }) {
  const particles = Array.from({ length: 18 }, (_, index) => ({
    id: index,
    x: `${6 + (index * 5) % 88}%`,
    y: `${10 + (index * 9) % 78}%`,
    size: `${2 + (index % 4)}px`,
    delay: `${(index % 6) * 1.2}s`,
    duration: `${14 + (index % 5) * 4}s`,
  }));

  return (
    <div className={`particle-field particle-field--${theme}`} aria-hidden="true">
      {particles.map((particle) => (
        <span
          key={particle.id}
          className="particle-dot"
          style={{
            left: particle.x,
            top: particle.y,
            width: particle.size,
            height: particle.size,
            animationDelay: particle.delay,
            animationDuration: particle.duration,
          }}
        />
      ))}
    </div>
  );
}

export default function App() {
  const [page,    setPage]    = useState("home");
  const [clubId,  setClubId]  = useState(null);
  const [admin,   setAdmin]   = useState(null);
  const [student, setStudent] = useState(null);
  const [clubs,   setClubs]   = useState([]);
  const [summary, setSummary] = useState({ totalClubs: 0, totalMembers: 0, upcomingEvents: 0, approvedParticipants: 0 });
  const [theme,   setTheme]   = useState(() => localStorage.getItem("ux_theme") || "dark");
  const [pendingEvent, setPendingEvent] = useState({ clubId: null, eventId: null });

  const loadClubs = () => {
    fetchClubs()
      .then((backendClubs) => {
        const merged = backendClubs.map((bc) => {
          const match = staticClubs.find((sc) => sc.id === bc.id || sc.id === bc._id);
          return match
            ? { ...bc, logo: match.logo, icon: match.icon, accent: match.accent }
            : bc;
        });
        setClubs(merged);
      })
      .catch(err => console.error("Failed to load clubs:", err));
  };

  const loadSummary = () => {
    fetchSummary()
      .then(setSummary)
      .catch((err) => console.error("Failed to load summary:", err));
  };

  useEffect(() => {
    loadClubs();
    loadSummary();
  }, []);

  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    const requestedPage = search.get("page");
    const requestedClub = search.get("club");
    const requestedEvent = search.get("event");

    if (requestedPage === "student-login") {
      setPage("student-login");
    }
    if (requestedClub || requestedEvent) {
      setPendingEvent({ clubId: requestedClub, eventId: requestedEvent });
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("ux_theme", theme);
  }, [theme]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      loadClubs();
      loadSummary();
    }, 45000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const adminToken   = localStorage.getItem("ux_admin_token");
    const studentToken = localStorage.getItem("ux_token");
    const savedAdmin   = localStorage.getItem("ux_admin_data");
    const savedStudent = localStorage.getItem("ux_student");

    if (window.location.pathname === "/admin") {
      setPage("admin-login");
      return;
    }

    if (adminToken && savedAdmin) {
      setAdmin(JSON.parse(savedAdmin));
      setPage("admin-dashboard");
    } else if (studentToken) {
      if (savedStudent) {
        setStudent(JSON.parse(savedStudent));
      }
      getMyProfile()
        .then((profile) => {
          setStudent(profile);
          localStorage.setItem("ux_student", JSON.stringify(profile));
        })
        .catch(() => {
          localStorage.removeItem("ux_token");
          localStorage.removeItem("ux_student");
        });
    }
  }, []);

  const navigate = (p) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleThemeToggle = () => {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  };

  const selectClub = (id) => {
    setClubId(id);
    setPage("club-detail");
    window.scrollTo({ top: 0 });
  };

  const handleAdminLogin = (data) => {
    setAdmin(data);
    localStorage.setItem("ux_admin_data", JSON.stringify(data));
    setPage("admin-dashboard");
  };

  const handleAdminLogout = () => {
    setAdmin(null);
    localStorage.removeItem("ux_admin_token");
    localStorage.removeItem("ux_admin_data");
    setPage("home");
  };

  const handleStudentLogout = () => {
    setStudent(null);
    localStorage.removeItem("ux_token");
    localStorage.removeItem("ux_student");
    setPage("home");
  };

  const handleStudentLogin = (data) => {
    setStudent(data);
    localStorage.setItem("ux_student", JSON.stringify(data));
    setPage("profile");
  };

  const handleAdminLogoutWithRefresh = () => {
    handleAdminLogout();
    loadClubs();
  };

  const selectedClub = clubs.find((c) => c.id === clubId || c._id === clubId);
  const navPage      = page === "club-detail" ? "clubs" : page;

  if (page === "admin-login") {
    return <AdminLogin onLogin={handleAdminLogin} />;
  }

  if (page === "admin-dashboard") {
    return <AdminDashboard admin={admin} onLogout={handleAdminLogoutWithRefresh} />;
  }

  if (page === "profile") {
    return (
      <div className="page-shell">
        <UserProfile
          onLogout={handleStudentLogout}
          onNavigate={navigate}
          pendingEvent={pendingEvent}
          onEventHandled={() => {
            setPendingEvent({ clubId: null, eventId: null });
            loadClubs();
            loadSummary();
          }}
        />
      </div>
    );
  }

  if (page === "student-login") {
    return (
      <>
        <Navbar
          currentPage={page}
          onNavigate={navigate}
          student={student}
          onProfileClick={() => navigate("profile")}
          theme={theme}
          onThemeToggle={handleThemeToggle}
        />
        <div className="page-shell">
          <StudentLogin
            onLogin={handleStudentLogin}
            onNavigate={navigate}
            pendingEvent={pendingEvent}
          />
        </div>
      </>
    );
  }

  return (
    <>
      <ParticleField theme={theme} />
      <Navbar
        currentPage={navPage}
        onNavigate={navigate}
        student={student}
        onProfileClick={() => navigate("profile")}
        theme={theme}
        onThemeToggle={handleThemeToggle}
      />

      <div className="page-shell" key={page}>
        {page === "home" && (
          <Home
            theme={theme}
            onNavigate={navigate}
            onClubSelect={selectClub}
            clubs={clubs}
            summary={summary}
          />
        )}
        {page === "clubs" && (
          <Clubs onClubSelect={selectClub} clubs={clubs} />
        )}
        {page === "club-detail" && selectedClub && (
          <ClubDetail
            club={selectedClub}
            onBack={() => navigate("clubs")}
            onStudentLogin={handleStudentLogin}
          />
        )}
        {page === "about" && <About />}
      </div>
    </>
  );
}


