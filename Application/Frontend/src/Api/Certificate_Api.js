import { getHeaders } from "./Api_Helper.js";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

export const generateCertificate = async (certificateData) => {
  const res = await fetch(`${API_BASE}/api/certificates`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(certificateData),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to generate certificate");
  return data;
};

export const getAllCertificates = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  const res = await fetch(`${API_BASE}/api/certificates?${query}`, {
    headers: getHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to fetch certificate register");
  return data.data || [];
};

export const getCertificateById = async (id) => {
  const res = await fetch(`${API_BASE}/api/certificates/${id}`, {
    headers: getHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load certificate");
  return data.data;
};

export const deleteCertificate = async (id) => {
  const res = await fetch(`${API_BASE}/api/certificates/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to delete certificate");
  return data;
};
