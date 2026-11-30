import { getHeaders } from "./Api_Helper.js";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

// ── HOMEWORK API ─────────────────────────────────────────────────────────────

export const createHomework = async (homeworkData) => {
  const res = await fetch(`${API_BASE}/api/homework`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(homeworkData),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to create homework");
  return data;
};

export const getTeacherHomework = async () => {
  const res = await fetch(`${API_BASE}/api/homework/teacher`, {
    headers: getHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to fetch teacher homework");
  return data.data || [];
};

export const getStudentHomework = async () => {
  const res = await fetch(`${API_BASE}/api/homework/student`, {
    headers: getHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to fetch student homework");
  return data.data || [];
};

export const getHomeworkByClass = async (classId) => {
  const res = await fetch(`${API_BASE}/api/homework/class/${classId}`, {
    headers: getHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to fetch class homework");
  return data.data || [];
};

export const deleteHomework = async (id) => {
  const res = await fetch(`${API_BASE}/api/homework/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to delete homework");
  return data;
};

// ── TEACHER DIARY API ────────────────────────────────────────────────────────

export const createDiaryEntry = async (entryData) => {
  const res = await fetch(`${API_BASE}/api/teacher-diary`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(entryData),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to save diary entry");
  return data;
};

export const getTeacherDiary = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  const res = await fetch(`${API_BASE}/api/teacher-diary?${query}`, {
    headers: getHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load teacher diary");
  return data.data || [];
};

export const getClassDiary = async (classId) => {
  const res = await fetch(`${API_BASE}/api/teacher-diary/class/${classId}`, {
    headers: getHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load class diary");
  return data.data || [];
};

export const deleteDiaryEntry = async (id) => {
  const res = await fetch(`${API_BASE}/api/teacher-diary/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to delete diary entry");
  return data;
};
