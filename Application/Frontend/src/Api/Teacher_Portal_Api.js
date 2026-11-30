const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

const authHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("accessToken") || ""}`,
});

export const getTeacherDashboard = async () => {
  const res = await fetch(`${API_BASE}/api/teacher-portal/dashboard`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load teacher dashboard");
  return data.data;
};

export const getTeacherClasses = async () => {
  const res = await fetch(`${API_BASE}/api/teacher-portal/classes`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load assigned classes");
  return data.data;
};

export const getClassStudents = async (classId) => {
  const res = await fetch(`${API_BASE}/api/teacher-portal/classes/${classId}/students`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load students list");
  return data;
};

export const getAttendanceSheet = async (classId, date) => {
  const url = `${API_BASE}/api/teacher-portal/attendance/sheet?classId=${classId}${date ? `&date=${date}` : ""}`;
  const res = await fetch(url, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load attendance sheet");
  return data;
};

export const submitAttendanceSheet = async (payload) => {
  const res = await fetch(`${API_BASE}/api/teacher-portal/attendance/sheet`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to submit attendance");
  return data;
};

export const getTeacherAttendanceHistory = async () => {
  const res = await fetch(`${API_BASE}/api/teacher-portal/attendance/my-history`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load staff attendance history");
  return data;
};

export const getTeacherTimetable = async () => {
  const res = await fetch(`${API_BASE}/api/teacher-portal/timetable`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load teacher timetable");
  return data.schedule;
};

export const getTeacherExams = async () => {
  const res = await fetch(`${API_BASE}/api/teacher-portal/exams`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load exams");
  return data.data;
};

export const getExamMarksSheet = async (examId) => {
  const res = await fetch(`${API_BASE}/api/teacher-portal/marks?examId=${examId}`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load marks sheet");
  return data;
};

export const submitExamMarksSheet = async (payload) => {
  const res = await fetch(`${API_BASE}/api/teacher-portal/marks`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to submit marks");
  return data;
};

export const getTeacherSalarySlips = async () => {
  const res = await fetch(`${API_BASE}/api/teacher-portal/salary`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load salary slips");
  return data;
};

export const getTeacherNotices = async () => {
  const res = await fetch(`${API_BASE}/api/teacher-portal/notices`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load notices");
  return data.data;
};

export const getTeacherProfile = async () => {
  const res = await fetch(`${API_BASE}/api/teacher-portal/profile`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load profile");
  return data.data;
};

export const updateTeacherProfile = async (payload) => {
  const isFormData = typeof FormData !== "undefined" && payload instanceof FormData;
  const headers = {};
  const token = localStorage.getItem("accessToken");
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (!isFormData) headers["Content-Type"] = "application/json";

  const res = await fetch(`${API_BASE}/api/teacher-portal/profile`, {
    method: "PUT",
    headers,
    body: isFormData ? payload : JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to update profile");
  return data;
};

export const changeTeacherPassword = async (payload) => {
  const res = await fetch(`${API_BASE}/api/teacher-portal/change-password`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to change password");
  return data;
};
