const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const request = async (endpoint, options = {}) => {
  const token = localStorage.getItem("ux_token");
  const res = await fetch(`${BASE}${endpoint}`, {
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

export const fetchClubs = () => request("/clubs").then((d) => d.data);
export const fetchClub = (id) => request(`/clubs/${id}`).then((d) => d.data);
export const fetchSummary = () => request("/clubs/summary").then((d) => d.data);

export const registerStudent = async (form) => {
  const data = await request("/students/register", {
    method: "POST",
    body: JSON.stringify(form),
  });
  if (data.data?.token) {
    localStorage.setItem("ux_token", data.data.token);
    localStorage.setItem("ux_student", JSON.stringify(data.data));
  }
  return data.data;
};

export const loginStudent = async (studentId, password) => {
  const data = await request("/students/login", {
    method: "POST",
    body: JSON.stringify({ studentId, password }),
  });
  if (data.data?.token) {
    localStorage.setItem("ux_token", data.data.token);
    localStorage.setItem("ux_student", JSON.stringify(data.data));
  }
  return data.data;
};

export const requestPasswordResetOtp = (payload) =>
  request("/students/forgot-password/request", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const resetPasswordWithOtp = (payload) =>
  request("/students/forgot-password/reset", {
    method: "POST",
    body: JSON.stringify(payload),
  }).then((data) => {
    if (data.data?.token) {
      localStorage.setItem("ux_token", data.data.token);
      localStorage.setItem("ux_student", JSON.stringify(data.data));
    }
    return data.data;
  });

export const getMyProfile = () => request("/students/me").then((d) => d.data);
export const updateMyProfile = (payload) =>
  request("/students/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  }).then((data) => data.data);
export const getRecommendations = () => request("/students/recommendations").then((d) => d.data);
export const getMyRegistrations = () => request("/students/events/registrations").then((d) => d.data);

export const changePassword = (currentPassword, newPassword) =>
  request("/students/change-password", {
    method: "PUT",
    body: JSON.stringify({ currentPassword, newPassword }),
  });

export const toggleNotifications = (emailNotifications) =>
  request("/students/notifications", {
    method: "PUT",
    body: JSON.stringify({ emailNotifications }),
  });

export const registerForEvent = (clubId, eventId) =>
  request("/students/events/register", {
    method: "POST",
    body: JSON.stringify({ clubId, eventId }),
  }).then((data) => data.data);

export const submitAttendance = (clubId, eventId, payload) =>
  request(`/students/events/${clubId}/${eventId}/attendance`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const submitClubFeedback = (payload) =>
  request("/students/club-feedback", {
    method: "POST",
    body: JSON.stringify(payload),
  }).then((data) => data.data);

export const submitEventFeedback = (clubId, eventId, payload) =>
  request(`/students/events/${clubId}/${eventId}/feedback`, {
    method: "POST",
    body: JSON.stringify(payload),
  }).then((data) => data.data);

export const downloadCertificate = async (clubId, eventId) => {
  const token = localStorage.getItem("ux_token");
  const res = await fetch(`${BASE}/students/events/${clubId}/${eventId}/certificate`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.message || "Certificate download failed");
  }
  return res.blob();
};

export const logout = () => {
  localStorage.removeItem("ux_token");
  localStorage.removeItem("ux_student");
};
