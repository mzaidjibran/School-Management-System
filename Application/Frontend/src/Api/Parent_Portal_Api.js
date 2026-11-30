const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

const authHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("accessToken") || ""}`,
});

const requestJson = async (url, options = {}, fallbackError = "Request failed") => {
  const res = await fetch(url, options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || fallbackError);
  return data;
};

export const getParentOverview = async () => {
  const data = await requestJson(
    `${API_BASE}/api/parent-portal/overview`,
    { headers: authHeaders() },
    "Failed to load parent overview"
  );
  return data.data;
};

export const getParentAttendance = async (studentId = "") => {
  const qs = studentId ? `?studentId=${encodeURIComponent(studentId)}` : "";
  const data = await requestJson(
    `${API_BASE}/api/parent-portal/attendance${qs}`,
    { headers: authHeaders() },
    "Failed to load child attendance"
  );
  return data.data;
};

export const getParentHomework = async (studentId = "") => {
  const qs = studentId ? `?studentId=${encodeURIComponent(studentId)}` : "";
  const data = await requestJson(
    `${API_BASE}/api/parent-portal/homework${qs}`,
    { headers: authHeaders() },
    "Failed to load child homework and diary"
  );
  return data.data;
};

export const getParentResults = async (studentId = "") => {
  const qs = studentId ? `?studentId=${encodeURIComponent(studentId)}` : "";
  const data = await requestJson(
    `${API_BASE}/api/parent-portal/results${qs}`,
    { headers: authHeaders() },
    "Failed to load exam results"
  );
  return data.data;
};

export const getParentFees = async (studentId = "all") => {
  const qs = studentId ? `?studentId=${encodeURIComponent(studentId)}` : "";
  const data = await requestJson(
    `${API_BASE}/api/parent-portal/fees${qs}`,
    { headers: authHeaders() },
    "Failed to load fee vouchers"
  );
  return data.data;
};

export const getParentLeaves = async (studentId = "all") => {
  const qs = studentId ? `?studentId=${encodeURIComponent(studentId)}` : "";
  const data = await requestJson(
    `${API_BASE}/api/parent-portal/leaves${qs}`,
    { headers: authHeaders() },
    "Failed to load leave applications"
  );
  return data.data;
};

export const applyParentLeave = async (payload) => {
  return await requestJson(
    `${API_BASE}/api/parent-portal/leaves`,
    {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    },
    "Failed to submit leave application"
  );
};

export const getParentNotices = async () => {
  const data = await requestJson(
    `${API_BASE}/api/parent-portal/notices`,
    { headers: authHeaders() },
    "Failed to load school notices"
  );
  return data.data;
};

export const changeParentPortalPassword = async (currentPassword, newPassword) => {
  return await requestJson(
    `${API_BASE}/api/parent-portal/change-password`,
    {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify({ currentPassword, newPassword }),
    },
    "Failed to update password"
  );
};
