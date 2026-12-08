import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  School,
  Loader2,
  Eye,
  EyeOff,
  X,
  ArrowRight,
  ShieldAlert,
  ShieldCheck,
  Pencil,
  Trash2,
  Camera,
  User,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  GraduationCap,
  BookOpen,
  Award,
  FileText,
  HelpCircle,
  Phone,
  Code2,
  Users,
  CreditCard,
} from "lucide-react";
import WhatsAppSimulatorModal from "../../components/modals/WhatsAppSimulatorModal.jsx";
import {
  forgotPassword,
  resetPassword,
  signIn,
  parentSignIn,
  verifyOtp,
  signUp,
  getPrincipals,
  updatePrincipal,
  deletePrincipal,
} from "../../Api/Auth_Api.js";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [activeRoleTab, setActiveRoleTab] = useState("all"); // "all" | "parent" | "student" | "teacher" | "admin"
  const navigate = useNavigate();

  // ── Forgot Password Modal State ─────────────────────────────────────────────
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState("email"); // "email" | "otp" | "reset"
  const [forgotForm, setForgotForm] = useState({
    email: "",
    otp: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [resetToken, setResetToken] = useState("");

  // ── Developer Access Portal State ───────────────────────────────────────────
  const [devAccessOpen, setDevAccessOpen] = useState(false);
  const [devVerified, setDevVerified] = useState(false);
  const [devLoginForm, setDevLoginForm] = useState({
    username: "",
    password: "",
  });
  const [editingPrincipalId, setEditingPrincipalId] = useState(null);
  const [principalImageFile, setPrincipalImageFile] = useState(null);
  const [principalImagePreview, setPrincipalImagePreview] = useState(null);
  const [principalForm, setPrincipalForm] = useState({
    Name: "",
    email: "",
    password: "",
    schoolName: "",
  });
  const [principalsList, setPrincipalsList] = useState([]);
  const [devLoading, setDevLoading] = useState(false);
  const [devMobileTab, setDevMobileTab] = useState("form"); // "form" | "list"
  const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);

  const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

  function handleDevLoginChange(e) {
    setDevLoginForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function handlePrincipalChange(e) {
    setPrincipalForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function loadPrincipals() {
    try {
      const res = await getPrincipals();
      const list = Array.isArray(res) ? res : res?.data || [];
      setPrincipalsList(list);
    } catch (err) {
      console.error("Failed to load principals:", err);
      setPrincipalsList([]);
    }
  }

  useEffect(() => {
    loadPrincipals();
  }, []);

  async function handleDevLoginSubmit(e) {
    e.preventDefault();
    if (
      devLoginForm.username === "nullsatcksloutions@gmail.com" &&
      devLoginForm.password === "Nullstack@nN"
    ) {
      setDevVerified(true);
      toast.success("Developer credentials verified!");
      await loadPrincipals();
    } else {
      toast.error("Invalid developer credentials!");
    }
  }

  function handleStartEditPrincipal(p) {
    setEditingPrincipalId(p._id);
    setPrincipalForm({
      Name: p.Name || "",
      email: p.email || "",
      password: "",
      schoolName: p.schoolName || "",
    });
    const imgUrl = p.profileImage || p.image || "";
    setPrincipalImagePreview(
      imgUrl ? (imgUrl.startsWith("http") ? imgUrl : `${API_BASE}${imgUrl}`) : null
    );
    setPrincipalImageFile(null);
    setDevMobileTab("form");
  }

  function handleCancelEditPrincipal() {
    setEditingPrincipalId(null);
    setPrincipalForm({ Name: "", email: "", password: "", schoolName: "" });
    setPrincipalImageFile(null);
    setPrincipalImagePreview(null);
  }

  async function handlePrincipalFormSubmit(e) {
    e.preventDefault();
    setDevLoading(true);
    try {
      const formData = new FormData();
      formData.append("Name", principalForm.Name);
      formData.append("email", principalForm.email);
      if (principalForm.schoolName) {
        formData.append("schoolName", principalForm.schoolName);
      }
      if (principalForm.password && principalForm.password.trim()) {
        formData.append("password", principalForm.password.trim());
      }
      if (principalImageFile) {
        formData.append("profileImage", principalImageFile);
      }

      if (editingPrincipalId) {
        await updatePrincipal(editingPrincipalId, formData);
        toast.success("Principal account updated successfully!");
        handleCancelEditPrincipal();
        await loadPrincipals();
      } else {
        await signUp(formData);
        toast.success("Principal user account created successfully!");
        handleCancelEditPrincipal();
        await loadPrincipals();
      }
    } catch (err) {
      toast.error(
        err.message ||
          (editingPrincipalId
            ? "Failed to update principal account"
            : "Failed to create principal account")
      );
    } finally {
      setDevLoading(false);
    }
  }

  function handleDeletePrincipal(id, name) {
    toast(
      (t) => (
        <div style={{ display: "flex", flexDirection: "column", gap: "8px", minWidth: "250px" }}>
          <div style={{ fontWeight: "700", color: "#0f172a", fontSize: "13px" }}>
            Delete Principal &ldquo;{name || "this account"}&rdquo;?
          </div>
          <div style={{ fontSize: "11px", color: "#e11d48", lineHeight: "1.4" }}>
            ⚠️ <strong>Warning:</strong> This will delete this principal and all records strictly belonging to this account. Other principals will NOT be affected.
          </div>
          <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end", marginTop: "4px" }}>
            <button
              type="button"
              onClick={() => toast.dismiss(t.id)}
              style={{
                padding: "4px 10px",
                background: "#f1f5f9",
                color: "#475569",
                border: "1px solid #cbd5e1",
                borderRadius: "5px",
                fontSize: "11px",
                fontWeight: "600",
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                toast.dismiss(t.id);
                setDevLoading(true);
                try {
                  await deletePrincipal(id);
                  toast.success("Principal account deleted successfully!");
                  if (editingPrincipalId === id) {
                    handleCancelEditPrincipal();
                  }
                  await loadPrincipals();
                } catch (err) {
                  toast.error(err.message || "Failed to delete principal");
                } finally {
                  setDevLoading(false);
                }
              }}
              style={{
                padding: "4px 10px",
                background: "#ef4444",
                color: "#ffffff",
                border: "none",
                borderRadius: "5px",
                fontSize: "11px",
                fontWeight: "600",
                cursor: "pointer",
              }}
            >
              Delete
            </button>
          </div>
        </div>
      ),
      {
        duration: 5000,
        position: "top-center",
        style: {
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.15)",
          padding: "12px 14px",
          borderRadius: "10px",
          maxWidth: "320px",
        },
      }
    );
  }

  function openDevAccess() {
    setDevLoginForm({ username: "", password: "" });
    handleCancelEditPrincipal();
    setDevVerified(false);
    setDevAccessOpen(true);
  }

  function closeDevAccess() {
    setDevAccessOpen(false);
    handleCancelEditPrincipal();
    setDevVerified(false);
  }

  const [loginError, setLoginError] = useState("");

  function handleChange(e) {
    if (loginError) setLoginError("");
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoginError("");
    setLoading(true);
    try {
      const rawIdentifier = String(form.email || "").trim();
      const digitsOnly = rawIdentifier.replace(/\D/g, "");
      const looksLikeCnic = !rawIdentifier.includes("@") && digitsOnly.length === 13;

      const result =
        activeRoleTab === "parent" || (activeRoleTab === "all" && looksLikeCnic)
          ? await parentSignIn(rawIdentifier, form.password)
          : await signIn(rawIdentifier, form.password, activeRoleTab);

      toast.success(`Welcome back, ${result.Name || "User"}!`);
      if (result.role === "parent") {
        navigate("/parent-portal");
      } else if (result.role === "student") {
        navigate("/student-portal");
      } else if (result.role === "teacher") {
        navigate("/teacher-portal");
      } else {
        navigate("/");
      }
    } catch (err) {
      const msg = err.message || "Login failed";
      setLoginError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  function openForgotPassword() {
    setForgotForm((prev) => ({ ...prev, email: form.email || prev.email }));
    setForgotStep("email");
    setResetToken("");
    setForgotOpen(true);
  }

  function closeForgotPassword() {
    setForgotOpen(false);
    setForgotStep("email");
    setResetToken("");
    setForgotForm({ email: "", otp: "", newPassword: "", confirmPassword: "" });
  }

  async function handleSendOtp(event) {
    event.preventDefault();
    if (!forgotForm.email.trim()) return toast.error("Please enter Email");
    try {
      const result = await forgotPassword(forgotForm.email.trim());
      toast.success(result.message || "OTP Sent!");
      setForgotStep("otp");
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleVerifyOtp(event) {
    event.preventDefault();
    if (!forgotForm.otp.trim()) return toast.error("Please Enter OTP");
    try {
      const result = await verifyOtp(
        forgotForm.email.trim(),
        forgotForm.otp.trim()
      );
      setResetToken(result.resetToken);
      toast.success(result.message || "OTP verified!");
      setForgotStep("reset");
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleResetPassword(event) {
    event.preventDefault();
    if (!forgotForm.newPassword.trim())
      return toast.error("Enter new password");
    if (forgotForm.newPassword !== forgotForm.confirmPassword)
      return toast.error("Passwords do not match!");
    try {
      const result = await resetPassword(
        resetToken,
        forgotForm.newPassword.trim()
      );
      toast.success(result.message || "Password reset successfully!");
      closeForgotPassword();
    } catch (err) {
      toast.error(err.message);
    }
  }

  const roleLabels = {
    all: "Parent, Student, Teacher & Admin",
    parent: "Parent / Guardian Portal (ID Card)",
    student: "Student Portal Access",
    teacher: "Teacher Portal Access",
    admin: "Principal / Admin Office",
  };

  const placeholderByRole = {
    all: "Email or Guardian ID Card (CNIC)",
    parent: "Guardian ID Card (CNIC)",
    student: "Registered Student Email Address",
    teacher: "Registered Teacher Email Address",
    admin: "Principal / Administrator Email",
  };

  return (
    <div className="dribbble-login-wrapper">
      {/* ── Main Canvas / Split Area ── */}
      <div className="dribbble-main-container">
        <div className="dribbble-content-grid">
          {/* ═══════════════ LEFT HERO SECTION ═══════════════ */}
          <div className="dribbble-hero-section">
            {/* Logo area */}
            <div className="dribbble-brand-header">
              <img
                src="/easysms-logo.svg"
                alt="EasySMS Logo"
                className="dribbble-logo-img"
              />
              <div className="flex flex-col">
                <span className="dribbble-brand-name">EasySMS</span>
                <span className="dribbble-brand-tag">Smart School ERP</span>
              </div>
            </div>

            {/* Motivational Quote */}
            <div className="dribbble-quote-wrap">
              <span className="dribbble-quote-mark">&ldquo;</span>
              <h1 className="dribbble-quote-title">
                A Building With Four Walls <br />
                <span className="dribbble-quote-highlight">And Tomorrow Inside.</span>
              </h1>
              <p className="dribbble-quote-desc">
                Integrated digital campus management for modern schools, faculties, and students.
              </p>
            </div>

            {/* 3D Isometric Educational Illustration */}
            <div className="dribbble-artwork-wrap">
              <svg
                viewBox="0 0 540 320"
                className="dribbble-hero-svg"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <linearGradient id="capGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#1e1b4b" />
                    <stop offset="50%" stopColor="#312e81" />
                    <stop offset="100%" stopColor="#1e293b" />
                  </linearGradient>
                  <linearGradient id="capTopGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#4338ca" />
                    <stop offset="100%" stopColor="#312e81" />
                  </linearGradient>
                  <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fbbf24" />
                    <stop offset="100%" stopColor="#d97706" />
                  </linearGradient>
                  <linearGradient id="parchmentGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#f1f5f9" />
                  </linearGradient>
                  <linearGradient id="book1Grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#4f46e5" />
                    <stop offset="100%" stopColor="#3730a3" />
                  </linearGradient>
                  <linearGradient id="book2Grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#0284c7" />
                    <stop offset="100%" stopColor="#0369a1" />
                  </linearGradient>
                  <radialGradient id="shadowGrad" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="rgba(30, 41, 59, 0.22)" />
                    <stop offset="100%" stopColor="rgba(30, 41, 59, 0)" />
                  </radialGradient>
                </defs>

                {/* Ground Shadow */}
                <ellipse cx="270" cy="275" rx="220" ry="24" fill="url(#shadowGrad)" />

                {/* ── Book Stack (Bottom Base) ── */}
                {/* Book 2 (Lower Blue Volume) */}
                <path d="M 80 255 L 230 255 L 260 270 L 110 270 Z" fill="url(#book2Grad)" opacity="0.9" />
                <path d="M 80 255 L 80 268 L 110 283 L 110 270 Z" fill="#0369a1" />
                <path d="M 110 283 L 260 283 L 260 270 L 110 270 Z" fill="#0284c7" />
                {/* Book 2 Pages */}
                <path d="M 230 257 L 258 271 L 258 281 L 230 267 Z" fill="#f8fafc" />

                {/* Book 1 (Upper Indigo Volume) */}
                <path d="M 105 235 L 245 235 L 275 250 L 135 250 Z" fill="url(#book1Grad)" />
                <path d="M 105 235 L 105 248 L 135 263 L 135 250 Z" fill="#312e81" />
                <path d="M 135 263 L 275 263 L 275 250 L 135 250 Z" fill="#4338ca" />
                {/* Book 1 Pages */}
                <path d="M 245 237 L 273 251 L 273 261 L 245 247 Z" fill="#f8fafc" />
                {/* Ribbon bookmark */}
                <path d="M 190 236 L 190 270 L 195 266 L 200 270 L 200 236 Z" fill="#ef4444" />

                {/* ── Graduation Mortarboard (Centerpiece) ── */}
                {/* Under cap skull piece */}
                <ellipse cx="275" cy="180" rx="46" ry="18" fill="url(#capGrad)" />
                <path d="M 229 180 Q 275 215 321 180 L 321 200 Q 275 235 229 200 Z" fill="#1e1b4b" />

                {/* Mortarboard Diamond Top */}
                <g transform="translate(0, -10)">
                  {/* Top diamond rim thickness */}
                  <polygon points="275,85 410,135 275,185 140,135" fill="#1e1b4b" />
                  <polygon points="275,80 410,130 275,180 140,130" fill="url(#capTopGrad)" />
                  {/* Subtle highlight sheen */}
                  <polygon points="275,80 342,105 275,130 208,105" fill="rgba(255,255,255,0.08)" />

                  {/* Center Golden Button */}
                  <ellipse cx="275" cy="130" rx="7" ry="4" fill="url(#goldGrad)" />

                  {/* Golden Tassel Ribbon hanging down */}
                  <path
                    d="M 275 130 Q 330 142 355 178"
                    stroke="url(#goldGrad)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    fill="none"
                  />
                  {/* Tassel fringe */}
                  <polygon points="352,176 363,184 358,212 346,210" fill="url(#goldGrad)" />
                  <circle cx="355" cy="180" r="3.5" fill="#b45309" />
                </g>

                {/* ── Rolled Parchment Diploma (Right Side) ── */}
                <g transform="translate(320, 190) rotate(-15)">
                  {/* Scroll Body */}
                  <rect x="0" y="0" width="135" height="42" rx="6" fill="url(#parchmentGrad)" stroke="#e2e8f0" strokeWidth="1" />
                  {/* Rolled ends */}
                  <ellipse cx="0" cy="21" rx="8" ry="21" fill="#e2e8f0" />
                  <ellipse cx="135" cy="21" rx="8" ry="21" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.8" />
                  {/* Red Silk Ribbon */}
                  <rect x="58" y="-1" width="18" height="44" rx="2" fill="#ef4444" />
                  {/* Gold Seal Badge */}
                  <circle cx="67" cy="21" r="11" fill="url(#goldGrad)" stroke="#b45309" strokeWidth="1.2" />
                  <path d="M 67 15 L 69 19 L 73 19 L 70 22 L 71 26 L 67 23 L 63 26 L 64 22 L 61 19 L 65 19 Z" fill="#78350f" />
                </g>

                {/* Floating sparkles */}
                <circle cx="120" cy="90" r="3" fill="#818cf8" opacity="0.6" />
                <circle cx="430" cy="80" r="2.5" fill="#fbbf24" opacity="0.7" />
                <circle cx="450" cy="240" r="3.5" fill="#38bdf8" opacity="0.5" />
              </svg>
            </div>
          </div>

          {/* ═══════════════ RIGHT FLOATING CARD SECTION ═══════════════ */}
          <div className="dribbble-login-col">
            <div className="dribbble-card">
              {/* Arched Top Canopy */}
              <div className="dribbble-canopy">
                <div className="dribbble-canopy-dots"></div>
                {/* Smooth Concave Curve Mask at Bottom */}
                <svg
                  className="dribbble-canopy-curve"
                  viewBox="0 0 400 40"
                  fill="none"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M 0 0 C 120 42 280 42 400 0 L 400 40 L 0 40 Z"
                    fill="#ffffff"
                  />
                </svg>
              </div>

              {/* Overlapping Elevated Circular Avatar */}
              <div className="dribbble-avatar-wrap">
                <div className="dribbble-avatar-circle">
                  {activeRoleTab === "parent" ? (
                    <Users size={26} className="text-indigo-600" />
                  ) : activeRoleTab === "student" ? (
                    <GraduationCap size={28} className="text-indigo-600" />
                  ) : activeRoleTab === "teacher" ? (
                    <BookOpen size={26} className="text-indigo-600" />
                  ) : activeRoleTab === "admin" ? (
                    <School size={26} className="text-indigo-600" />
                  ) : (
                    <img
                      src="/easysms-logo.svg"
                      alt="EasySMS"
                      className="w-12 h-12 rounded-full object-cover shadow-2xs"
                    />
                  )}
                </div>
              </div>

              {/* Role Title & Indicator */}
              <div className="dribbble-card-header text-center">
                <h2 className="dribbble-card-title">Portal Sign In</h2>
                <p className="dribbble-card-role-label">
                  {roleLabels[activeRoleTab]}
                </p>

                {/* Role Switcher Filter Pills */}
                <div className="dribbble-role-pills">
                  <button
                    type="button"
                    onClick={() => setActiveRoleTab("all")}
                    className={`dribbble-role-pill ${activeRoleTab === "all" ? "active" : ""}`}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRoleTab("parent")}
                    className={`dribbble-role-pill ${activeRoleTab === "parent" ? "active" : ""}`}
                  >
                    Parent
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRoleTab("student")}
                    className={`dribbble-role-pill ${activeRoleTab === "student" ? "active" : ""}`}
                  >
                    Student
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRoleTab("teacher")}
                    className={`dribbble-role-pill ${activeRoleTab === "teacher" ? "active" : ""}`}
                  >
                    Teacher
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRoleTab("admin")}
                    className={`dribbble-role-pill ${activeRoleTab === "admin" ? "active" : ""}`}
                  >
                    Admin
                  </button>
                </div>
              </div>

              {/* Form Area */}
              <form onSubmit={handleSubmit} className="dribbble-form">
                {/* Username / Email / Guardian Mobile or CNIC Underline Field */}
                <div className="dribbble-field-group">
                  <div className="dribbble-underline-input-wrap">
                    {activeRoleTab === "parent" ? (
                      <CreditCard size={18} className="dribbble-input-icon" />
                    ) : (
                      <Mail size={18} className="dribbble-input-icon" />
                    )}
                    <input
                      name="email"
                      type="text"
                      className="dribbble-underline-input"
                      placeholder={placeholderByRole[activeRoleTab]}
                      value={form.email}
                      onChange={handleChange}
                      required
                      autoFocus
                    />
                  </div>
                </div>

                {/* Password Underline Field */}
                <div className="dribbble-field-group">
                  <div className="dribbble-underline-input-wrap">
                    <Lock size={18} className="dribbble-input-icon" />
                    <input
                      name="password"
                      type={showPassword ? "text" : "password"}
                      className="dribbble-underline-input"
                      placeholder="Enter password"
                      value={form.password}
                      onChange={handleChange}
                      required
                    />
                    <button
                      type="button"
                      className="dribbble-pw-eye"
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex="-1"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {/* Options: Remember Me & Forgot Password */}
                <div className="dribbble-options-row">
                  <label className="dribbble-remember-label">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="dribbble-checkbox"
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    className="dribbble-forgot-link"
                    onClick={openForgotPassword}
                  >
                    Forgot Password?
                  </button>
                </div>

                {loginError && (
                  <div
                    role="alert"
                    className="mb-3 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium"
                  >
                    {loginError}
                  </div>
                )}

                {/* Sign In Primary Pill Button */}
                <button
                  type="submit"
                  className="dribbble-signin-btn"
                  disabled={loading}
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="animate-spin" size={17} />
                      Authenticating...
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2 font-bold tracking-wide">
                      Sign In <ArrowRight size={16} />
                    </span>
                  )}
                </button>
              </form>

              {/* Bottom Protruding Role Switcher Tab (Signature Dribbble Element) */}
              <div className="dribbble-card-bottom-tab">
                <button
                  type="button"
                  onClick={() => {
                    const next =
                      activeRoleTab === "all"
                        ? "parent"
                        : activeRoleTab === "parent"
                        ? "student"
                        : activeRoleTab === "student"
                        ? "teacher"
                        : activeRoleTab === "teacher"
                        ? "admin"
                        : "all";
                    setActiveRoleTab(next);
                  }}
                  className="dribbble-tab-pill-btn"
                >
                  <span>
                    {activeRoleTab === "parent"
                      ? "Login as a Student"
                      : activeRoleTab === "student"
                      ? "Login as a Teacher / Tutor"
                      : activeRoleTab === "teacher"
                      ? "Login as School Administrator"
                      : "Login as a Parent / Guardian"}
                  </span>
                </button>
              </div>

              {/* Subtle Developer Portal Trigger */}
              <div className="dribbble-dev-access-wrap">
                <button
                  type="button"
                  onClick={openDevAccess}
                  className="dribbble-dev-link"
                >
                  Developer Portal Access
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Bottom Dark Charcoal Footer Bar (Dribbble Signature Footer) ── */}
      <footer className="dribbble-footer-bar">
        <div className="dribbble-footer-inner">
          <div className="dribbble-footer-links">
            <button
              type="button"
              onClick={() => navigate("/terms-of-service")}
              className="dribbble-footer-link"
              title="Terms & Conditions"
            >
              <FileText size={13} className="dribbble-footer-icon" />
              <span>Terms &amp; Conditions</span>
            </button>
            <span className="dribbble-footer-dot">•</span>
            <button
              type="button"
              onClick={() => navigate("/privacy-policy")}
              className="dribbble-footer-link"
              title="Privacy Policy"
            >
              <ShieldCheck size={13} className="dribbble-footer-icon" />
              <span>Privacy Policy</span>
            </button>
            <span className="dribbble-footer-dot">•</span>
            <button
              type="button"
              onClick={() => navigate("/support")}
              className="dribbble-footer-link"
              title="Help & Support"
            >
              <HelpCircle size={13} className="dribbble-footer-icon" />
              <span>Help &amp; Support</span>
            </button>
            <span className="dribbble-footer-dot">•</span>
            <button
              type="button"
              onClick={() => navigate("/contact-us")}
              className="dribbble-footer-link"
              title="Contact Us"
            >
              <Phone size={13} className="dribbble-footer-icon" />
              <span>Contact Us</span>
            </button>
            <span className="dribbble-footer-dot">•</span>
            <button
              type="button"
              onClick={openDevAccess}
              className="dribbble-footer-link"
              title="Developer Access Console"
            >
              <Code2 size={13} className="dribbble-footer-icon" />
              <span>Developer Console</span>
            </button>
          </div>
          <div className="dribbble-footer-copy">
            &copy; {new Date().getFullYear()} EasySMS &bull; Powered by Nullstack Solutions
          </div>
        </div>
      </footer>

      {/* ═══════════════ MODALS PRESERVED ═══════════════ */}
      {/* ── Forgot Password Modal ── */}
      {forgotOpen && (
        <div className="pos-modal-backdrop">
          <div className="pos-modal-card">
            <div className="pos-modal-header">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Lock size={15} />
                </div>
                <h5 className="pos-modal-title">Reset Password</h5>
              </div>
              <button
                type="button"
                className="pos-modal-close"
                onClick={closeForgotPassword}
              >
                <X size={15} />
              </button>
            </div>

            {forgotStep === "email" && (
              <form onSubmit={handleSendOtp} className="pos-form">
                <p className="pos-modal-desc">
                  Enter your registered email address to receive a 6-digit OTP code.
                </p>
                <div className="pos-field-group">
                  <label className="pos-field-label">Email Address</label>
                  <div className="pos-input-wrapper">
                    <Mail className="pos-field-icon" size={15} />
                    <input
                      type="email"
                      className="pos-input"
                      value={forgotForm.email}
                      onChange={(e) =>
                        setForgotForm((prev) => ({
                          ...prev,
                          email: e.target.value,
                        }))
                      }
                      placeholder="user@school.com"
                      required
                      autoFocus
                    />
                  </div>
                </div>
                <div className="pos-modal-actions">
                  <button type="submit" className="pos-btn-primary">
                    Send OTP
                  </button>
                  <button
                    type="button"
                    className="pos-btn-secondary"
                    onClick={closeForgotPassword}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {forgotStep === "otp" && (
              <form onSubmit={handleVerifyOtp} className="pos-form">
                <p className="pos-modal-desc">
                  Enter the 6-digit verification code sent to{" "}
                  <strong>{forgotForm.email}</strong>.
                </p>
                <div className="pos-field-group">
                  <label className="pos-field-label">6-Digit OTP</label>
                  <input
                    type="text"
                    maxLength={6}
                    className="pos-input pos-otp-input"
                    value={forgotForm.otp}
                    onChange={(e) =>
                      setForgotForm((prev) => ({
                        ...prev,
                        otp: e.target.value,
                      }))
                    }
                    placeholder="123456"
                    required
                    autoFocus
                  />
                </div>
                <div className="pos-modal-actions">
                  <button type="submit" className="pos-btn-primary">
                    Verify Code
                  </button>
                  <button
                    type="button"
                    className="pos-btn-secondary"
                    onClick={() => setForgotStep("email")}
                  >
                    Back
                  </button>
                </div>
              </form>
            )}

            {forgotStep === "reset" && (
              <form onSubmit={handleResetPassword} className="pos-form">
                <p className="pos-modal-desc">
                  Enter your new password below to update your account.
                </p>
                <div className="pos-field-group">
                  <label className="pos-field-label">New Password</label>
                  <input
                    type="password"
                    className="pos-input"
                    value={forgotForm.newPassword}
                    onChange={(e) =>
                      setForgotForm((prev) => ({
                        ...prev,
                        newPassword: e.target.value,
                      }))
                    }
                    placeholder="Enter new password"
                    required
                    autoFocus
                  />
                </div>
                <div className="pos-field-group">
                  <label className="pos-field-label">Confirm Password</label>
                  <input
                    type="password"
                    className="pos-input"
                    value={forgotForm.confirmPassword}
                    onChange={(e) =>
                      setForgotForm((prev) => ({
                        ...prev,
                        confirmPassword: e.target.value,
                      }))
                    }
                    placeholder="Confirm new password"
                    required
                  />
                </div>
                <div className="pos-modal-actions">
                  <button type="submit" className="pos-btn-primary">
                    Update Password
                  </button>
                  <button
                    type="button"
                    className="pos-btn-secondary"
                    onClick={closeForgotPassword}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ── Developer Access Modal ── */}
      {devAccessOpen && (
        <div className="pos-modal-backdrop">
          <div
            className={`pos-modal-card ${
              devVerified ? "pos-dev-modal-wide" : ""
            }`}
          >
            <div className="pos-modal-header">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
                  DEV
                </div>
                <h5 className="pos-modal-title">
                  {devVerified ? "Developer Portal Console" : "Developer Verification"}
                </h5>
              </div>
              <div className="flex items-center gap-2">
                {devVerified && (
                  <button
                    type="button"
                    onClick={() => setWhatsappModalOpen(true)}
                    className="px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    title="Open WhatsApp Webhook Simulator"
                  >
                    <MessageSquare size={13} className="text-emerald-600" />
                    <span className="hidden sm:inline">WhatsApp Simulator</span>
                    <span className="sm:hidden">WA Simulator</span>
                  </button>
                )}
                <button
                  type="button"
                  className="pos-modal-close"
                  onClick={closeDevAccess}
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {!devVerified ? (
              /* Verification Form */
              <form onSubmit={handleDevLoginSubmit} className="pos-form">
                <p className="pos-modal-desc">
                  Authentication is restricted. Enter authorized master credentials to configure institution accounts.
                </p>
                <div className="pos-field-group">
                  <label className="pos-field-label">Developer Username</label>
                  <div className="pos-input-wrapper">
                    <Mail className="pos-field-icon" size={15} />
                    <input
                      name="username"
                      type="text"
                      className="pos-input"
                      value={devLoginForm.username}
                      onChange={handleDevLoginChange}
                      placeholder="developer@domain.com"
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <div className="pos-field-group">
                  <label className="pos-field-label">Developer Password</label>
                  <div className="pos-input-wrapper">
                    <Lock className="pos-field-icon" size={15} />
                    <input
                      name="password"
                      type="password"
                      className="pos-input"
                      value={devLoginForm.password}
                      onChange={handleDevLoginChange}
                      placeholder="••••••••••••"
                      required
                    />
                  </div>
                </div>

                <div className="pos-modal-actions">
                  <button type="submit" className="pos-btn-primary">
                    Verify Access
                  </button>
                  <button
                    type="button"
                    className="pos-btn-secondary"
                    onClick={closeDevAccess}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              /* Developer Dashboard Dual-Column Console */
              <div className="space-y-3">
                {/* Mobile Tab Segmented Switcher (Visible on < 680px screens) */}
                <div className="sm:hidden flex p-1 bg-slate-100 rounded-xl gap-1">
                  <button
                    type="button"
                    onClick={() => setDevMobileTab("form")}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition text-center cursor-pointer ${
                      devMobileTab === "form"
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    {editingPrincipalId ? "✏️ Edit" : "➕ Register"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDevMobileTab("list")}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition text-center cursor-pointer ${
                      devMobileTab === "list"
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    Institutions ({principalsList.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setWhatsappModalOpen(true)}
                    className="py-1.5 px-2 text-xs font-bold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 transition text-center cursor-pointer flex items-center justify-center gap-1 shrink-0"
                    title="Open WhatsApp Simulator"
                  >
                    <MessageSquare size={12} className="text-emerald-600" />
                    <span>WA Test</span>
                  </button>
                </div>

                {/* Developer WhatsApp Simulator Banner */}
                <div className="flex items-center justify-between p-3 bg-gradient-to-r from-emerald-50 to-teal-50/70 border border-emerald-200/90 rounded-xl">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                      <MessageSquare size={16} />
                    </div>
                    <div className="min-w-0">
                      <h6 className="text-xs font-bold text-emerald-950 truncate">
                        WhatsApp Webhook Simulator
                      </h6>
                      <p className="text-[11px] text-emerald-700 hidden sm:block truncate">
                        Test webhook verification GET &amp; simulated parent POST payloads
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setWhatsappModalOpen(true);
                    }}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-2xs transition flex items-center gap-1.5 cursor-pointer shrink-0 ml-2"
                  >
                    <MessageSquare size={13} />
                    <span>Open Simulator</span>
                  </button>
                </div>

                <div className="pos-dev-console-grid">
                  {/* Left Column: Create or Edit Principal */}
                  <div className={`pos-dev-form-col ${devMobileTab !== "form" ? "hidden sm:block" : ""}`}>
                  <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-100">
                    <h6 className="pos-col-title">
                      {editingPrincipalId ? "Edit Principal Account" : "Register Principal Account"}
                    </h6>
                    {editingPrincipalId && (
                      <button
                        type="button"
                        className="text-xs text-red-600 font-bold hover:underline"
                        onClick={handleCancelEditPrincipal}
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  <form onSubmit={handlePrincipalFormSubmit} className="pos-form">
                    {/* Principal Profile Photo Upload */}
                    <div className="flex flex-col items-center gap-1.5 mb-2">
                      <div className="pos-principal-photo-circle">
                        {principalImagePreview ? (
                          <img
                            src={principalImagePreview}
                            alt="Principal Preview"
                            className="w-full h-full object-cover rounded-full"
                          />
                        ) : (
                          <User size={26} className="text-slate-400" />
                        )}
                        <label
                          htmlFor="principal-img-upload"
                          className="pos-photo-badge"
                          title="Upload Principal Photo"
                        >
                          <Camera size={12} />
                          <input
                            id="principal-img-upload"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files[0];
                              if (file) {
                                setPrincipalImageFile(file);
                                setPrincipalImagePreview(
                                  URL.createObjectURL(file)
                                );
                              }
                            }}
                          />
                        </label>
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {editingPrincipalId ? "Change Photo" : "Upload Photo"}
                      </span>
                    </div>

                    <div className="pos-field-group">
                      <label className="pos-field-label">Principal Name</label>
                      <input
                        name="Name"
                        type="text"
                        className="pos-input"
                        value={principalForm.Name}
                        onChange={handlePrincipalChange}
                        placeholder="e.g. Dr. Muhammad Ali"
                        required
                        autoFocus
                      />
                    </div>

                    <div className="pos-field-group">
                      <label className="pos-field-label">School / Institution Name</label>
                      <input
                        name="schoolName"
                        type="text"
                        className="pos-input"
                        value={principalForm.schoolName}
                        onChange={handlePrincipalChange}
                        placeholder="e.g. Allied School Town Campus"
                      />
                    </div>

                    <div className="pos-field-group">
                      <label className="pos-field-label">Principal Email Address</label>
                      <input
                        name="email"
                        type="email"
                        className="pos-input"
                        value={principalForm.email}
                        onChange={handlePrincipalChange}
                        placeholder="principal@school.com"
                        required
                      />
                    </div>

                    <div className="pos-field-group">
                      <label className="pos-field-label">
                        {editingPrincipalId ? "New Password (leave blank to keep current)" : "Principal Password"}
                      </label>
                      <input
                        name="password"
                        type="password"
                        className="pos-input"
                        value={principalForm.password}
                        onChange={handlePrincipalChange}
                        placeholder={editingPrincipalId ? "••••••••••••" : "Create password"}
                        required={!editingPrincipalId}
                      />
                    </div>

                    <div className="pos-modal-actions pt-2">
                      <button
                        type="submit"
                        className="pos-btn-primary"
                        disabled={devLoading}
                      >
                        {devLoading ? (
                          <span className="flex items-center justify-center gap-1.5">
                            <Loader2 className="animate-spin" size={14} />
                            Saving...
                          </span>
                        ) : editingPrincipalId ? (
                          "Update Principal Account"
                        ) : (
                          "Register Principal Account"
                        )}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Right Column: Registered Schools List */}
                <div className={`pos-dev-list-col ${devMobileTab !== "list" ? "hidden sm:block" : ""}`}>
                  <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-100">
                    <h6 className="pos-col-title">
                      Institutions ({principalsList.length})
                    </h6>
                    <span className="text-[10px] text-slate-400 font-medium">
                      Multi-Tenant Schools
                    </span>
                  </div>

                  <div className="pos-principals-scroll">
                    {principalsList.length === 0 ? (
                      <div className="text-center py-8 text-xs text-slate-400">
                        No registered schools yet. Use the form to register your first principal.
                      </div>
                    ) : (
                      principalsList.map((p) => {
                        const img = p.profileImage || p.image;
                        const avatar = img
                          ? img.startsWith("http")
                            ? img
                            : `${API_BASE}${img}`
                          : null;
                        const initial = (p.Name || p.schoolName || "P")[0].toUpperCase();

                        return (
                          <div
                            key={p._id}
                            className={`pos-principal-item ${
                              editingPrincipalId === p._id ? "pos-principal-item-active" : ""
                            }`}
                          >
                            <div className="pos-item-avatar">
                              {avatar ? (
                                <img
                                  src={avatar}
                                  alt={p.Name}
                                  className="w-full h-full object-cover rounded-full"
                                />
                              ) : (
                                <span>{initial}</span>
                              )}
                            </div>
                            <div className="pos-item-info">
                              <div className="pos-item-name">{p.Name || "Unnamed Principal"}</div>
                              <div className="pos-item-school">{p.schoolName || "School Not Set"}</div>
                              <div className="pos-item-email">{p.email}</div>
                            </div>
                            <div className="pos-item-actions">
                              <button
                                type="button"
                                className="pos-icon-btn pos-icon-edit"
                                title="Edit"
                                onClick={() => handleStartEditPrincipal(p)}
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                type="button"
                                className="pos-icon-btn pos-icon-del"
                                title="Delete"
                                onClick={() => handleDeletePrincipal(p._id, p.Name)}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* WhatsApp Simulator Modal (Developer Testing Tool) */}
      {whatsappModalOpen && (
        <WhatsAppSimulatorModal
          isOpen={whatsappModalOpen}
          onClose={() => setWhatsappModalOpen(false)}
        />
      )}

      {/* ═══════════════ DRIBBBLE LOGIN STYLES ═══════════════ */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700&display=swap');

        /* ── Base Wrapper ── */
        .dribbble-login-wrapper {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          background: radial-gradient(circle at 10% 15%, #eef2ff 0%, #f8fafc 45%, #f1f5f9 100%);
          font-family: 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          position: relative;
          overflow-x: hidden;
        }

        .dribbble-main-container {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          max-width: 1240px;
          margin: 0 auto;
          padding: 2.5rem 1.5rem;
        }

        .dribbble-content-grid {
          display: grid;
          grid-template-columns: 1.15fr 0.85fr;
          gap: 3.5rem;
          align-items: center;
          width: 100%;
        }

        /* ── Left Hero Section ── */
        .dribbble-hero-section {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
          padding-right: 1.5rem;
        }

        .dribbble-brand-header {
          display: flex;
          align-items: center;
          gap: 0.85rem;
        }

        .dribbble-logo-img {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          display: block;
          object-fit: cover;
          box-shadow: 0 8px 18px -4px rgba(15, 23, 42, 0.45);
          transition: transform 0.2s ease;
        }

        .dribbble-logo-img:hover {
          transform: scale(1.05);
        }

        .dribbble-brand-name {
          font-size: 1.45rem;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -0.02em;
          line-height: 1.1;
        }

        .dribbble-brand-tag {
          font-size: 0.7rem;
          font-weight: 700;
          color: #4f46e5;
          text-transform: uppercase;
          letter-spacing: 0.08em;
        }

        .dribbble-quote-wrap {
          position: relative;
          padding-left: 1.25rem;
          border-left: 3px solid #6366f1;
        }

        .dribbble-quote-mark {
          position: absolute;
          top: -1.75rem;
          left: -0.4rem;
          font-size: 4rem;
          color: rgba(99, 102, 241, 0.2);
          font-family: Georgia, serif;
          line-height: 1;
          pointer-events: none;
        }

        .dribbble-quote-title {
          font-size: 2.35rem;
          font-weight: 800;
          color: #0f172a;
          line-height: 1.22;
          letter-spacing: -0.025em;
        }

        .dribbble-quote-highlight {
          color: #4f46e5;
          display: inline-block;
        }

        .dribbble-quote-desc {
          margin-top: 0.65rem;
          font-size: 0.9rem;
          color: #64748b;
          font-weight: 500;
          line-height: 1.5;
        }

        .dribbble-artwork-wrap {
          width: 100%;
          max-width: 520px;
          margin-top: 0.5rem;
        }

        .dribbble-hero-svg {
          width: 100%;
          height: auto;
          filter: drop-shadow(0 15px 30px rgba(15, 23, 42, 0.08));
        }

        /* ── Right Floating Card ── */
        .dribbble-login-col {
          display: flex;
          justify-content: center;
        }

        .dribbble-card {
          width: 100%;
          max-width: 410px;
          background: #ffffff;
          border-radius: 28px;
          box-shadow: 0 25px 60px -15px rgba(15, 23, 42, 0.12), 0 0 1px 1px rgba(15, 23, 42, 0.05);
          position: relative;
          padding-bottom: 2.25rem;
          animation: cardSlideUp 0.4s ease-out;
        }

        @keyframes cardSlideUp {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* Arched Canopy */
        .dribbble-canopy {
          height: 115px;
          background: linear-gradient(135deg, #4f46e5 0%, #4338ca 50%, #3b82f6 100%);
          border-radius: 28px 28px 0 0;
          position: relative;
          overflow: hidden;
        }

        .dribbble-canopy-dots {
          position: absolute;
          inset: 0;
          background-image: radial-gradient(rgba(255, 255, 255, 0.22) 1.2px, transparent 1.2px);
          background-size: 14px 14px;
          opacity: 0.7;
        }

        .dribbble-canopy-curve {
          position: absolute;
          bottom: -1px;
          left: 0;
          width: 100%;
          height: 38px;
        }

        /* Overlapping Avatar */
        .dribbble-avatar-wrap {
          display: flex;
          justify-content: center;
          position: relative;
          z-index: 10;
          margin-top: -38px;
        }

        .dribbble-avatar-circle {
          width: 74px;
          height: 74px;
          border-radius: 50%;
          background: #ffffff;
          border: 3px solid #eef2ff;
          box-shadow: 0 10px 24px -4px rgba(79, 70, 229, 0.25);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        /* Card Header & Role Selection */
        .dribbble-card-header {
          padding: 0.65rem 1.75rem 0.25rem 1.75rem;
        }

        .dribbble-card-title {
          font-size: 1.25rem;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -0.015em;
        }

        .dribbble-card-role-label {
          font-size: 0.75rem;
          color: #6366f1;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin-top: 0.15rem;
        }

        .dribbble-role-pills {
          display: flex;
          background: #f1f5f9;
          border-radius: 12px;
          padding: 3px;
          gap: 3px;
          margin-top: 0.85rem;
        }

        .dribbble-role-pill {
          flex: 1;
          border: none;
          background: transparent;
          font-size: 0.7rem;
          font-weight: 700;
          color: #64748b;
          padding: 0.35rem 0.2rem;
          border-radius: 9px;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .dribbble-role-pill:hover {
          color: #0f172a;
        }

        .dribbble-role-pill.active {
          background: #ffffff;
          color: #4f46e5;
          box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
        }

        /* Form Area */
        .dribbble-form {
          padding: 1.15rem 1.75rem 0.5rem 1.75rem;
          display: flex;
          flex-direction: column;
          gap: 1.15rem;
        }

        .dribbble-field-group {
          display: flex;
          flex-direction: column;
        }

        /* Underline Input Style */
        .dribbble-underline-input-wrap {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.45rem 0.25rem;
          border-bottom: 2px solid #e2e8f0;
          transition: border-color 0.2s ease;
        }

        .dribbble-underline-input-wrap:focus-within {
          border-bottom-color: #4f46e5;
        }

        .dribbble-input-icon {
          color: #4f46e5;
          flex-shrink: 0;
        }

        .dribbble-underline-input {
          flex: 1;
          border: none;
          outline: none;
          background: transparent;
          font-size: 0.85rem;
          font-weight: 600;
          color: #0f172a;
        }

        .dribbble-underline-input::placeholder {
          color: #94a3b8;
          font-weight: 400;
          font-size: 0.82rem;
        }

        .dribbble-pw-eye {
          border: none;
          background: transparent;
          color: #94a3b8;
          cursor: pointer;
          padding: 2px;
          display: flex;
          align-items: center;
        }

        .dribbble-pw-eye:hover {
          color: #4f46e5;
        }

        /* Options Row */
        .dribbble-options-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 0.78rem;
          margin-top: -0.25rem;
        }

        .dribbble-remember-label {
          display: flex;
          align-items: center;
          gap: 0.45rem;
          color: #64748b;
          font-weight: 500;
          cursor: pointer;
        }

        .dribbble-checkbox {
          accent-color: #4f46e5;
          width: 14px;
          height: 14px;
          cursor: pointer;
        }

        .dribbble-forgot-link {
          border: none;
          background: transparent;
          color: #4f46e5;
          font-weight: 700;
          cursor: pointer;
          font-size: 0.78rem;
          transition: color 0.15s ease;
        }

        .dribbble-forgot-link:hover {
          color: #3730a3;
          text-decoration: underline;
        }

        /* Sign In Button */
        .dribbble-signin-btn {
          width: 100%;
          border: none;
          background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%);
          color: #ffffff;
          font-size: 0.88rem;
          font-weight: 700;
          padding: 0.8rem 1.5rem;
          border-radius: 9999px;
          cursor: pointer;
          box-shadow: 0 10px 22px -4px rgba(79, 70, 229, 0.45);
          transition: all 0.2s ease;
          margin-top: 0.4rem;
        }

        .dribbble-signin-btn:hover {
          background: linear-gradient(135deg, #4338ca 0%, #2563eb 100%);
          box-shadow: 0 14px 28px -4px rgba(79, 70, 229, 0.55);
          transform: translateY(-1px);
        }

        .dribbble-signin-btn:active {
          transform: translateY(0);
        }

        .dribbble-signin-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        /* Attached Bottom Role Switcher Tab */
        .dribbble-card-bottom-tab {
          position: absolute;
          bottom: -16px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 15;
          white-space: nowrap;
        }

        .dribbble-tab-pill-btn {
          border: none;
          background: #4f46e5;
          color: #ffffff;
          font-size: 0.72rem;
          font-weight: 700;
          padding: 0.45rem 1.15rem;
          border-radius: 9999px;
          display: flex;
          align-items: center;
          gap: 0.45rem;
          box-shadow: 0 8px 18px -2px rgba(79, 70, 229, 0.45);
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .dribbble-tab-pill-btn:hover {
          background: #3730a3;
          box-shadow: 0 10px 22px -2px rgba(79, 70, 229, 0.55);
          transform: scale(1.02);
        }

        .dribbble-dev-access-wrap {
          text-align: center;
          margin-top: 1.65rem;
        }

        .dribbble-dev-link {
          border: none;
          background: transparent;
          font-size: 0.72rem;
          font-weight: 600;
          color: #94a3b8;
          cursor: pointer;
          transition: color 0.15s ease;
        }

        .dribbble-dev-link:hover {
          color: #4f46e5;
          text-decoration: underline;
        }

        /* ── Bottom Dark Charcoal Footer Bar ── */
        .dribbble-footer-bar {
          background: #0f172a;
          color: #94a3b8;
          padding: 0.85rem 1.5rem;
          width: 100%;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          z-index: 20;
        }

        .dribbble-footer-inner {
          max-width: 1240px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 0.75rem;
          flex-wrap: wrap;
          gap: 0.85rem;
        }

        .dribbble-footer-links {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          flex-wrap: wrap;
        }

        .dribbble-footer-link {
          border: none;
          background: transparent;
          color: #cbd5e1;
          font-size: 0.74rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
          padding: 0.2rem 0.4rem;
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          border-radius: 6px;
        }

        .dribbble-footer-link:hover {
          color: #ffffff;
          background: rgba(255, 255, 255, 0.08);
        }

        .dribbble-footer-icon {
          color: #818cf8;
          flex-shrink: 0;
          transition: color 0.15s ease;
        }

        .dribbble-footer-link:hover .dribbble-footer-icon {
          color: #a5b4fc;
        }

        .dribbble-footer-dot {
          color: #475569;
        }

        .dribbble-footer-copy {
          color: #64748b;
          font-size: 0.72rem;
        }

        /* ── Desktop & Laptop Screens (Requested 80% Scale) ── */
        @media (min-width: 1025px) and (max-width: 1799px) {
          .dribbble-main-container {
            max-width: 1120px;
            padding: 1.25rem 1.5rem;
            zoom: 0.80;
          }

          .dribbble-hero-section {
            gap: 1.25rem;
          }

          .dribbble-quote-title {
            font-size: 2.15rem;
          }

          .dribbble-artwork-wrap {
            max-width: 480px;
          }

          .dribbble-card {
            max-width: 395px;
          }
        }

        /* ── Extra Large / Ultrawide Screens (Balanced Auto-Adjustment) ── */
        @media (min-width: 1800px) {
          .dribbble-main-container {
            max-width: 1360px;
            padding: 2.25rem 2rem;
            zoom: 0.88;
          }
        }

        /* ── Tablet & Mobile Responsive Rules (Mobile is natural 100%) ── */
        @media (max-width: 1024px) {
          .dribbble-content-grid {
            grid-template-columns: 1fr;
            gap: 2.5rem;
          }

          .dribbble-hero-section {
            text-align: center;
            align-items: center;
            padding-right: 0;
          }

          .dribbble-quote-wrap {
            padding-left: 0;
            border-left: none;
          }

          .dribbble-quote-mark {
            display: none;
          }

          .dribbble-quote-title {
            font-size: 1.85rem;
          }

          .dribbble-artwork-wrap {
            max-width: 380px;
          }
        }

        @media (max-width: 640px) {
          .dribbble-main-container {
            padding: 1.75rem 1rem 3rem 1rem;
          }

          .dribbble-quote-title {
            font-size: 1.5rem;
          }

          .dribbble-card {
            max-width: 100%;
          }

          .dribbble-footer-inner {
            flex-direction: column;
            text-align: center;
            justify-content: center;
          }
        }

        /* ── Existing POS Modals Styling Preserved ── */
        .pos-modal-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.75);
          backdrop-filter: blur(5px);
          -webkit-backdrop-filter: blur(5px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1050;
          padding: 1rem;
        }

        .pos-modal-card {
          width: 440px;
          max-width: 95vw;
          background: #ffffff;
          border-radius: 16px;
          box-shadow: 0 25px 60px -15px rgba(0, 0, 0, 0.5);
          padding: 1.5rem;
          animation: posCardSlide 0.25s ease-out;
          border: 1px solid #e2e8f0;
          max-height: 90vh;
          overflow-y: auto;
        }

        .pos-dev-modal-wide {
          width: 820px;
          max-width: 95vw;
        }

        .pos-modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-bottom: 0.85rem;
          margin-bottom: 1rem;
          border-bottom: 1px solid #f1f5f9;
        }

        .pos-modal-title {
          font-size: 0.95rem;
          font-weight: 700;
          color: #0f172a;
          margin: 0;
        }

        .pos-modal-close {
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 8px;
          border: none;
          background: #f1f5f9;
          color: #64748b;
          cursor: pointer;
          transition: all 0.15s;
        }

        .pos-modal-close:hover {
          background: #e2e8f0;
          color: #0f172a;
        }

        .pos-modal-desc {
          font-size: 0.75rem;
          color: #64748b;
          line-height: 1.4;
          margin-bottom: 1rem;
        }

        .pos-modal-actions {
          display: flex;
          gap: 0.5rem;
          margin-top: 1rem;
        }

        .pos-modal-actions button {
          flex: 1;
        }

        .pos-form {
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
        }

        .pos-field-group {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }

        .pos-field-label {
          font-size: 0.7rem;
          font-weight: 700;
          color: #475569;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }

        .pos-input-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }

        .pos-field-icon {
          position: absolute;
          left: 0.75rem;
          color: #94a3b8;
          pointer-events: none;
        }

        .pos-input {
          width: 100%;
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 0.55rem 0.75rem 0.55rem 2.25rem;
          font-size: 0.82rem;
          color: #0f172a;
          font-weight: 500;
          outline: none;
          transition: all 0.15s;
        }

        .pos-input:focus {
          background: #ffffff;
          border-color: #4f46e5;
          box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.12);
        }

        .pos-otp-input {
          padding-left: 0.75rem;
          text-align: center;
          font-size: 1.25rem;
          font-weight: 800;
          letter-spacing: 0.3em;
        }

        .pos-btn-primary {
          background: #4f46e5;
          color: #ffffff;
          border: none;
          border-radius: 8px;
          padding: 0.65rem 1rem;
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s;
        }

        .pos-btn-primary:hover {
          background: #4338ca;
        }

        .pos-btn-secondary {
          background: #f1f5f9;
          color: #475569;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 0.65rem 1rem;
          font-size: 0.82rem;
          font-weight: 600;
          cursor: pointer;
        }

        .pos-btn-secondary:hover {
          background: #e2e8f0;
          color: #0f172a;
        }

        /* Developer Console Grid */
        .pos-dev-console-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.5rem;
        }

        .pos-dev-form-col {
          display: flex;
          flex-direction: column;
        }

        .pos-dev-list-col {
          display: flex;
          flex-direction: column;
          border-left: 1px solid #f1f5f9;
          padding-left: 1.5rem;
        }

        .pos-col-title {
          font-size: 0.8rem;
          font-weight: 700;
          color: #0f172a;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }

        .pos-principal-photo-circle {
          position: relative;
          width: 58px;
          height: 58px;
          border-radius: 50%;
          background: #f1f5f9;
          border: 2px solid #cbd5e1;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .pos-photo-badge {
          position: absolute;
          bottom: -2px;
          right: -2px;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #0f172a;
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          border: 2px solid #ffffff;
        }

        .pos-principals-scroll {
          max-height: 380px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .pos-principal-item {
          display: flex;
          align-items: center;
          gap: 0.65rem;
          padding: 0.55rem 0.65rem;
          border-radius: 8px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          transition: all 0.15s;
        }

        .pos-principal-item:hover {
          background: #f1f5f9;
        }

        .pos-principal-item-active {
          background: #eef2ff;
          border-color: #6366f1;
        }

        .pos-item-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: #e2e8f0;
          color: #475569;
          font-weight: 700;
          font-size: 0.75rem;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          overflow: hidden;
        }

        .pos-item-info {
          flex: 1;
          min-width: 0;
        }

        .pos-item-name {
          font-size: 0.78rem;
          font-weight: 700;
          color: #0f172a;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .pos-item-school {
          font-size: 0.68rem;
          color: #4f46e5;
          font-weight: 600;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .pos-item-email {
          font-size: 0.65rem;
          color: #94a3b8;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .pos-item-actions {
          display: flex;
          gap: 0.25rem;
        }

        .pos-icon-btn {
          width: 24px;
          height: 24px;
          border-radius: 5px;
          border: none;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.15s;
        }

        .pos-icon-edit {
          background: #e0e7ff;
          color: #4338ca;
        }

        .pos-icon-edit:hover {
          background: #c7d2fe;
        }

        .pos-icon-del {
          background: #fee2e2;
          color: #b91c1c;
        }

        .pos-icon-del:hover {
          background: #fecaca;
        }

        @media (max-width: 680px) {
          .pos-dev-console-grid {
            grid-template-columns: 1fr;
          }
          .pos-dev-list-col {
            border-left: none;
            padding-left: 0;
            margin-top: 0.5rem;
          }
        }
      `}</style>
    </div>
  );
}
