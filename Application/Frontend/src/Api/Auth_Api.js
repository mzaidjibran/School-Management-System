const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

// ── Helpers ───────────────────────────────────────────────────────────────────
const decodeToken = (token) => {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    return JSON.parse(atob(parts[1]));
  } catch {
    return null;
  }
};

export const normalizeRole = (r) => {
  if (!r) return null;
  const lower = String(r).toLowerCase();
  if (lower === "admin" || lower === "administrator") return "admin";
  if (lower === "teacher") return "teacher";
  if (lower === "student") return "student";
  if (lower === "parent") return "parent";
  if (lower === "employee") return "employee";
  return "employee";
};

const notifyAuthChange = () => {
  window.dispatchEvent(new Event("auth-changed"));
};

const persistAuthSession = (authData) => {
  localStorage.setItem("accessToken", authData.accessToken);
  localStorage.setItem("refreshToken", authData.refreshToken);

  if (authData.user?.role) {
    localStorage.setItem("userRole", authData.user.role);
  }

  const decoded = decodeToken(authData.accessToken);
  if (decoded) {
    localStorage.setItem("userId", decoded.userId || decoded._id || decoded.id || "");
  }

  if (authData.user) {
    localStorage.setItem("user", JSON.stringify(authData.user));
    localStorage.setItem("userName", authData.user.Name || "");
    localStorage.setItem("userEmail", authData.user.email || "");
    localStorage.setItem("userImage", authData.user.image || "");
  }

  notifyAuthChange();
  return authData.user;
};

// ── Sign In ───────────────────────────────────────────────────────────────────
export const signIn = async (email, password, expectedRole) => {
  const payload = { email: email.trim().toLowerCase(), password };
  if (expectedRole && expectedRole !== "all") payload.expectedRole = expectedRole;
  const response = await fetch(`${API_BASE}/api/auth/signin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Login failed");

  return persistAuthSession(data.data);
};

// ── Parent / Guardian Sign In (13-digit ID Card / CNIC + Password) ────────────
export const parentSignIn = async (cnic, password) => {
  const response = await fetch(`${API_BASE}/api/auth/parent-signin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: String(cnic || "").trim(), password }),
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Parent login failed");

  return persistAuthSession(data.data);
};

// ── Log Out ───────────────────────────────────────────────────────────────────
export const logOut = async () => {
  const refreshToken = localStorage.getItem("refreshToken");

  try {
    if (refreshToken) {
      await fetch(`${API_BASE}/api/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
    }
  } catch {
    // Network error ho tab bhi cleanup karo
  } finally {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("userRole");
    localStorage.removeItem("userId");
    localStorage.removeItem("userName");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userImage");
    localStorage.removeItem("user");
    localStorage.removeItem("activeBranch");
    localStorage.removeItem("activeBranchName");
    localStorage.removeItem("activeSection");
    notifyAuthChange();
  }
};

// ── Refresh Access Token ──────────────────────────────────────────────────────
export const refreshAccessToken = async () => {
  const refreshToken = localStorage.getItem("refreshToken");
  const response = await fetch(`${API_BASE}/api/auth/refresh-token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error("Session expired");

  localStorage.setItem("accessToken",  data.data.accessToken);
  localStorage.setItem("refreshToken", data.data.refreshToken);

  const decoded = decodeToken(data.data.accessToken);
  if (decoded?.role) {
    localStorage.setItem("userRole", decoded.role);
  }

  notifyAuthChange();
  return data;
};

// ── Auth State Helpers ────────────────────────────────────────────────────────
export const isLoggedIn  = () => !!localStorage.getItem("accessToken");
export const getUserRole = () => localStorage.getItem("userRole") || null;
export const getUserId   = () => localStorage.getItem("userId")   || null;
export const isAdmin     = () => normalizeRole(getUserRole()) === "admin";

// ── Get My Profile ────────────────────────────────────────────────────────────
export const getMyProfile = async () => {
  const response = await fetch(`${API_BASE}/api/auth/me`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
    },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Failed to load profile");
  return data;
};

// ── Update My Profile ─────────────────────────────────────────────────────────
export const updateMyProfile = async (data) => {
  const isFormData = data instanceof FormData;
  const response = await fetch(`${API_BASE}/api/auth/me`, {
    method: "PUT",
    headers: isFormData
      ? { Authorization: `Bearer ${localStorage.getItem("accessToken")}` }
      : {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
        },
    body: isFormData ? data : JSON.stringify(data),
  });
  const responseData = await response.json();
  if (!response.ok) throw new Error(responseData.message || "Profile update failed");
  return responseData;
};

// ── Sign Up ───────────────────────────────────────────────────────────────────
export const signUp = async (userData) => {
  const isFormData = userData instanceof FormData;
  const response = await fetch(`${API_BASE}/api/auth/signup`, {
    method: "POST",
    headers: isFormData ? {} : { "Content-Type": "application/json" },
    body: isFormData ? userData : JSON.stringify(userData),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Signup failed");
  return data;
};

// ── Forgot Password ───────────────────────────────────────────────────────────
export const forgotPassword = async (email) => {
  const response = await fetch(`${API_BASE}/api/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Forgot password request failed");
  return data;
};

// ── Verify OTP ────────────────────────────────────────────────────────────────
export const verifyOtp = async (email, otp) => {
  const response = await fetch(`${API_BASE}/api/auth/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, otp }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "OTP verification failed");
  return data;
};

// ── Reset Password ────────────────────────────────────────────────────
export const resetPassword = async (resetToken, newPassword) => {
  const response = await fetch(`${API_BASE}/api/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ resetToken, newPassword }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Password reset failed");
  return data;
};

// ── Get All Principals (Admins) ───────────────────────────────────────────────
export const getPrincipals = async () => {
  const response = await fetch(`${API_BASE}/api/auth/principals`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Failed to load principals");
  return data.data;
};

// ── Update Principal (Admin) ──────────────────────────────────────────────────
export const updatePrincipal = async (id, principalData) => {
  const isFormData = principalData instanceof FormData;
  const response = await fetch(`${API_BASE}/api/auth/principals/${id}`, {
    method: "PUT",
    headers: isFormData ? {} : { "Content-Type": "application/json" },
    body: isFormData ? principalData : JSON.stringify(principalData),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Failed to update principal");
  return data.data;
};

// ── Delete Principal (Admin) ──────────────────────────────────────────────────
export const deletePrincipal = async (id) => {
  const response = await fetch(`${API_BASE}/api/auth/principals/${id}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Failed to delete principal");
  return data;
};

// ── Update School Settings ──────────────────────────────────────────────────
export const updateSchoolSettings = async (data) => {
  const isFormData = data instanceof FormData;
  const response = await fetch(`${API_BASE}/api/auth/school-settings`, {
    method: "PUT",
    headers: isFormData
      ? { Authorization: `Bearer ${localStorage.getItem("accessToken")}` }
      : {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
        },
    body: isFormData ? data : JSON.stringify(data),
  });
  const responseData = await response.json();
  if (!response.ok) throw new Error(responseData.message || "School settings update failed");
  return responseData;
};


// ── Get Current User (with latest school branding from DB) ───────────────────
export const getCurrentUser = async () => {
  const response = await fetch(`${API_BASE}/api/auth/me`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
    },
  });
  const responseData = await response.json();
  if (!response.ok) throw new Error(responseData.message || "Failed to fetch user");
  return responseData;
};
