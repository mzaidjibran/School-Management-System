import { useState, useEffect } from "react";
import { normalizeRole } from "../../Api/Auth_Api.js";

const decodeToken = (token) => {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    return JSON.parse(atob(parts[1]));
  } catch {
    return null;
  }
};

const isTokenExpired = (token) => {
  if (!token) return true;
  const decoded = decodeToken(token);
  if (!decoded || !decoded.exp) return true;
  return decoded.exp * 1000 < Date.now();
};

const getStoredUser = () => {
  try {
    const u = localStorage.getItem("user");
    return u ? JSON.parse(u) : {};
  } catch {
    return {};
  }
};

const getAuthState = () => {
  const token = localStorage.getItem("accessToken");
  if (!token || isTokenExpired(token)) {
    if (token) {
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
    }
    return {
      token: null,
      userRole: null,
      userId: null,
      userName: null,
      userEmail: null,
      userImage: null,
      userObj: {},
    };
  }

  return {
    token,
    userRole: normalizeRole(localStorage.getItem("userRole")),
    userId: localStorage.getItem("userId"),
    userName: localStorage.getItem("userName"),
    userEmail: localStorage.getItem("userEmail"),
    userImage: localStorage.getItem("userImage"),
    userObj: getStoredUser(),
  };
};

export const useAuth = () => {
  const [authState, setAuthState] = useState(getAuthState);

  useEffect(() => {
    const handleChange = () => setAuthState(getAuthState());

    window.addEventListener("auth-changed", handleChange);
    window.addEventListener("storage", handleChange);

    return () => {
      window.removeEventListener("auth-changed", handleChange);
      window.removeEventListener("storage", handleChange);
    };
  }, []);

  useEffect(() => {
    const u = authState.userObj || {};
    const sName = u.schoolName || "";
    if (sName && sName.trim()) {
      document.title = `${sName.trim()} — EasySMS`;
    } else {
      document.title = "EasySMS — Smart School ERP";
    }
    const brandColor = u.schoolBrandColor || "#1a446c";
    document.documentElement.style.setProperty("--school-brand", brandColor);
  }, [authState]);

  const u = authState.userObj || {};

  return {
    isLoggedIn: !!authState.token,
    token: authState.token,
    userRole: authState.userRole,
    userId: authState.userId,
    userName: authState.userName,
    userEmail: authState.userEmail,
    userImage: authState.userImage,
    isAdmin: authState.userRole === "admin",
    isEmployee: authState.userRole === "employee",
    isTeacher: authState.userRole === "teacher",
    isStudent: authState.userRole === "student",
    isParent: authState.userRole === "parent",
    assignedPages: u.assignedPages || [],
    schoolName: u.schoolName || "",
    schoolLogo: u.schoolLogo || "",
    schoolAddress: u.schoolAddress || "",
    schoolPhone: u.schoolPhone || "",
    schoolEmail: u.schoolEmail || "",
    schoolStamp: u.schoolStamp || "",
    schoolBrandColor: u.schoolBrandColor || "#1a446c",
    siblingDiscountPercent:
      typeof u.siblingDiscountPercent === "number" ? u.siblingDiscountPercent : 10,
  };
};
