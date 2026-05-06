import { useState, useEffect, useCallback } from "react";
import {
  getDashboard,
  getStudents,
  deleteStudent,
  toggleStudent,
  addEvent,
  deleteEvent,
  getAdminClubs,
  adminLogout,
  getEventParticipants,
  updateParticipantStatus,
  updateParticipantAttendance,
  enableParticipantCertificate,
  downloadParticipantCertificate,
  exportEventParticipants,
  exportAttendanceCsv,
  sendEventReminders,
  getFeedback,
} from "../services/adminApi";
import { clubs as staticClubs } from "../data/clubs";
import "./AdminDashboard.css";

function RatingStars({ rating }) {
  return (
    <span className="ad-rating-stars" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} className={star <= rating ? "is-active" : ""}>★</span>
      ))}
    </span>
  );
}

function Confirm({ msg, onYes, onNo }) {
  return (
    <div className="ad-overlay">
      <div className="ad-confirm">
        <p>{msg}</p>
        <div className="ad-confirm-btns">
          <button className="ad-btn-danger" onClick={onYes}>Yes, delete</button>
          <button className="ad-btn-ghost" onClick={onNo}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

function AddEventModal({ clubs, onClose, onAdded }) {
  const [form, setForm] = useState({
    clubId: "",
    name: "",
    date: "",
    description: "",
    badge: "",
    type: "upcoming",
    venue: "",
    capacity: 60,
    registrationOpen: true,
    notifyMembers: true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.clubId || !form.name || !form.date) {
      return setError("Club, event name and date are required");
    }
    setLoading(true);
    setError("");
    try {
      await addEvent(form);
      onAdded();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ad-overlay" onClick={onClose}>
      <div className="ad-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ad-modal-header">
          <h3>Add New Event</h3>
          <button className="ad-modal-close" onClick={onClose}>x</button>
        </div>
        {error && <div className="ad-error">{error}</div>}
        <form onSubmit={submit} className="ad-modal-form">
          <div className="ad-field">
            <label>Club</label>
            <select value={form.clubId} onChange={(e) => set("clubId", e.target.value)} required>
              <option value="">Select club</option>
              {clubs.map((club) => <option key={club.id} value={club.id}>{club.name}</option>)}
            </select>
          </div>
          <div className="ad-field">
            <label>Event Type</label>
            <div className="ad-toggle-row">
              {["upcoming", "past"].map((type) => (
                <button
                  key={type}
                  type="button"
                  className={`ad-toggle-btn ${form.type === type ? "active" : ""}`}
                  onClick={() => set("type", type)}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
          <div className="ad-field">
            <label>Event Name</label>
            <input value={form.name} onChange={(e) => set("name", e.target.value)} required />
          </div>
          <div className="ad-field">
            <label>Date</label>
            <input value={form.date} onChange={(e) => set("date", e.target.value)} required />
          </div>
          <div className="ad-field">
            <label>Description</label>
            <textarea rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} />
          </div>
          <div className="ad-field">
            <label>Venue</label>
            <input value={form.venue} onChange={(e) => set("venue", e.target.value)} />
          </div>
          {form.type === "upcoming" && (
            <>
              <div className="ad-field">
                <label>Seat Capacity</label>
                <input type="number" min="1" value={form.capacity} onChange={(e) => set("capacity", e.target.value)} />
              </div>
              <div className="ad-field">
                <label>Badge</label>
                <input value={form.badge} onChange={(e) => set("badge", e.target.value)} />
              </div>
              <div className="ad-check-stack">
                <label className="ad-checkbox-row">
                  <input type="checkbox" checked={form.registrationOpen} onChange={(e) => set("registrationOpen", e.target.checked)} />
                  <span>Allow student registration</span>
                </label>
                <label className="ad-checkbox-row">
                  <input type="checkbox" checked={form.notifyMembers} onChange={(e) => set("notifyMembers", e.target.checked)} />
                  <span>Send event update email to registered students</span>
                </label>
              </div>
            </>
          )}
          <button type="submit" className="ad-btn-primary" disabled={loading}>
            {loading ? "Adding..." : "Add Event"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AdminDashboard({ admin, onLogout }) {
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [pagination, setPagination] = useState({});
  const [search, setSearch] = useState("");
  const [filterClub, setFilterClub] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [toast, setToast] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [participantLoading, setParticipantLoading] = useState(false);
  const [feedback, setFeedback] = useState({ clubFeedback: [], eventFeedback: [] });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const loadStats = useCallback(async () => {
    try {
      setStats(await getDashboard());
    } catch (error) {
      console.error(error);
    }
  }, []);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (filterClub) params.append("clubId", filterClub);
      params.append("page", page);
      params.append("limit", 15);
      const data = await getStudents(`?${params}`);
      setStudents(data.data);
      setPagination(data.pagination);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [search, filterClub, page]);

  const loadClubs = useCallback(async () => {
    try {
      const backendClubs = await getAdminClubs();
      const mergedClubs = backendClubs.map((club) => {
        const match = staticClubs.find((entry) => entry.id === club.id);
        return match ? { ...club, logo: match.logo, icon: match.icon, accent: match.accent } : club;
      });
      setClubs(mergedClubs);
    } catch (error) {
      console.error(error);
    }
  }, []);

  const loadFeedback = useCallback(async () => {
    try {
      setFeedback(await getFeedback());
    } catch (error) {
      console.error(error);
    }
  }, []);

  useEffect(() => {
    loadStats();
    loadClubs();
  }, [loadStats, loadClubs]);

  useEffect(() => {
    if (tab === "students") {
      loadStudents();
    }
    if (tab === "feedback") {
      loadFeedback();
    }
  }, [tab, loadStudents, loadFeedback]);

  const handleDelete = (id, name) => {
    setConfirm({
      msg: `Delete student "${name}"? This cannot be undone.`,
      onYes: async () => {
        setConfirm(null);
        await deleteStudent(id);
        showToast(`${name} deleted`);
        loadStudents();
        loadStats();
      },
      onNo: () => setConfirm(null),
    });
  };

  const handleToggle = async (id, name, current) => {
    await toggleStudent(id);
    showToast(`${name} ${current ? "deactivated" : "activated"}`);
    loadStudents();
    loadStats();
  };

  const handleDeleteEvent = (clubId, eventId, type, eventName) => {
    setConfirm({
      msg: `Delete event "${eventName}"?`,
      onYes: async () => {
        setConfirm(null);
        await deleteEvent(clubId, eventId, type);
        showToast("Event deleted");
        loadClubs();
        loadStats();
      },
      onNo: () => setConfirm(null),
    });
  };

  const handleLogout = () => {
    adminLogout();
    onLogout();
  };

  const openParticipants = async (clubId, eventId) => {
    setParticipantLoading(true);
    try {
      setSelectedEvent(await getEventParticipants(clubId, eventId));
    } catch (error) {
      showToast(error.message);
    } finally {
      setParticipantLoading(false);
    }
  };

  const handleParticipantStatus = async (participantId, status) => {
    if (!selectedEvent) return;
    await updateParticipantStatus(selectedEvent.clubId, selectedEvent.event._id, participantId, { status });
    showToast(`Participant ${status}`);
    await openParticipants(selectedEvent.clubId, selectedEvent.event._id);
    loadClubs();
    loadStats();
  };

  const handleExport = async (clubId, eventId, eventName) => {
    try {
      const blob = await exportEventParticipants(clubId, eventId);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${eventName.replace(/\s+/g, "-").toLowerCase()}-participants.csv`;
      link.click();
      window.URL.revokeObjectURL(url);
      showToast("Export downloaded");
    } catch (error) {
      showToast(error.message);
    }
  };

  const handleAttendanceExport = async (clubId, eventId, eventName) => {
    try {
      const blob = await exportAttendanceCsv(clubId, eventId);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${eventName.replace(/\s+/g, "-").toLowerCase()}-attendance.csv`;
      link.click();
      window.URL.revokeObjectURL(url);
      showToast("Attendance CSV downloaded");
    } catch (error) {
      showToast(error.message);
    }
  };

  const handleSendReminders = async (clubId, eventId) => {
    try {
      const response = await sendEventReminders(clubId, eventId);
      showToast(response.message || "Reminders sent");
      loadClubs();
      loadStats();
    } catch (error) {
      showToast(error.message);
    }
  };

  const handleAttendanceReview = async (participantId, attended) => {
    if (!selectedEvent) return;
    await updateParticipantAttendance(selectedEvent.clubId, selectedEvent.event._id, participantId, {
      attended,
      eventDate: selectedEvent.event.date,
    });
    showToast(attended ? "Attendance approved" : "Attendance marked absent");
    await openParticipants(selectedEvent.clubId, selectedEvent.event._id);
    loadClubs();
    loadStats();
  };

  const handleEnableCertificate = async (participantId) => {
    if (!selectedEvent) return;
    await enableParticipantCertificate(selectedEvent.clubId, selectedEvent.event._id, participantId);
    showToast("Certificate enabled");
    await openParticipants(selectedEvent.clubId, selectedEvent.event._id);
    loadClubs();
    loadStats();
  };

  const handleAdminCertificateDownload = async (participantId, studentName) => {
    if (!selectedEvent) return;
    try {
      const blob = await downloadParticipantCertificate(selectedEvent.clubId, selectedEvent.event._id, participantId);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${studentName.replace(/\s+/g, "-").toLowerCase()}-${selectedEvent.event.name.replace(/\s+/g, "-").toLowerCase()}-certificate.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
      showToast("Certificate downloaded");
      await openParticipants(selectedEvent.clubId, selectedEvent.event._id);
    } catch (error) {
      showToast(error.message);
    }
  };

  const participants = selectedEvent?.event?.registrations || [];
  const clubStats = clubs.map((club) => {
    const found = stats?.perClub?.find((entry) => entry._id === club.id);
    return { ...club, studentCount: found?.count || 0 };
  });
  const totalClubMembers = clubStats.reduce((sum, club) => sum + club.studentCount, 0) || 1;
  const approvedRatio = stats ? Math.min(100, Math.round(((stats.approvedParticipants || 0) / Math.max((stats.approvedParticipants || 0) + (stats.pendingParticipants || 0), 1)) * 100)) : 0;
  const trendMax = Math.max(...clubs.map((club) => (club.upcomingEvents?.length || 0) + (club.pastEvents?.length || 0)), 1);

  return (
    <div className="ad-wrap">
      <aside className="ad-sidebar">
        <div className="ad-sidebar-logo">
          <span className="ad-badge">uniX</span>
          <span className="ad-sidebar-label">Admin</span>
        </div>
        <nav className="ad-nav">
          {[
            { id: "overview", icon: "OV", label: "Overview" },
            { id: "students", icon: "ST", label: "Students" },
            { id: "events", icon: "EV", label: "Events" },
            { id: "feedback", icon: "FB", label: "Feedback" },
          ].map((item) => (
            <button
              key={item.id}
              className={`ad-nav-item ${tab === item.id ? "active" : ""}`}
              onClick={() => setTab(item.id)}
            >
              <span className="ad-nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="ad-sidebar-footer">
          <div className="ad-admin-info">
            <div className="ad-admin-avatar">{admin?.name?.[0] || "A"}</div>
            <div>
              <div className="ad-admin-name">{admin?.name || "Admin"}</div>
              <div className="ad-admin-role">Administrator</div>
            </div>
          </div>
          <button className="ad-logout" onClick={handleLogout}>Sign Out</button>
        </div>
      </aside>

      <main className="ad-main">
        {toast && <div className="ad-toast">{toast}</div>}

        {tab === "overview" && (
          <div className="ad-section">
            <div className="ad-page-header">
              <div>
                <h1 className="ad-page-title">Dashboard Overview</h1>
                <p className="ad-page-sub">Welcome back, {admin?.name}</p>
              </div>
            </div>
            {stats ? (
              <>
                <div className="ad-stats-grid">
                  {[
                    { label: "Total Students", value: stats.totalStudents, color: "var(--theme-accent-2)" },
                    { label: "Upcoming Events", value: stats.upcomingEvents || 0, color: "var(--theme-accent)" },
                    { label: "Approved Seats", value: stats.approvedParticipants || 0, color: "var(--theme-accent-3)" },
                    { label: "Pending Review", value: stats.pendingParticipants || 0, color: "var(--theme-accent-4)" },
                  ].map((item) => (
                    <div key={item.label} className="ad-stat-card">
                      <div className="ad-stat-num" style={{ color: item.color }}>{item.value}</div>
                      <div className="ad-stat-label">{item.label}</div>
                    </div>
                  ))}
                </div>

                <div className="ad-two-col">
                  <div className="ad-card">
                    <h3 className="ad-card-title">Members per Club</h3>
                    <div className="ad-club-bars">
                      {clubStats.map((club) => {
                        const count = club.studentCount;
                        const max = Math.max(...clubStats.map((entry) => entry.studentCount), 1);
                        return (
                          <div key={club.id} className="ad-bar-row">
                            <span className="ad-bar-label">{club.name}</span>
                            <div className="ad-bar-track">
                              <div className="ad-bar-fill" style={{ width: `${(count / max) * 100}%` }} />
                            </div>
                            <span className="ad-bar-count">{count}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="ad-card">
                    <h3 className="ad-card-title">Recent Registrations</h3>
                    <div className="ad-recent-list">
                      {stats.recent.map((student) => (
                        <div key={student._id} className="ad-recent-row">
                          <div className="ad-recent-avatar">{student.name.charAt(0).toUpperCase()}</div>
                          <div className="ad-recent-info">
                            <div className="ad-recent-name">{student.name}</div>
                            <div className="ad-recent-meta">{student.branch} | {student.clubId}</div>
                          </div>
                          <div className="ad-recent-id">{student.studentId}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="ad-analytics-grid">
                  <div className="ad-card">
                    <h3 className="ad-card-title">Club Share</h3>
                    <div
                      className="ad-donut"
                      style={{
                        background: `conic-gradient(
                          var(--theme-accent) 0deg ${Math.round((clubStats[0]?.studentCount || 0) / totalClubMembers * 360)}deg,
                          var(--theme-accent-2) ${Math.round((clubStats[0]?.studentCount || 0) / totalClubMembers * 360)}deg ${Math.round(((clubStats[0]?.studentCount || 0) + (clubStats[1]?.studentCount || 0)) / totalClubMembers * 360)}deg,
                          var(--theme-accent-3) ${Math.round(((clubStats[0]?.studentCount || 0) + (clubStats[1]?.studentCount || 0)) / totalClubMembers * 360)}deg 360deg
                        )`,
                      }}
                    >
                      <div className="ad-donut-center">
                        <strong>{stats.totalStudents}</strong>
                        <span>students</span>
                      </div>
                    </div>
                    <div className="ad-mini-legend">
                      {clubStats.slice(0, 3).map((club, index) => (
                        <div key={club.id} className="ad-mini-legend-row">
                          <span className={`ad-mini-dot ad-mini-dot--${index + 1}`} />
                          <span>{club.name}</span>
                          <strong>{club.studentCount}</strong>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="ad-card">
                    <h3 className="ad-card-title">Participation Funnel</h3>
                    <div className="ad-funnel-score">
                      <div className="ad-funnel-score-ring" style={{ "--progress": `${approvedRatio}%` }} />
                      <div>
                        <strong>{approvedRatio}%</strong>
                        <span>approval ratio</span>
                      </div>
                    </div>
                    <div className="ad-funnel-metrics">
                      <div><span>Approved</span><strong>{stats.approvedParticipants || 0}</strong></div>
                      <div><span>Pending</span><strong>{stats.pendingParticipants || 0}</strong></div>
                      <div><span>Events</span><strong>{stats.upcomingEvents || 0}</strong></div>
                    </div>
                  </div>

                  <div className="ad-card">
                    <h3 className="ad-card-title">Event Trend by Club</h3>
                    <div className="ad-trend-list">
                      {clubs.map((club) => {
                        const totalClubEvents = (club.upcomingEvents?.length || 0) + (club.pastEvents?.length || 0);
                        return (
                          <div key={club.id} className="ad-trend-row">
                            <span>{club.name}</span>
                            <div className="ad-trend-bar">
                              <div className="ad-trend-fill" style={{ width: `${(totalClubEvents / trendMax) * 100}%` }} />
                            </div>
                            <strong>{totalClubEvents}</strong>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="ad-loading">Loading stats...</div>
            )}
          </div>
        )}

        {tab === "students" && (
          <div className="ad-section">
            <div className="ad-page-header">
              <div>
                <h1 className="ad-page-title">Students</h1>
                <p className="ad-page-sub">{pagination.total || 0} total registered students</p>
              </div>
            </div>

            <div className="ad-filters">
              <input className="ad-search" placeholder="Search by name, email or student ID..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
              <select className="ad-filter-select" value={filterClub} onChange={(e) => { setFilterClub(e.target.value); setPage(1); }}>
                <option value="">All Clubs</option>
                {clubs.map((club) => <option key={club.id} value={club.id}>{club.name}</option>)}
              </select>
            </div>

            {loading ? (
              <div className="ad-loading">Loading students...</div>
            ) : (
              <>
                <div className="ad-table-wrap">
                  <table className="ad-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>ID</th>
                        <th>Club</th>
                        <th>Branch</th>
                        <th>Year</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.length === 0 ? (
                        <tr><td colSpan="7" className="ad-empty">No students found</td></tr>
                      ) : students.map((student) => (
                        <tr key={student._id} className={!student.isActive ? "ad-row-inactive" : ""}>
                          <td>
                            <div className="ad-student-cell">
                              <div className="ad-student-avatar">{student.name.charAt(0)}</div>
                              <div>
                                <div className="ad-student-name">{student.name}</div>
                                <div className="ad-student-email">{student.email}</div>
                              </div>
                            </div>
                          </td>
                          <td><code className="ad-code">{student.studentId}</code></td>
                          <td><span className="ad-club-tag">{student.clubId}</span></td>
                          <td>{student.branch}</td>
                          <td>{student.year}</td>
                          <td><span className={`ad-status ${student.isActive ? "active" : "inactive"}`}>{student.isActive ? "Active" : "Inactive"}</span></td>
                          <td>
                            <div className="ad-actions">
                              <button className={`ad-btn-sm ${student.isActive ? "ad-btn-warn" : "ad-btn-green"}`} onClick={() => handleToggle(student._id, student.name, student.isActive)}>
                                {student.isActive ? "Pause" : "Activate"}
                              </button>
                              <button className="ad-btn-sm ad-btn-red" onClick={() => handleDelete(student._id, student.name)}>
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {pagination.pages > 1 && (
                  <div className="ad-pagination">
                    <button className="ad-page-btn" disabled={page === 1} onClick={() => setPage((current) => current - 1)}>Prev</button>
                    <span className="ad-page-info">Page {page} of {pagination.pages}</span>
                    <button className="ad-page-btn" disabled={page === pagination.pages} onClick={() => setPage((current) => current + 1)}>Next</button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {tab === "events" && (
          <div className="ad-section">
            <div className="ad-page-header">
              <div>
                <h1 className="ad-page-title">Events</h1>
                <p className="ad-page-sub">Create events, review registrations, manage attendance, export reports, and enable certificates</p>
              </div>
              <button className="ad-btn-primary" onClick={() => setShowAddEvent(true)}>Add Event</button>
            </div>

            {clubs.map((club) => (
              <div key={club.id} className="ad-club-events">
                <div className="ad-club-events-header">
                  {club.logo ? (
                    <span className="ad-club-logo-shell">
                      <img src={club.logo} alt={club.name} className="ad-club-logo" />
                    </span>
                  ) : (
                    <span className="ad-club-icon">{club.icon || club.name.charAt(0)}</span>
                  )}
                  <h3>{club.name}</h3>
                  <span className="ad-club-full">{club.fullName}</span>
                </div>

                <div className="ad-events-section">
                  <div className="ad-events-type upcoming">Upcoming Events</div>
                  {club.upcomingEvents?.length === 0 ? (
                    <p className="ad-no-events">No upcoming events</p>
                  ) : club.upcomingEvents.map((event) => (
                    <div key={event._id} className="ad-event-row upcoming">
                      <div className="ad-event-info">
                        {event.badge && <span className="ad-event-badge">{event.badge}</span>}
                        <div className="ad-event-name">{event.name}</div>
                        <div className="ad-event-date">{event.date}</div>
                        <div className="ad-event-stats">
                          <span>{event.approvedCount || 0}/{event.capacity || 0} approved</span>
                          <span>{Math.max((event.registeredCount || 0) - (event.approvedCount || 0) - (event.rejectedCount || 0), 0)} pending</span>
                        </div>
                        {event.description && <div className="ad-event-desc">{event.description}</div>}
                      </div>
                      <div className="ad-actions ad-actions--event">
                        <button className="ad-btn-sm" onClick={() => openParticipants(club.id, event._id)}>Participants</button>
                        <button className="ad-btn-sm" onClick={() => handleAttendanceExport(club.id, event._id, event.name)}>Attendance CSV</button>
                        <button className="ad-btn-sm" onClick={() => handleSendReminders(club.id, event._id)}>Remind</button>
                        <button className="ad-btn-sm ad-btn-green" onClick={() => handleExport(club.id, event._id, event.name)}>Export</button>
                        <button className="ad-btn-sm ad-btn-red" onClick={() => handleDeleteEvent(club.id, event._id, "upcoming", event.name)}>Delete</button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="ad-events-section">
                  <div className="ad-events-type past">Past Events</div>
                  {club.pastEvents?.length === 0 ? (
                    <p className="ad-no-events">No past events</p>
                  ) : club.pastEvents.map((event) => (
                    <div key={event._id} className="ad-event-row past">
                      <div className="ad-event-info">
                        <div className="ad-event-name">{event.name}</div>
                        <div className="ad-event-date">{event.date}</div>
                        {event.description && <div className="ad-event-desc">{event.description}</div>}
                      </div>
                      <button className="ad-btn-sm ad-btn-red" onClick={() => handleDeleteEvent(club.id, event._id, "past", event.name)}>Delete</button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "feedback" && (
          <div className="ad-section">
            <div className="ad-page-header">
              <div>
                <h1 className="ad-page-title">Feedback</h1>
                <p className="ad-page-sub">Review student club feedback and event completion feedback for improvements</p>
              </div>
            </div>

            <div className="ad-two-col">
              <div className="ad-card">
                <h3 className="ad-card-title">Club Feedback</h3>
                <div className="ad-recent-list">
                  {feedback.clubFeedback.length === 0 ? (
                    <div className="ad-empty">No club feedback submitted yet.</div>
                  ) : feedback.clubFeedback.map((entry, index) => (
                    <div key={`${entry.studentId}-${entry.clubId}-${index}`} className="ad-feedback-card">
                      <div className="ad-feedback-head">
                        <strong>{entry.studentName}</strong>
                        <RatingStars rating={entry.rating} />
                      </div>
                      <div className="ad-student-email">{entry.studentId} | {entry.clubName}</div>
                      <p>{entry.message}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="ad-card">
                <h3 className="ad-card-title">Event Feedback</h3>
                <div className="ad-recent-list">
                  {feedback.eventFeedback.length === 0 ? (
                    <div className="ad-empty">No event feedback submitted yet.</div>
                  ) : feedback.eventFeedback.map((entry, index) => (
                    <div key={`${entry.studentId}-${entry.eventId}-${index}`} className="ad-feedback-card">
                      <div className="ad-feedback-head">
                        <strong>{entry.studentName}</strong>
                        <RatingStars rating={entry.rating} />
                      </div>
                      <div className="ad-student-email">{entry.studentId} | {entry.clubName}</div>
                      <div className="ad-student-email">{entry.eventName} | {entry.eventDate}</div>
                      <p>{entry.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {confirm && <Confirm {...confirm} />}
      {showAddEvent && (
        <AddEventModal
          clubs={clubs}
          onClose={() => setShowAddEvent(false)}
          onAdded={() => {
            loadClubs();
            loadStats();
            showToast("Event added successfully");
          }}
        />
      )}
      {selectedEvent && (
        <div className="ad-overlay" onClick={() => setSelectedEvent(null)}>
          <div className="ad-modal ad-modal--wide" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <div>
                <h3>{selectedEvent.event.name}</h3>
                <p className="ad-page-sub">{selectedEvent.clubName} | {selectedEvent.event.date}</p>
              </div>
              <button className="ad-modal-close" onClick={() => setSelectedEvent(null)}>x</button>
            </div>
            {participantLoading ? (
              <div className="ad-loading">Loading participants...</div>
            ) : participants.length === 0 ? (
              <div className="ad-empty">No participants yet for this event.</div>
            ) : (
              <div className="ad-participant-list">
                {participants.map((participant) => (
                  <div key={participant._id} className="ad-participant-card">
                    <div>
                      <div className="ad-student-name">{participant.name}</div>
                      <div className="ad-student-email">{participant.studentId} | {participant.email}</div>
                      <div className="ad-student-email">{participant.branch} | {participant.year}</div>
                      <div className="ad-student-email">
                        Attendance: {participant.attendance?.attended === true ? `Attended on ${participant.attendance?.eventDate || "submitted date missing"}` : participant.attendance?.attended === false ? `Marked absent on ${participant.attendance?.eventDate || "submitted date missing"}` : "Not submitted"}
                      </div>
                      {participant.feedback?.submittedAt && (
                        <div className="ad-student-email">
                          Event feedback: {" "}
                          {[1, 2, 3, 4, 5].map((star) => (star <= participant.feedback.rating ? "★" : "☆")).join("")}
                          {" | "}
                          {participant.feedback.message}
                        </div>
                      )}
                    </div>
                    <div className="ad-actions ad-actions--event">
                      <span className={`ad-status ${participant.status === "approved" ? "active" : participant.status === "rejected" ? "inactive" : ""}`}>{participant.status}</span>
                      <button className="ad-btn-sm ad-btn-green" onClick={() => handleParticipantStatus(participant._id, "approved")}>Approve</button>
                      <button className="ad-btn-sm ad-btn-red" onClick={() => handleParticipantStatus(participant._id, "rejected")}>Reject</button>
                      <button className="ad-btn-sm ad-btn-green" onClick={() => handleAttendanceReview(participant._id, true)}>Approve Attendance</button>
                      <button className="ad-btn-sm ad-btn-warn" onClick={() => handleAttendanceReview(participant._id, false)}>Mark Absent</button>
                      <button className="ad-btn-sm" onClick={() => handleEnableCertificate(participant._id)} disabled={!participant.attendance?.attended}>Allow Certificate</button>
                      <button className="ad-btn-sm" onClick={() => handleAdminCertificateDownload(participant._id, participant.name)} disabled={!participant.attendance?.attended}>Generate PDF</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
