import { useEffect, useMemo, useState } from "react";
import {
  getMyProfile,
  updateMyProfile,
  changePassword,
  toggleNotifications,
  logout,
  fetchClub,
  registerForEvent,
  getRecommendations,
  getMyRegistrations,
  submitAttendance,
  downloadCertificate,
  submitClubFeedback,
  submitEventFeedback,
} from "../services/api";
import "./UserProfile.css";

const toList = (value) =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const formatStatusCopy = (registration) => {
  if (!registration) return "Not registered yet";

  const parts = [];
  if (registration.status === "approved") {
    parts.push("Registered successfully");
  } else if (registration.status === "pending") {
    parts.push("Waiting for admin approval");
  } else if (registration.status === "rejected") {
    parts.push("Registration rejected");
  }

  if (registration.attendance?.attended === true) {
    parts.push("Successfully completed");
  } else if (registration.attendance?.attended === false) {
    parts.push("Marked absent");
  } else if (registration.status === "approved") {
    parts.push("Attendance form pending");
  }

  if (registration.certificateApprovedAt && registration.attendance?.attended) {
    parts.push("Certificate ready");
  }

  return parts.join(" | ");
};

const getRegistrationActionLabel = (registration) => {
  if (!registration) return null;
  if (registration.status === "pending") return "Waiting for approval";
  if (registration.status === "rejected") return "Registration rejected";
  if (registration.certificateApprovedAt && registration.attendance?.attended) return "Certificate unlocked";
  if (registration.attendance?.attended) return "Successfully completed";
  if (registration.status === "approved") return "Attendance form ready";
  return "Saved in profile";
};

