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

export const getFamilies = async () => {
  const res = await fetch(`${API_BASE}/api/families`, {
    method: "GET",
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load families");
  return data.data;
};

export const linkFamily = async (payload) => {
  const res = await fetch(`${API_BASE}/api/families/link`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to link family");
  return data;
};

export const unlinkStudent = async (studentId) => {
  const res = await fetch(`${API_BASE}/api/families/unlink`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ studentId }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to unlink student");
  return data;
};

export const autoLinkMatches = async (discountPercent) => {
  const res = await fetch(`${API_BASE}/api/families/auto-link`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ discountPercent }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Auto-link failed");
  return data;
};

export const generateFamilyFees = async (familyCode, payload) => {
  const res = await fetch(
    `${API_BASE}/api/families/${encodeURIComponent(familyCode)}/generate-fees`,
    {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Fee generation failed");
  return data;
};

export const getFamilyChallan = async (familyCode, params = {}) => {
  const qs = new URLSearchParams();
  if (params.month) qs.set("month", params.month);
  if (params.year) qs.set("year", params.year);
  if (params.includePaid) qs.set("includePaid", "true");
  const res = await fetch(
    `${API_BASE}/api/families/${encodeURIComponent(familyCode)}/challan?${qs.toString()}`,
    {
      method: "GET",
      headers: authHeaders(),
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load family challan");
  return data.data;
};

export const collectFamilyFees = async (familyCode, payload) => {
  const res = await fetch(
    `${API_BASE}/api/families/${encodeURIComponent(familyCode)}/collect`,
    {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Fee collection failed");
  return data;
};
