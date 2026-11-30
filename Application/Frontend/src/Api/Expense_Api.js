import { getHeaders } from "./Api_Helper.js";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

// ─── Get All Expenses (with search, category, preset, pagination) ──
export const getAllExpenses = async (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== "") {
      query.append(key, val);
    }
  });

  const url = `${API_BASE}/api/expenses${query.toString() ? `?${query.toString()}` : ""}`;
  const res = await fetch(url, {
    method: "GET",
    headers: getHeaders(),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || `Failed to fetch expenses: ${res.status}`);
  }
  return json;
};

// ─── Get Single Expense ───────────────────────────────────────────
export const getSingleExpense = async (id) => {
  const res = await fetch(`${API_BASE}/api/expenses/${id}`, {
    method: "GET",
    headers: getHeaders(),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || `Failed to fetch expense: ${res.status}`);
  }
  return json;
};

// ─── Create Expense ───────────────────────────────────────────────
export const createExpense = async (data) => {
  const res = await fetch(`${API_BASE}/api/expenses`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(data),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || `Failed to create expense: ${res.status}`);
  }
  return json;
};

// ─── Update Expense ───────────────────────────────────────────────
export const updateExpense = async (id, data) => {
  const res = await fetch(`${API_BASE}/api/expenses/${id}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(data),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || `Failed to update expense: ${res.status}`);
  }
  return json;
};

// ─── Delete Expense ───────────────────────────────────────────────
export const deleteExpense = async (id) => {
  const res = await fetch(`${API_BASE}/api/expenses/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || `Failed to delete expense: ${res.status}`);
  }
  return json;
};

// ─── Get Expense Analytics / Stats ────────────────────────────────
export const getExpenseStats = async () => {
  const res = await fetch(`${API_BASE}/api/expenses/stats`, {
    method: "GET",
    headers: getHeaders(),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || `Failed to fetch expense stats: ${res.status}`);
  }
  return json;
};
