const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

const authHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("accessToken") || ""}`,
});

export const getPortalDashboard = async () => {
  const res = await fetch(`${API_BASE}/api/student-portal/dashboard`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load student dashboard");
  return data.data;
};

export const getPortalAttendance = async () => {
  const res = await fetch(`${API_BASE}/api/student-portal/attendance`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load attendance records");
  return data.data;
};

export const getPortalTimetable = async () => {
  const res = await fetch(`${API_BASE}/api/student-portal/timetable`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load timetable");
  return data.data;
};

export const getPortalResults = async () => {
  const res = await fetch(`${API_BASE}/api/student-portal/results`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load exam results");
  return data.data;
};

export const getPortalFees = async () => {
  const res = await fetch(`${API_BASE}/api/student-portal/fees`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load fee records");
  return data.data;
};

export const getPortalNotices = async () => {
  const res = await fetch(`${API_BASE}/api/student-portal/notices`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load notices");
  return data.data;
};

export const changePortalPassword = async (currentPassword, newPassword) => {
  const res = await fetch(`${API_BASE}/api/student-portal/change-password`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to change password");
  return data;
};

export const getPortalBioData = async () => {
  const res = await fetch(`${API_BASE}/api/student-portal/biodata`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load bio-data");
  return data.data;
};

export const submitPortalBioData = async (formData) => {
  const token = localStorage.getItem("accessToken") || "";
  const res = await fetch(`${API_BASE}/api/student-portal/biodata`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to submit bio-data form");
  return data;
};

