const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const req = async (endpoint, options = {}) => {
  const token = localStorage.getItem("ux_admin_token");
  const res   = await fetch(`${BASE}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.errors?.[0]?.msg || data.message || "Error");
  return data;
};

export const adminLogin  = async (email, password) => {
  const data = await req("/admin/login", {
    method: "POST", body: JSON.stringify({ email, password }),
  });
  if (data.data?.token) localStorage.setItem("ux_admin_token", data.data.token);
  return data.data;
};

export const adminLogout       = ()         => localStorage.removeItem("ux_admin_token");
export const getDashboard      = ()         => req("/admin/dashboard").then(d => d.data);
export const getStudents       = (params="") => req(`/admin/students${params}`);
export const deleteStudent     = (id)       => req(`/admin/students/${id}`, { method: "DELETE" });
export const toggleStudent     = (id)       => req(`/admin/students/${id}/toggle`, { method: "PUT" });
export const addEvent          = (data)     => req("/admin/events", { method: "POST", body: JSON.stringify(data) });
export const deleteEvent       = (clubId, eventId, type) =>
  req("/admin/events", { method: "DELETE", body: JSON.stringify({ clubId, eventId, type }) });
export const getAdminClubs     = ()         => req("/admin/clubs").then(d => d.data);
export const getEventParticipants = (clubId, eventId) =>
  req(`/admin/events/${clubId}/${eventId}/participants`).then((d) => d.data);
export const updateParticipantStatus = (clubId, eventId, participantId, payload) =>
  req(`/admin/events/${clubId}/${eventId}/participants/${participantId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
export const updateParticipantAttendance = (clubId, eventId, participantId, payload) =>
  req(`/admin/events/${clubId}/${eventId}/participants/${participantId}/attendance`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
export const enableParticipantCertificate = (clubId, eventId, participantId) =>
  req(`/admin/events/${clubId}/${eventId}/participants/${participantId}/certificate`, {
    method: "POST",
  });
export const downloadParticipantCertificate = async (clubId, eventId, participantId) => {
  const token = localStorage.getItem("ux_admin_token");
  const res = await fetch(`${BASE}/admin/events/${clubId}/${eventId}/participants/${participantId}/certificate`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.message || "Certificate download failed");
  }
  return res.blob();
};
export const exportEventParticipants = async (clubId, eventId) => {
  const token = localStorage.getItem("ux_admin_token");
  const res = await fetch(`${BASE}/admin/events/${clubId}/${eventId}/export`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.message || "Export failed");
  }
  return res.blob();
};
export const exportAttendanceCsv = async (clubId, eventId) => {
  const token = localStorage.getItem("ux_admin_token");
  const res = await fetch(`${BASE}/admin/events/${clubId}/${eventId}/attendance-export`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.message || "Attendance export failed");
  }
  return res.blob();
};
export const sendEventReminders = (clubId, eventId) =>
  req(`/admin/events/${clubId}/${eventId}/send-reminders`, { method: "POST" });
export const getFeedback = () => req("/admin/feedback").then((d) => d.data);

