const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

const authHeaders = () => {
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
  };
  const activeBranch = localStorage.getItem("activeBranch");
  const activeSection = localStorage.getItem("activeSection");
  if (activeBranch) headers["x-branch-id"] = activeBranch;
  if (activeSection && activeSection !== "all") headers["x-section"] = activeSection;
  return headers;
};

export const globalSearch = async (query, signal) => {
  const res = await fetch(
    `${API_BASE}/api/search?q=${encodeURIComponent(query)}`,
    {
      method: "GET",
      headers: authHeaders(),
      signal,
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Search failed");
  return data.data;
};

export const getStudentQuickSummary = async (studentId) => {
  const res = await fetch(`${API_BASE}/api/search/student-quick/${studentId}`, {
    method: "GET",
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to fetch student summary");
  return data.data;
};