function StarRating({ value, onChange, readOnly = false, size = "md" }) {
  return (
    <div className={`up-star-rating up-star-rating--${size} ${readOnly ? "is-readonly" : ""}`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={`up-star ${star <= value ? "is-active" : ""}`}
          onClick={() => !readOnly && onChange?.(star)}
          disabled={readOnly}
          aria-label={`${star} star`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export default function UserProfile({ onLogout, onNavigate, pendingEvent, onEventHandled }) {
  const [student, setStudent] = useState(null);
  const [club, setClub] = useState(null);
  const [tab, setTab] = useState("profile");
  const [eventsTab, setEventsTab] = useState("upcoming");
  const [pwdForm, setPwdForm] = useState({ current: "", next: "", confirm: "" });
  const [profileForm, setProfileForm] = useState({
    name: "",
    phone: "",
    branch: "",
    year: "",
    skills: "",
    interests: "",
    achievements: "",
    profilePhoto: "",
  });
  const [pwdError, setPwdError] = useState("");
  const [pwdSuccess, setPwdSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState("");
  const [eventActionId, setEventActionId] = useState("");
  const [recommendations, setRecommendations] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [attendanceEntry, setAttendanceEntry] = useState(null);
  const [attendanceForm, setAttendanceForm] = useState({ eventDate: "", attended: true, note: "" });
  const [clubFeedbackForm, setClubFeedbackForm] = useState({ rating: 5, message: "" });
  const [eventFeedbackEntry, setEventFeedbackEntry] = useState(null);
  const [eventFeedbackForm, setEventFeedbackForm] = useState({ rating: 5, message: "" });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const refreshClubAndRegistrations = async (clubId) => {
    const [clubData, registrationData] = await Promise.all([
      fetchClub(clubId),
      getMyRegistrations(),
    ]);
    setClub(clubData);
    setRegistrations(registrationData);
  };

  const loadDashboard = async () => {
    const profile = await getMyProfile();
    setStudent(profile);
    setProfileForm({
      name: profile.name || "",
      phone: profile.phone || "",
      branch: profile.branch || "",
      year: profile.year || "",
      skills: (profile.skills || []).join(", "),
      interests: (profile.interests || []).join(", "),
      achievements: (profile.achievements || []).join(", "),
      profilePhoto: profile.profilePhoto || "",
    });
    localStorage.setItem("ux_student", JSON.stringify(profile));

    const [clubData, recommendationData, registrationData] = await Promise.all([
      fetchClub(profile.clubId),
      getRecommendations(),
      getMyRegistrations(),
    ]);
    setClub(clubData);
    setRecommendations(recommendationData);
    setRegistrations(registrationData);
  };

  useEffect(() => {
    loadDashboard().catch(() => onLogout());
  }, []);

  useEffect(() => {
    if (pendingEvent?.eventId) {
      setTab("events");
      setEventsTab("upcoming");
    }
  }, [pendingEvent]);

  const registrationMap = useMemo(
    () => new Map(registrations.map((entry) => [String(entry.eventId), entry])),
    [registrations]
  );

  const savedCertificates = useMemo(
    () => registrations.filter((entry) => entry.certificateApprovedAt && entry.attendance?.attended),
    [registrations]
  );

  const clubFeedbackEntry = useMemo(
    () => student?.clubFeedback?.find((entry) => entry.clubId === club?.id) || null,
    [student, club]
  );

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdError("");
    setPwdSuccess("");
    if (pwdForm.next !== pwdForm.confirm) return setPwdError("New passwords do not match");
    if (pwdForm.next.length < 8) return setPwdError("Password must be at least 8 characters");
    setLoading(true);
    try {
      await changePassword(pwdForm.current, pwdForm.next);
      setPwdSuccess("Password changed successfully.");
      setPwdForm({ current: "", next: "", confirm: "" });
      showToast("Password changed");
      setStudent((prev) => ({ ...prev, mustChangePwd: false }));
    } catch (err) {
      setPwdError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleNotifToggle = async () => {
    try {
      await toggleNotifications(!student.emailNotifications);
      setStudent((current) => ({ ...current, emailNotifications: !current.emailNotifications }));
      showToast(`Notifications ${student.emailNotifications ? "disabled" : "enabled"}`);
    } catch {
      showToast("Failed to update notifications");
    }
  };

  const handleLogout = () => {
    logout();
    onLogout();
  };

  const handlePhotoChange = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setProfileForm((current) => ({ ...current, profilePhoto: reader.result }));
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const updated = await updateMyProfile({
        ...profileForm,
        skills: toList(profileForm.skills),
        interests: toList(profileForm.interests),
        achievements: toList(profileForm.achievements),
      });
      setStudent(updated);
      localStorage.setItem("ux_student", JSON.stringify(updated));
      setRecommendations(await getRecommendations());
      showToast("Profile updated. This same photo will be used on your certificate.");
    } catch (error) {
      showToast(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEventRegistration = async (event) => {
    if (!club?.id) return;
    setEventActionId(event._id);
    try {
      const result = await registerForEvent(club.id, event._id);
      await refreshClubAndRegistrations(club.id);
      showToast(result.status === "approved" ? "Registration saved successfully" : "Registration was saved, but the event is already full.");
      onEventHandled?.();
    } catch (error) {
      showToast(error.message);
    } finally {
      setEventActionId("");
    }
  };

  const openAttendanceForm = (registration) => {
    setAttendanceEntry(registration);
    setAttendanceForm({
      eventDate: registration.eventDate || "",
      attended: true,
      note: "",
    });
  };

  const handleAttendanceSubmit = async (e) => {
    e.preventDefault();
    if (!attendanceEntry) return;
    try {
      await submitAttendance(attendanceEntry.clubId, attendanceEntry.eventId, attendanceForm);
      await refreshClubAndRegistrations(attendanceEntry.clubId);
      showToast("Attendance submitted");
      setAttendanceEntry(null);
      onEventHandled?.();
    } catch (error) {
      showToast(error.message);
    }
  };

  const handleCertificateDownload = async (clubId, eventId, eventName) => {
    try {
      const blob = await downloadCertificate(clubId, eventId);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${eventName.replace(/\s+/g, "-").toLowerCase()}-certificate.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
      showToast("Certificate downloaded");
      await refreshClubAndRegistrations(clubId);
    } catch (error) {
      showToast(error.message);
    }
  };

  const handleClubFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!club?.id) return;
    try {
      const updatedStudent = await submitClubFeedback({
        clubId: club.id,
        rating: clubFeedbackForm.rating,
        message: clubFeedbackForm.message,
      });
      setStudent(updatedStudent);
      localStorage.setItem("ux_student", JSON.stringify(updatedStudent));
      showToast("Club feedback saved");
    } catch (error) {
      showToast(error.message);
    }
  };

  const openEventFeedback = (registration) => {
    setEventFeedbackEntry(registration);
    setEventFeedbackForm({
      rating: registration.feedback?.rating || 5,
      message: registration.feedback?.message || "",
    });
  };

  const handleEventFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!eventFeedbackEntry) return;
    try {
      await submitEventFeedback(eventFeedbackEntry.clubId, eventFeedbackEntry.eventId, {
        rating: eventFeedbackForm.rating,
        message: eventFeedbackForm.message,
      });
      await refreshClubAndRegistrations(eventFeedbackEntry.clubId);
      showToast("Event feedback saved");
      setEventFeedbackEntry(null);
    } catch (error) {
      showToast(error.message);
    }
  };

  if (!student) return <div className="up-loading">Loading your member space...</div>;

  const upcomingEvents = club?.upcomingEvents || [];
  const pastEvents = club?.pastEvents || [];
  const visibleUpcomingEvents = upcomingEvents.filter((event) => !registrationMap.has(String(event._id)));
  const participationScore = Math.min(96, 42 + (upcomingEvents.length * 8) + (student.isActive ? 14 : 0));
  const xpProgress = Math.min(100, 26 + (pastEvents.length * 12) + (upcomingEvents.length * 10));
  const nextRegistration = registrations.find((entry) => entry.status === "approved");

  return (
    <div className="up-wrap">
      <div className="up-bg">
        <div className="up-orb up-orb1" />
        <div className="up-orb up-orb2" />
      </div>

      {toast && <div className="up-toast">{toast}</div>}

      <div className="up-topbar">
        <button className="up-back" onClick={() => onNavigate("home")}>Back to uniXclub</button>
        <button className="up-logout-btn" onClick={handleLogout}>Sign Out</button>
      </div>

      <div className="up-container">
        <div className="up-hero-card">
          {student.profilePhoto ? (
            <img src={student.profilePhoto} alt={student.name} className="up-avatar-image" />
          ) : (
            <div className="up-avatar">{student.name.charAt(0).toUpperCase()}</div>
          )}
          <div className="up-hero-info">
            <div className="up-kicker">Member Dashboard</div>
            <h1 className="up-name">{student.name}</h1>
            <p className="up-email">{student.email}</p>
            <div className="up-tags">
              <span className="up-tag up-tag-cyan">{student.branch}</span>
              <span className="up-tag up-tag-purple">{student.year}</span>
              <span className="up-tag up-tag-mint">{club?.name || student.clubId?.toUpperCase()}</span>
              <span className={`up-tag ${student.isActive ? "up-tag-green" : "up-tag-red"}`}>
                {student.isActive ? "Active Member" : "Inactive"}
              </span>
            </div>
          </div>
          <div className="up-id-badge">
            <div className="up-id-label">Student ID</div>
            <div className="up-id-value">{student.studentId}</div>
          </div>
        </div>

        <div className="up-bento">
          <div className="up-bento-card up-bento-card--primary">
            <div className="up-bento-label">Participation Score</div>
            <div className="up-bento-value">{participationScore}</div>
            <p className="up-bento-copy">Your current club momentum based on activity, events, and membership status.</p>
          </div>
          <div className="up-bento-card">
            <div className="up-bento-label">XP Progress</div>
            <div className="up-progress"><div className="up-progress-bar" style={{ width: `${xpProgress}%` }} /></div>
            <div className="up-progress-meta"><span>{xpProgress}% to next level</span><span>Level 07</span></div>
          </div>
          <div className="up-bento-card">
            <div className="up-bento-label">Recommended Club</div>
            <div className="up-next-event">{recommendations[0]?.name || "Build your interests"}</div>
            <p className="up-next-date">{recommendations[0]?.tagline || "Add skills/interests to get better recommendations"}</p>
          </div>
          <div className="up-bento-card">
            <div className="up-bento-label">Next Approved Event</div>
            {nextRegistration ? (
              <>
                <div className="up-next-event">{nextRegistration.eventName}</div>
                <p className="up-next-date">{nextRegistration.eventDate}</p>
              </>
            ) : (
              <p className="up-next-date">No approved registrations yet.</p>
            )}
          </div>
        </div>

        <div className="up-tabs">
          {[
            { id: "profile", label: "Profile" },
            { id: "events", label: "Events" },
            { id: "rewards", label: "Recommendations" },
            { id: "security", label: "Security" },
            { id: "settings", label: "Settings" },
          ].map((item) => (
            <button key={item.id} className={`up-tab ${tab === item.id ? "active" : ""}`} onClick={() => setTab(item.id)}>
              {item.label}
            </button>
          ))}
        </div>

        {tab === "profile" && (
          <div className="up-content">
            <div className="up-section-title">Edit Profile</div>
            <form onSubmit={handleSaveProfile} className="up-form">
              <div className="up-photo-panel">
                {profileForm.profilePhoto ? (
                  <img src={profileForm.profilePhoto} alt="Profile preview" className="up-photo-preview" />
                ) : (
                  <div className="up-photo-preview up-photo-preview--placeholder">{student.name.charAt(0).toUpperCase()}</div>
                )}
                <label className="up-photo-upload">
                  <span>Upload Photo</span>
                  <input type="file" accept="image/*" onChange={(e) => handlePhotoChange(e.target.files?.[0])} />
                </label>
                <p className="up-setting-sub">This same profile photo will also appear on your certificate.</p>
              </div>

              <div className="up-edit-grid">
                {[
                  ["name", "Full Name"],
                  ["phone", "Phone"],
                  ["branch", "Branch"],
                  ["year", "Year"],
                ].map(([key, label]) => (
                  <div key={key} className="up-field">
                    <label>{label}</label>
                    <input value={profileForm[key]} onChange={(e) => setProfileForm((current) => ({ ...current, [key]: e.target.value }))} />
                  </div>
                ))}
                {[
                  ["skills", "Skills"],
                  ["interests", "Interests"],
                  ["achievements", "Achievements"],
                ].map(([key, label]) => (
                  <div key={key} className="up-field up-field--wide">
                    <label>{label}</label>
                    <input value={profileForm[key]} onChange={(e) => setProfileForm((current) => ({ ...current, [key]: e.target.value }))} placeholder="Separate items with commas" />
                  </div>
                ))}
              </div>
              <button type="submit" className="up-btn-primary" disabled={loading}>{loading ? "Saving..." : "Save Profile"}</button>
            </form>
          </div>
        )}

        {tab === "events" && (
          <div className="up-content">
            <div className="up-events-header">
              <div>
                <div className="up-section-title">Club Events</div>
                <p className="up-events-sub">{club?.fullName || "Your club"} updates, attendance, certificates, and feedback.</p>
              </div>
              <div className="up-events-tabs">
                <button className={`up-events-tab ${eventsTab === "upcoming" ? "active" : ""}`} onClick={() => setEventsTab("upcoming")}>Upcoming</button>
                <button className={`up-events-tab ${eventsTab === "past" ? "active" : ""}`} onClick={() => setEventsTab("past")}>Past</button>
              </div>
            </div>

            {!clubFeedbackEntry && (
              <div className="up-feedback-panel">
                <div>
                  <div className="up-section-title">Club Feedback</div>
                  <p className="up-setting-sub">Share feedback about your club experience after registration.</p>
                </div>
                <form className="up-form" onSubmit={handleClubFeedbackSubmit}>
                  <div className="up-feedback-grid">
                    <div className="up-field">
                      <label>Rating</label>
                      <StarRating
                        value={clubFeedbackForm.rating}
                        onChange={(rating) => setClubFeedbackForm((current) => ({ ...current, rating }))}
                      />
                    </div>
                    <div className="up-field up-field--wide">
                      <label>Your feedback</label>
                      <textarea rows={3} value={clubFeedbackForm.message} onChange={(e) => setClubFeedbackForm((current) => ({ ...current, message: e.target.value }))} placeholder="Tell the admin what is working well and what can improve." required />
                    </div>
                  </div>
                  <button className="up-btn-primary" type="submit">Save Club Feedback</button>
                </form>
              </div>
            )}

            <div className="up-events-list">
              {(eventsTab === "upcoming" ? visibleUpcomingEvents : pastEvents).length === 0 ? (
                <div className="up-events-empty">
                  {eventsTab === "upcoming"
                    ? "No new upcoming events right now. Registered events are already saved in your journey below."
                    : "No past events recorded yet."}
                </div>
              ) : (
                (eventsTab === "upcoming" ? visibleUpcomingEvents : pastEvents).map((event, index) => (
                  <div key={`${eventsTab}-${index}`} className={`up-event-card ${eventsTab === "upcoming" ? "up-event-card--upcoming" : ""}`}>
                    <div className="up-event-meta">
                      <span className="up-event-date">{event.date}</span>
                      {event.badge && <span className="up-event-badge">{event.badge}</span>}
                    </div>
                    <h3 className="up-event-name">{event.name}</h3>
                    <p className="up-event-desc">{event.description}</p>
                    <div className="up-event-actions">
                      <div className="up-event-capacity">
                        {`${event.approvedCount || 0}/${event.capacity || 0} seats filled`}
                      </div>
                      {eventsTab === "upcoming" && (
                        <button
                          className="up-event-register"
                          disabled={eventActionId === event._id || event.registrationOpen === false}
                          onClick={() => handleEventRegistration(event)}
                        >
                          {eventActionId === event._id ? "Saving..." : event.registrationOpen === false ? "Closed" : "Register"}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="up-registration-panel">
              <div className="up-section-title">My Event Journey</div>
              <div className="up-registration-list">
                {registrations.length === 0 ? (
                  <div className="up-events-empty">No event registrations yet.</div>
                ) : registrations.map((entry) => (
                  <div key={`${entry.clubId}-${entry.eventId}`} className="up-registration-card">
                    <div>
                      <strong>{entry.eventName}</strong>
                      <p>{entry.clubName} | {entry.eventDate}</p>
                      <p>{formatStatusCopy(entry)}</p>
                      <p>
                        {entry.attendance?.attended === true
                          ? `Successfully completed on ${entry.attendance.eventDate || entry.eventDate}`
                          : entry.attendance?.attended === false
                            ? `Marked absent for ${entry.attendance.eventDate || entry.eventDate}`
                            : "Registration saved in profile"}
                      </p>
                      <div className="up-inline-actions up-inline-actions--stack">
                        <span className="up-tag up-tag-green">Saved in profile</span>
                        {entry.status === "approved" && <span className="up-tag up-tag-cyan">Registered successfully</span>}
                        {entry.attendance?.attended && <span className="up-tag up-tag-purple">Successfully completed</span>}
                      </div>
                    </div>
                    <div className="up-inline-actions">
                      <span className={`up-tag ${entry.status === "approved" ? "up-tag-green" : entry.status === "rejected" ? "up-tag-red" : "up-tag-purple"}`}>{entry.status}</span>
                      {entry.status === "approved" && !entry.attendance && (
                        <button className="up-event-register" onClick={() => openAttendanceForm(entry)}>
                          Attendance Form
                        </button>
                      )}
                      {entry.certificateApprovedAt && entry.attendance?.attended && (
                        <button className="up-event-register" onClick={() => handleCertificateDownload(entry.clubId, entry.eventId, entry.eventName)}>
                          Generate PDF
                        </button>
                      )}
                      {entry.attendance?.attended && !entry.feedbackSubmitted && (
                        <button className="up-event-register up-event-register--secondary" onClick={() => openEventFeedback(entry)}>
                          Give Feedback
                        </button>
                      )}
                      {!entry.attendance?.attended && !entry.certificateApprovedAt && (
                        <button className="up-event-register up-event-register--secondary" type="button" disabled>
                          {getRegistrationActionLabel(entry)}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="up-registration-panel">
              <div className="up-section-title">Saved Certificates</div>
              <div className="up-registration-list">
                {savedCertificates.length === 0 ? (
                  <div className="up-events-empty">Completed event certificates will stay here for later use.</div>
                ) : savedCertificates.map((entry) => (
                  <div key={`certificate-${entry.clubId}-${entry.eventId}`} className="up-registration-card">
                    <div>
                      <strong>{entry.eventName}</strong>
                      <p>{entry.clubName} | {entry.eventDate}</p>
                      <p>Certificate approved and saved in your dashboard for future download.</p>
                    </div>
                    <button className="up-event-register" onClick={() => handleCertificateDownload(entry.clubId, entry.eventId, entry.eventName)}>
                      Download PDF
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "rewards" && (
          <div className="up-content">
            <div className="up-section-title">Recommendations & Growth</div>
            <div className="up-recommend-grid">
              {recommendations.map((item) => (
                <div key={item.id} className="up-recommend-card">
                  <div className="up-bento-label">Match Score {item.recommendationScore}</div>
                  <h3>{item.name}</h3>
                  <p>{item.tagline || item.description}</p>
                  <div className="up-badge-stack">
                    {(item.benefits || []).slice(0, 3).map((benefit) => <span key={benefit} className="up-badge-chip">{benefit}</span>)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "security" && (
          <div className="up-content">
            <div className="up-section-title">Change Password</div>
            {student.mustChangePwd && <div className="up-warning">You are using a temporary password. Please change it now.</div>}
            {pwdError && <div className="up-error">{pwdError}</div>}
            {pwdSuccess && <div className="up-success">{pwdSuccess}</div>}
            <form onSubmit={handleChangePassword} className="up-form">
              {[
                ["current", "Current Password", pwdForm.current],
                ["next", "New Password", pwdForm.next],
                ["confirm", "Confirm New Password", pwdForm.confirm],
              ].map(([key, label, value]) => (
                <div key={key} className="up-field">
                  <label>{label}</label>
                  <input type="password" value={value} onChange={(e) => setPwdForm((current) => ({ ...current, [key]: e.target.value }))} required />
                </div>
              ))}
              <button type="submit" className="up-btn-primary" disabled={loading}>{loading ? "Changing..." : "Change Password"}</button>
            </form>
          </div>
        )}

        {tab === "settings" && (
          <div className="up-content">
            <div className="up-section-title">Notification Settings</div>
            <div className="up-setting-row">
              <div>
                <div className="up-setting-label">Email Notifications</div>
                <div className="up-setting-sub">Receive club updates, event reminders, and approval alerts.</div>
              </div>
              <button className={`up-toggle ${student.emailNotifications ? "on" : "off"}`} onClick={handleNotifToggle}>
                <span className="up-toggle-knob" />
              </button>
            </div>
            <div className="up-setting-row">
              <div>
                <div className="up-setting-label">Certificate Photo</div>
                <div className="up-setting-sub">Your uploaded profile photo is used on generated certificates.</div>
              </div>
              <span className="up-setting-val">{student.profilePhoto ? "Enabled" : "Upload photo in profile"}</span>
            </div>
          </div>
        )}
      </div>

      {attendanceEntry && (
        <div className="up-qr-overlay" onClick={() => setAttendanceEntry(null)}>
          <div className="up-qr-modal" onClick={(e) => e.stopPropagation()}>
            <div className="up-section-title">Attendance Form</div>
            <form className="up-form" onSubmit={handleAttendanceSubmit}>
              <div className="up-field">
                <label>Event Date</label>
                <input value={attendanceForm.eventDate} onChange={(e) => setAttendanceForm((current) => ({ ...current, eventDate: e.target.value }))} required />
              </div>
              <div className="up-field">
                <label>Attendance Status</label>
                <div className="up-inline-actions">
                  <button type="button" className="up-event-register" onClick={() => setAttendanceForm((current) => ({ ...current, attended: true }))}>
                    {attendanceForm.attended ? "Attended Selected" : "Mark Attended"}
                  </button>
                  <button type="button" className="up-event-register" onClick={() => setAttendanceForm((current) => ({ ...current, attended: false }))}>
                    {!attendanceForm.attended ? "Absent Selected" : "Mark Absent"}
                  </button>
                </div>
              </div>
              <div className="up-field">
                <label>Note</label>
                <input value={attendanceForm.note} onChange={(e) => setAttendanceForm((current) => ({ ...current, note: e.target.value }))} placeholder="Optional note for the admin" />
              </div>
              <button className="up-btn-primary" type="submit">Submit Attendance</button>
            </form>
          </div>
        </div>
      )}

      {eventFeedbackEntry && (
        <div className="up-qr-overlay" onClick={() => setEventFeedbackEntry(null)}>
          <div className="up-qr-modal" onClick={(e) => e.stopPropagation()}>
            <div className="up-section-title">Event Feedback</div>
            <h3 className="up-event-name">{eventFeedbackEntry.eventName}</h3>
            <form className="up-form" onSubmit={handleEventFeedbackSubmit}>
              <div className="up-field">
                <label>Rating</label>
                <StarRating
                  value={eventFeedbackForm.rating}
                  onChange={(rating) => setEventFeedbackForm((current) => ({ ...current, rating }))}
                />
              </div>
              <div className="up-field">
                <label>Feedback</label>
                <textarea rows={4} value={eventFeedbackForm.message} onChange={(e) => setEventFeedbackForm((current) => ({ ...current, message: e.target.value }))} placeholder="Share what worked well and what should improve for this event." required />
              </div>
              <div className="up-inline-actions up-modal-actions">
                <button className="up-event-register up-event-register--secondary" type="button" onClick={() => setEventFeedbackEntry(null)}>
                  Cancel
                </button>
                <button className="up-btn-primary" type="submit">
                  Save Feedback
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
