import { getHeaders } from "./Api_Helper.js";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

export const applyLeave = async (leaveData) => {
  const res = await fetch(`${API_BASE}/api/leaves/apply`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(leaveData),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to submit leave application");
  return data;
};

export const getMyLeaves = async () => {
  const res = await fetch(`${API_BASE}/api/leaves/my`, {
    headers: getHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to fetch leave records");
  return data.data || [];
};

export const getAllLeavesAdmin = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  const res = await fetch(`${API_BASE}/api/leaves/admin?${query}`, {
    headers: getHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to fetch leave applications");
  return data.data || [];
};

export const reviewLeaveStatus = async (id, payload) => {
  const res = await fetch(`${API_BASE}/api/leaves/review/${id}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to update leave decision");
  return data;
};
