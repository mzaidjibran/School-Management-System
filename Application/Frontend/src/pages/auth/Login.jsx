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
  BookOpen,
  Award,
  GraduationCap,
  Pencil,
  Trash2,
  Camera,
  User,
  Ruler,
  Brain,
} from "lucide-react";
import {
  forgotPassword,
  resetPassword,
  signIn,
  verifyOtp,
  signUp,
  getPrincipals,
  updatePrincipal,
  deletePrincipal,
} from "../../Api/Auth_Api.js";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState("email");
  const [forgotForm, setForgotForm] = useState({
    email: "",
    otp: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [resetToken, setResetToken] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [spotlight, setSpotlight] = useState({ x: 0, y: 0 });
  const navigate = useNavigate();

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

  function handleDevLoginChange(e) {
    setDevLoginForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function handlePrincipalChange(e) {
    setPrincipalForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function loadPrincipals() {
    try {
      const data = await getPrincipals();
      setPrincipalsList(data || []);
    } catch (err) {
      toast.error(err.message || "Failed to load principals list");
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
        <div style={{ display: "flex", flexDirection: "column", gap: "8px", minWidth: "220px" }}>
          <div style={{ fontWeight: "600", color: "#0f172a", fontSize: "13px" }}>
            Delete Principal &ldquo;{name || "this account"}&rdquo;?
          </div>
          <div style={{ fontSize: "11px", color: "#64748b" }}>
            This account and access will be removed.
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

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await signIn(form.email, form.password);
      toast.success(`Welcome back, ${result.Name || ""}!`);
      if (result.role === "student") {
        navigate("/student-portal");
      } else if (
        result.role === "teacher" &&
        result.assignedPages &&
        result.assignedPages.length > 0
      ) {
        navigate(`/${result.assignedPages[0]}`);
      } else {
        navigate("/");
      }
    } catch (err) {
      toast.error(err.message || "Login failed");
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
        forgotForm.otp.trim(),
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
        forgotForm.newPassword.trim(),
      );
      toast.success(result.message || "Password reset successfully!");
      closeForgotPassword();
    } catch (err) {
      toast.error(err.message);
    }
  }

  function handleContainerMouseMove(e) {
    setSpotlight({ x: e.clientX, y: e.clientY });
  }

  const matchedPrincipal = principalsList.find(
    (p) =>
      p.email &&
      p.email.toLowerCase().trim() === form.email.toLowerCase().trim(),
  );
  const displaySchoolName =
    matchedPrincipal?.schoolName ||
    principalsList[0]?.schoolName ||
    "Punjab Public High School";
  const displaySchoolLogo =
    matchedPrincipal?.schoolLogo || principalsList[0]?.schoolLogo || "";
  const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

  return (
    <div className="signin-container" onMouseMove={handleContainerMouseMove}>
      {/* Interactive Cursor Spotlight Glow */}
      <div
        className="cursor-glow"
        style={{
          left: `${spotlight.x}px`,
          top: `${spotlight.y}px`,
        }}
      ></div>

      {/* Floating Academic Icons in Background */}
      <div className="floating-items-container">
        <div className="floating-item item-1">
          <GraduationCap size={28} />
        </div>
        <div className="floating-item item-2">
          <BookOpen size={24} />
        </div>
        <div className="floating-item item-3">
          <Pencil size={20} />
        </div>
        <div className="floating-item item-4">
          <School size={28} />
        </div>
        <div className="floating-item item-5">
          <Ruler size={22} />
        </div>
        <div className="floating-item item-6">
          <Award size={26} />
        </div>
        <div className="floating-item item-7">
          <Brain size={24} />
        </div>
        <div className="floating-item item-8">
          <BookOpen size={22} />
        </div>
        <div className="floating-item item-9">
          <GraduationCap size={22} />
        </div>
        <div className="floating-item item-10">
          <Pencil size={24} />
        </div>
      </div>

      <div className="signin-card">
        {/* TOP SECTION: Gradient header */}
        <div className="card-header-section">
          <div className="signin-logo">
            <div className="logo-ring">
              <div className="logo-orbit-dot"></div>
              <div
                className="logo-inner"
                style={{
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {displaySchoolLogo ? (
                  <img
                    src={displaySchoolLogo.startsWith("http") ? displaySchoolLogo : `${API_BASE}${displaySchoolLogo}`}
                    alt="School Logo"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      borderRadius: "50%",
                    }}
                  />
                ) : (
                  <School className="logo-icon" size={24} />
                )}
              </div>
            </div>
          </div>
          <h2 className="header-title">{displaySchoolName}</h2>
          <p className="header-subtitle">School Management System</p>
          <div className="badge-row">
            <span className="header-badge">Education</span>
            <span className="header-badge">Discipline</span>
            <span className="header-badge">Success</span>
          </div>
        </div>

        {/* BOTTOM SECTION: White body */}
        <div className="card-body-section">
          <h3 className="body-title">Welcome Back</h3>
          <p className="body-subtitle">Sign in to your school account</p>

          <form onSubmit={handleSubmit} className="signin-form">
            <div className="form-group mb-3">
              <label className="form-label">Email or Roll Number</label>
              <div className="input-wrapper">
                <Mail className="input-icon" size={18} />
                <input
                  name="email"
                  type="text"
                  className="form-control"
                  placeholder="name@example.com or Roll Number"
                  value={form.email}
                  onChange={handleChange}
                  required
                  autoFocus
                />
              </div>
            </div>

            <div className="form-group mb-3">
              <label className="form-label">Password</label>
              <div className="input-wrapper">
                <Lock className="input-icon" size={18} />
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  className="form-control"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex="-1"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="form-options mb-4">
              <label className="remember-me">
                <input type="checkbox" className="remember-checkbox" />
                <span>Remember me</span>
              </label>
              <button
                type="button"
                className="btn-link"
                onClick={openForgotPassword}
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="btn-primary w-100"
              disabled={loading}
            >
              {loading ? (
                <span className="d-flex align-items-center justify-content-center">
                  <Loader2 className="spinner me-2" size={18} />
                  Signing in...
                </span>
              ) : (
                <span className="d-flex align-items-center justify-content-center gap-2">
                  Sign In to Dashboard <ArrowRight size={16} />
                </span>
              )}
            </button>
          </form>

          <p className="secure-login-text">
            Secure login — Contact your administrator for access
          </p>

          <div className="dev-access-trigger-container">
            <button
              type="button"
              className="btn-dev-access"
              onClick={openDevAccess}
            >
              Developer Access
            </button>
          </div>

          <div className="footer-credit">
            <span>Developed by </span>
            <a
              href="https://nullstack.com"
              target="_blank"
              rel="noopener noreferrer"
              className="developer-link"
            >
              Nullstack
            </a>
          </div>
        </div>
      </div>

      {/* Floating Brand Badge (Bottom Left) */}
      <div className="nullstack-float-badge">
        <div className="nullstack-badge-inner">N</div>
        <span className="nullstack-badge-text">nullstack</span>
      </div>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div className="forgot-modal-backdrop">
          <div className="card forgot-modal-card">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h5 className="modal-title m-0">Reset Password</h5>
              <button
                type="button"
                className="btn-sm-close"
                onClick={closeForgotPassword}
              >
                <X size={16} />
              </button>
            </div>

            {forgotStep === "email" && (
              <form onSubmit={handleSendOtp} className="signin-form">
                <div className="form-group mb-4">
                  <label className="form-label">Registered Email</label>
                  <div className="input-wrapper">
                    <Mail className="input-icon" size={18} />
                    <input
                      type="email"
                      className="form-control modal-input"
                      value={forgotForm.email}
                      onChange={(e) =>
                        setForgotForm((p) => ({ ...p, email: e.target.value }))
                      }
                      placeholder="Enter registered email"
                      required
                    />
                  </div>
                </div>
                <div className="d-flex gap-3">
                  <button type="submit" className="btn-primary w-100">
                    <span>Send OTP</span>
                  </button>
                  <button
                    type="button"
                    className="btn-outline-secondary w-100"
                    onClick={closeForgotPassword}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {forgotStep === "otp" && (
              <form onSubmit={handleVerifyOtp} className="signin-form">
                <div className="form-group mb-4">
                  <label className="form-label">Enter OTP</label>
                  <div className="input-wrapper">
                    <ShieldAlert className="input-icon" size={18} />
                    <input
                      type="text"
                      className="form-control modal-input"
                      value={forgotForm.otp}
                      onChange={(e) =>
                        setForgotForm((p) => ({ ...p, otp: e.target.value }))
                      }
                      placeholder="6-digit OTP"
                      required
                    />
                  </div>
                </div>
                <div className="d-flex gap-3">
                  <button type="submit" className="btn-primary w-100">
                    <span>Verify OTP</span>
                  </button>
                  <button
                    type="button"
                    className="btn-outline-secondary w-100"
                    onClick={() => setForgotStep("email")}
                  >
                    Back
                  </button>
                </div>
              </form>
            )}

            {forgotStep === "reset" && (
              <form onSubmit={handleResetPassword} className="signin-form">
                <div className="form-group mb-4">
                  <label className="form-label">New Password</label>
                  <div className="input-wrapper">
                    <Lock className="input-icon" size={18} />
                    <input
                      type="password"
                      className="form-control modal-input"
                      value={forgotForm.newPassword}
                      onChange={(e) =>
                        setForgotForm((p) => ({
                          ...p,
                          newPassword: e.target.value,
                        }))
                      }
                      placeholder="Enter new password (min 6 chars)"
                      required
                    />
                  </div>
                </div>
                <div className="form-group mb-4">
                  <label className="form-label">Confirm Password</label>
                  <div className="input-wrapper">
                    <Lock className="input-icon" size={18} />
                    <input
                      type="password"
                      className="form-control modal-input"
                      value={forgotForm.confirmPassword}
                      onChange={(e) =>
                        setForgotForm((p) => ({
                          ...p,
                          confirmPassword: e.target.value,
                        }))
                      }
                      placeholder="Confirm new password"
                      required
                    />
                  </div>
                </div>
                <div className="d-flex gap-3">
                  <button type="submit" className="btn-primary w-100">
                    <span>Update Password</span>
                  </button>
                  <button
                    type="button"
                    className="btn-outline-secondary w-100"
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

      {/* Developer Access Modal */}
      {devAccessOpen && (
        <div className="forgot-modal-backdrop">
          <div
            className={`card forgot-modal-card ${devVerified ? "dev-dashboard-modal" : ""}`}
          >
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h5 className="modal-title m-0">
                {devVerified ? "Developer Dashboard" : "Developer Verification"}
              </h5>
              <button
                type="button"
                className="btn-sm-close"
                onClick={closeDevAccess}
              >
                <X size={16} />
              </button>
            </div>

            {!devVerified ? (
              /* Verification Form */
              <form onSubmit={handleDevLoginSubmit} className="signin-form">
                <p className="body-subtitle mb-4" style={{ color: "#475569" }}>
                  Please verify your credentials to access developer utilities.
                </p>
                <div className="form-group mb-3">
                  <label className="form-label">Username</label>
                  <div className="input-wrapper">
                    <Mail className="input-icon" size={18} />
                    <input
                      name="username"
                      type="text"
                      className="form-control modal-input"
                      value={devLoginForm.username}
                      onChange={handleDevLoginChange}
                      placeholder="Enter developer username"
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <div className="form-group mb-4">
                  <label className="form-label">Password</label>
                  <div className="input-wrapper">
                    <Lock className="input-icon" size={18} />
                    <input
                      name="password"
                      type="password"
                      className="form-control modal-input"
                      value={devLoginForm.password}
                      onChange={handleDevLoginChange}
                      placeholder="Enter developer password"
                      required
                    />
                  </div>
                </div>

                <div className="d-flex gap-3">
                  <button type="submit" className="btn-primary w-100">
                    <span>Verify Credentials</span>
                  </button>
                  <button
                    type="button"
                    className="btn-outline-secondary w-100"
                    onClick={closeDevAccess}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              /* Unlocked Developer Dashboard: Dual-Column Layout */
              <div className="dev-panel-content">
                <div className="dev-panel-columns">
                  {/* Left Column: Create or Edit Principal */}
                  <div className="dev-panel-left">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <h6 className="dev-section-title m-0">
                        {editingPrincipalId ? "Edit Principal Account" : "Create Principal Account"}
                      </h6>
                      {editingPrincipalId && (
                        <button
                          type="button"
                          className="btn-cancel-edit"
                          onClick={handleCancelEditPrincipal}
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>
                    <form
                      onSubmit={handlePrincipalFormSubmit}
                      className="signin-form"
                    >
                      {/* Principal Profile Photo Upload */}
                      <div className="form-group mb-3 text-center">
                        <div className="principal-upload-wrapper">
                          <div className="principal-preview-circle">
                            {principalImagePreview ? (
                              <img
                                src={principalImagePreview}
                                alt="Principal Preview"
                                className="principal-preview-img"
                              />
                            ) : (
                              <User size={28} style={{ color: "#94a3b8" }} />
                            )}
                            <label
                              htmlFor="principal-img-upload"
                              className="principal-upload-badge"
                              title="Upload Principal Photo"
                            >
                              <Camera size={13} />
                              <input
                                id="principal-img-upload"
                                type="file"
                                accept="image/*"
                                style={{ display: "none" }}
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
                          <span className="upload-label-hint">
                            {editingPrincipalId
                              ? "Change Profile Photo"
                              : "Upload Profile Photo"}
                          </span>
                        </div>
                      </div>

                      <div className="form-group mb-3">
                        <label className="form-label">Principal Name</label>
                        <input
                          name="Name"
                          type="text"
                          className="form-control modal-input"
                          value={principalForm.Name}
                          onChange={handlePrincipalChange}
                          placeholder="e.g. Dr. John Doe"
                          required
                          autoFocus
                        />
                      </div>
                      <div className="form-group mb-3">
                        <label className="form-label">School Name</label>
                        <input
                          name="schoolName"
                          type="text"
                          className="form-control modal-input"
                          value={principalForm.schoolName}
                          onChange={handlePrincipalChange}
                          placeholder="e.g. Punjab Public High School"
                        />
                      </div>
                      <div className="form-group mb-3">
                        <label className="form-label">Email Address</label>
                        <input
                          name="email"
                          type="email"
                          className="form-control modal-input"
                          value={principalForm.email}
                          onChange={handlePrincipalChange}
                          placeholder="principal@school.com"
                          required
                        />
                      </div>
                      <div className="form-group mb-4">
                        <label className="form-label">
                          {editingPrincipalId
                            ? "New Password (Leave blank to keep current)"
                            : "Password"}
                        </label>
                        <input
                          name="password"
                          type="password"
                          className="form-control modal-input"
                          value={principalForm.password}
                          onChange={handlePrincipalChange}
                          placeholder={
                            editingPrincipalId
                              ? "Optional (Min 6 chars)"
                              : "Min 6 characters"
                          }
                          required={!editingPrincipalId}
                        />
                      </div>
                      <div className="d-flex gap-2">
                        <button
                          type="submit"
                          className="btn-primary w-100"
                          disabled={devLoading}
                        >
                          {devLoading ? (
                            <span className="d-flex align-items-center justify-content-center">
                              <Loader2 className="spinner me-2" size={18} />
                              {editingPrincipalId ? "Saving..." : "Creating..."}
                            </span>
                          ) : editingPrincipalId ? (
                            "Update Principal"
                          ) : (
                            "Create Principal Account"
                          )}
                        </button>
                        {editingPrincipalId && (
                          <button
                            type="button"
                            className="btn-outline-secondary"
                            onClick={handleCancelEditPrincipal}
                            style={{ minWidth: "80px" }}
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </form>
                  </div>

                  {/* Right Column: Principals List */}
                  <div className="dev-panel-right">
                    <h6 className="dev-section-title">Registered Principals</h6>
                    <div className="principals-list-container">
                      {principalsList.length === 0 ? (
                        <div className="empty-list-text">
                          No Principal accounts registered yet.
                        </div>
                      ) : (
                        principalsList.map((p, idx) => {
                          const pImg = p.profileImage || p.image || "";
                          const pImgUrl = pImg
                            ? pImg.startsWith("http")
                              ? pImg
                              : `${API_BASE}${pImg}`
                            : null;
                          return (
                            <div
                              className={`principal-item ${
                                editingPrincipalId === p._id
                                  ? "editing-active"
                                  : ""
                              }`}
                              key={p._id || idx}
                            >
                              <div className="principal-item-main">
                                <div className="principal-avatar">
                                  {pImgUrl ? (
                                    <img
                                      src={pImgUrl}
                                      alt={p.Name}
                                      className="principal-avatar-img"
                                    />
                                  ) : p.Name ? (
                                    p.Name.charAt(0).toUpperCase()
                                  ) : (
                                    "P"
                                  )}
                                </div>
                                <div className="principal-info">
                                  <div className="principal-name">
                                    {p.Name}
                                    {p.schoolName && (
                                      <span className="principal-school-tag">
                                        {p.schoolName}
                                      </span>
                                    )}
                                  </div>
                                  <div className="principal-email">
                                    {p.email}
                                  </div>
                                </div>
                              </div>
                              <div className="principal-actions">
                                <button
                                  type="button"
                                  className="principal-action-btn edit"
                                  title="Edit Principal"
                                  onClick={() => handleStartEditPrincipal(p)}
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="principal-action-btn delete"
                                  title="Delete Principal"
                                  onClick={() =>
                                    handleDeletePrincipal(p._id, p.Name)
                                  }
                                >
                                  <Trash2 size={15} />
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

      <style>{`
        /* Google Font Import */
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap');

        .signin-container { 
          display: flex; 
          justify-content: center; 
          align-items: center; 
          min-height: 100vh; 
          background-color: #FFF1E7;
          background-image: radial-gradient(circle at 50% 50%, #FFF1E7 0%, #dbe8f1 100%);
          position: relative;
          overflow: hidden;
          font-family: 'Outfit', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }

        /* Mouse cursor spotlight glow */
        .cursor-glow {
          position: fixed;
          width: 600px;
          height: 600px;
          background: radial-gradient(circle, rgba(50, 96, 128, 0.1) 0%, rgba(128, 82, 50, 0.02) 50%, transparent 70%);
          border-radius: 50%;
          transform: translate(-50%, -50%);
          pointer-events: none;
          z-index: 2;
          mix-blend-mode: multiply;
        }

        /* Floating background items */
        .floating-items-container {
          position: absolute;
          inset: 0;
          z-index: 1;
          pointer-events: none;
          overflow: hidden;
        }
        .floating-item {
          position: absolute;
          bottom: -50px;
          color: rgba(50, 96, 128, 0.12);
          animation: rise 25s linear infinite;
          opacity: 0;
        }
        
        .item-1 { left: 8%; animation-delay: 0s; animation-duration: 22s; }
        .item-2 { left: 22%; animation-delay: 4s; animation-duration: 28s; }
        .item-3 { left: 35%; animation-delay: 9s; animation-duration: 20s; }
        .item-4 { left: 50%; animation-delay: 2s; animation-duration: 32s; }
        .item-5 { left: 65%; animation-delay: 12s; animation-duration: 24s; }
        .item-6 { left: 78%; animation-delay: 6s; animation-duration: 30s; }
        .item-7 { left: 90%; animation-delay: 15s; animation-duration: 26s; }
        .item-8 { left: 15%; animation-delay: 14s; animation-duration: 25s; }
        .item-9 { left: 42%; animation-delay: 18s; animation-duration: 27s; }
        .item-10 { left: 70%; animation-delay: 21s; animation-duration: 23s; }

        @keyframes rise {
          0% {
            transform: translateY(110vh) rotate(0deg) scale(0.8);
            opacity: 0;
          }
          10% {
            opacity: 0.15;
          }
          90% {
            opacity: 0.15;
          }
          100% {
            transform: translateY(-10vh) rotate(360deg) scale(1.2);
            opacity: 0;
          }
        }

        /* Compact Centered Login Card */
        .signin-card { 
          width: 90% !important; 
          max-width: 360px !important; 
          border-radius: 1.25rem !important; 
          background: #ffffff; 
          box-shadow: 0 20px 50px rgba(50, 96, 128, 0.12) !important; 
          z-index: 10;
          margin: auto !important;
          position: relative;
          overflow: hidden;
          animation: entrySlide 0.8s cubic-bezier(0.16, 1, 0.3, 1) both;
          border: 1px solid rgba(255, 255, 255, 0.1);
        }

        @keyframes entrySlide {
          0% { opacity: 0; transform: translateY(30px); }
          100% { opacity: 1; transform: translateY(0); }
        }

        /* CARD HEADER (Gradient) */
        .card-header-section {
          background: linear-gradient(135deg, #326080 0%, #4e7e9f 100%);
          padding: 1.75rem 1.5rem 1.25rem 1.5rem !important;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          color: #ffffff;
          position: relative;
        }
        .card-header-section::after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          height: 1px;
          background: rgba(255, 255, 255, 0.1);
        }

        /* Logo Ring and Icon */
        .signin-logo {
          display: flex;
          justify-content: center;
          margin-bottom: 0.75rem !important;
        }
        .logo-ring {
          width: 52px !important;
          height: 52px !important;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.15);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          padding: 3px;
          border: 1.5px solid rgba(255, 255, 255, 0.35);
          display: flex;
          align-items: center;
          justify-content: center;
          animation: logoGlow 4s ease-in-out infinite alternate;
          position: relative;
        }
        .logo-orbit-dot {
          position: absolute;
          width: 5px !important;
          height: 5px !important;
          background-color: #ffffff;
          border-radius: 50%;
          box-shadow: 0 0 6px #ffffff, 0 0 12px #326080;
          top: -2.5px;
          left: calc(50% - 2.5px);
          transform-origin: 2.5px 29px !important;
          animation: orbit 4s linear infinite;
          z-index: 5;
        }
        @keyframes orbit {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes logoGlow {
          0% { border-color: rgba(255, 255, 255, 0.35); box-shadow: 0 0 10px rgba(255, 255, 255, 0.1); }
          100% { border-color: rgba(255, 255, 255, 0.7); box-shadow: 0 0 20px rgba(255, 255, 255, 0.3); }
        }
        .logo-inner {
          width: 100%;
          height: 100%;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.1);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .logo-icon {
          color: #ffffff;
        }

        /* School Details */
        .header-title {
          font-size: 1.2rem !important;
          font-weight: 750 !important;
          margin: 0 0 0.2rem 0;
          letter-spacing: -0.01em;
          text-shadow: 0 2px 4px rgba(0,0,0,0.15);
        }
        .header-subtitle {
          font-size: 0.75rem !important;
          color: rgba(255, 255, 255, 0.75);
          margin: 0 0 1rem 0 !important;
          font-weight: 400;
        }

        /* Badge Row */
        .badge-row {
          display: flex;
          gap: 0.4rem !important;
          justify-content: center;
        }
        .header-badge {
          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(255, 255, 255, 0.25);
          color: #ffffff;
          padding: 0.2rem 0.5rem !important;
          border-radius: 2rem;
          font-size: 0.625rem !important;
          font-weight: 600;
          letter-spacing: 0.05em;
          text-transform: uppercase;
        }

        /* CARD BODY (White Form) */
        .card-body-section {
          background: #ffffff;
          padding: 1.5rem 1.5rem 1.25rem 1.5rem !important;
        }
        .body-title {
          font-size: 1.15rem !important;
          font-weight: 700;
          color: #1e293b;
          margin: 0 0 0.2rem 0;
        }
        .body-subtitle {
          font-size: 0.775rem !important;
          color: #64748b;
          margin: 0 0 1.25rem 0 !important;
        }

        /* Form styling */
        .signin-form {
          display: flex;
          flex-direction: column;
        }
        .form-label {
          display: block; 
          margin-bottom: 0.35rem !important; 
          font-size: 0.775rem !important; 
          font-weight: 600; 
          color: #475569;
          letter-spacing: 0.01em;
        }
        .input-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }
        .input-icon {
          position: absolute;
          left: 0.85rem !important;
          color: #94a3b8;
          pointer-events: none;
          transition: color 0.2s;
        }
        .form-control { 
          width: 100%;
          border-radius: 0.5rem !important; 
          border: 1.5px solid #e2e8f0; 
          background: #f8fafc;
          padding: 0.55rem 1rem 0.55rem 2.3rem !important; 
          color: #0f172a;
          font-size: 0.85rem !important;
          transition: all 0.25s ease; 
        }
        .form-control::placeholder {
          color: #94a3b8;
        }
        .form-control:focus { 
          border-color: #326080; 
          box-shadow: 0 0 0 3px rgba(50, 96, 128, 0.1); 
          background: #ffffff;
          outline: none; 
        }
        .form-control:focus ~ .input-icon {
          color: #326080;
        }

        /* Password Toggle */
        .password-toggle {
          position: absolute;
          right: 1rem;
          background: none;
          border: none;
          color: #94a3b8;
          cursor: pointer;
          display: flex;
          align-items: center;
          padding: 0;
          transition: color 0.2s;
        }
        .password-toggle:hover {
          color: #475569;
        }

        /* Form Options (Remember Me & Forgot Link) */
        .form-options {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .remember-me {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          cursor: pointer;
          font-size: 0.85rem;
          color: #64748b;
          font-weight: 500;
          user-select: none;
        }
        .remember-checkbox {
          width: 15px;
          height: 15px;
          accent-color: #326080;
          border-radius: 4px;
          cursor: pointer;
        }
        .btn-link { 
          color: #326080; 
          font-size: 0.85rem; 
          font-weight: 600;
          background: none; 
          border: none; 
          cursor: pointer; 
          transition: color 0.2s;
          padding: 0;
        }
        .btn-link:hover { 
          color: #1c3f58; 
        }

        /* Primary Sign-In Button */
        .btn-primary { 
          width: 100%;
          background: linear-gradient(90deg, #326080 0%, #4e7e9f 100%); 
          border: none; 
          border-radius: 0.75rem; 
          padding: 0.8rem; 
          font-weight: 600; 
          color: #ffffff; 
          cursor: pointer;
          font-size: 0.95rem;
          box-shadow: 0 4px 12px rgba(50, 96, 128, 0.25);
          transition: all 0.25s ease;
        }
        .btn-primary:hover:not(:disabled) { 
          opacity: 0.95;
          transform: translateY(-1px);
          box-shadow: 0 6px 16px rgba(50, 96, 128, 0.35);
        }
        .btn-primary:active:not(:disabled) {
          transform: translateY(0);
        }
        .btn-primary:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .spinner {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        /* Bottom Text Details */
        .secure-login-text {
          text-align: center;
          font-size: 0.75rem;
          color: #94a3b8;
          margin-top: 1.5rem;
          margin-bottom: 1.25rem;
        }
        .footer-credit {
          text-align: center;
          font-size: 0.775rem;
          color: #94a3b8;
        }
        .developer-link {
          font-weight: 700;
          color: #64748b;
          text-decoration: none;
          transition: color 0.2s;
        }
        .developer-link:hover {
          color: #326080;
        }

        /* nullstack Floating Brand Badge (Bottom-Left) */
        .nullstack-float-badge {
          position: fixed;
          bottom: 1.5rem;
          left: 1.5rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          background: rgba(0, 0, 0, 0.6);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          padding: 0.4rem 0.8rem;
          border-radius: 2rem;
          color: #ffffff;
          font-size: 0.8rem;
          font-weight: 600;
          z-index: 20;
          cursor: pointer;
          transition: all 0.3s;
          box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        }
        .nullstack-float-badge:hover {
          background: rgba(0, 0, 0, 0.85);
          border-color: rgba(50, 96, 128, 0.4);
          box-shadow: 0 0 15px rgba(50, 96, 128, 0.25);
        }
        .nullstack-badge-inner {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #ffffff;
          color: #000000;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          font-size: 0.725rem;
        }
        .nullstack-badge-text {
          letter-spacing: 0.02em;
        }

        /* Modals */
        .forgot-modal-backdrop { 
          position: fixed; 
          inset: 0; 
          background: rgba(255, 241, 231, 0.75); 
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          display: flex; 
          align-items: center; 
          justify-content: center; 
          z-index: 1050; 
          padding: 1rem;
          animation: fadeIn 0.25s ease-out;
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        .forgot-modal-card { 
          width: 100%; 
          max-width: 400px; 
          padding: 2rem; 
          border-radius: 1.5rem; 
          background: #ffffff; 
          border: 1px solid #e2e8f0; 
          box-shadow: 0 25px 50px rgba(50, 96, 128, 0.1); 
          color: #1e293b;
          animation: modalEntrance 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
          max-height: 90vh;
          overflow-y: auto;
        }
        @keyframes modalEntrance {
          0% { transform: scale(0.93) translateY(15px); opacity: 0; }
          100% { transform: scale(1) translateY(0); opacity: 1; }
        }

        .modal-title {
          font-size: 1.2rem;
          font-weight: 700;
          color: #1e293b;
        }

        .btn-sm-close {
          background: #f1f5f9;
          border: none;
          color: #64748b;
          border-radius: 50%;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s;
        }
        .btn-sm-close:hover {
          background: #e2e8f0;
          color: #0f172a;
        }

        .modal-input {
          background: #f8fafc !important;
          border: 1.5px solid #e2e8f0 !important;
          color: #0f172a !important;
        }
        .modal-input:focus {
          border-color: #326080 !important;
          background: #ffffff !important;
        }

        .btn-outline-secondary {
          background: #ffffff; 
          border: 1.5px solid #cbd5e1; 
          border-radius: 0.75rem; 
          padding: 0.8rem; 
          font-weight: 600;
          color: #475569;
          cursor: pointer;
          transition: all 0.2s;
        }
        .btn-outline-secondary:hover {
          background: #f8fafc;
          border-color: #94a3b8;
          color: #0f172a;
        }

        /* Spacing and Utilities */
        .mb-3 { margin-bottom: 0.85rem; }
        .mb-4 { margin-bottom: 1.25rem; }
        .m-0 { margin: 0; }
        .w-100 { width: 100%; }
        .d-flex { display: flex; }
        .gap-3 { gap: 0.75rem; }
        .justify-content-between { justify-content: space-between; }
        .justify-content-center { justify-content: center; }
        .align-items-center { align-items: center; }

        /* Developer Access Panel Styles */
        .dev-access-trigger-container {
          display: flex;
          justify-content: center;
          margin-top: 0.5rem;
          margin-bottom: 0.75rem;
        }
        .btn-dev-access {
          background: none;
          border: none;
          color: #326080;
          font-size: 0.825rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          gap: 0.25rem;
        }
        .btn-dev-access:hover {
          color: #1c3f58;
          text-shadow: 0 0 8px rgba(50, 96, 128, 0.15);
        }
        .dev-dashboard-modal {
          max-width: 720px !important;
          width: 100%;
        }
        .dev-panel-content {
          margin-top: 1rem;
        }
        .dev-panel-columns {
          display: flex;
          gap: 2rem;
          flex-direction: row;
        }
        .dev-panel-left {
          flex: 1;
        }
        .dev-panel-right {
          flex: 1;
          display: flex;
          flex-direction: column;
          border-left: 1px solid #cbd5e1;
          padding-left: 2rem;
        }
        .dev-section-title {
          font-size: 0.9rem;
          font-weight: 700;
          color: #1e293b;
          margin: 0 0 1rem 0;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          border-bottom: 1.5px solid #f1f5f9;
          padding-bottom: 0.5rem;
        }
        
        .principals-list-container {
          max-height: 250px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          padding-right: 0.5rem;
        }
        .principals-list-container::-webkit-scrollbar {
          width: 6px;
        }
        .principals-list-container::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 4px;
        }
        .principals-list-container::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }
        .principals-list-container::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
        
        .principal-upload-wrapper {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.35rem;
          margin-bottom: 0.5rem;
        }
        .principal-preview-circle {
          width: 64px;
          height: 64px;
          border-radius: 50%;
          background: #f1f5f9;
          border: 2px dashed #cbd5e1;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: visible;
        }
        .principal-preview-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 50%;
        }
        .principal-upload-badge {
          position: absolute;
          bottom: -2px;
          right: -2px;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: #326080;
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15);
          transition: transform 0.15s ease, background 0.15s ease;
        }
        .principal-upload-badge:hover {
          transform: scale(1.1);
          background: #1e3a4f;
        }
        .upload-label-hint {
          font-size: 0.72rem;
          color: #64748b;
          font-weight: 500;
        }
        .btn-cancel-edit {
          background: transparent;
          border: none;
          color: #ef4444;
          font-size: 0.75rem;
          font-weight: 600;
          cursor: pointer;
          text-decoration: underline;
          padding: 0;
        }
        .btn-cancel-edit:hover {
          color: #b91c1c;
        }
        .principal-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
          padding: 0.6rem 0.75rem;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 0.5rem;
          transition: all 0.2s;
        }
        .principal-item:hover {
          background: #f1f5f9;
          border-color: #cbd5e1;
        }
        .principal-item.editing-active {
          background: #f0fdf4;
          border-color: #22c55e;
          box-shadow: 0 0 0 2px rgba(34, 197, 94, 0.2);
        }
        .principal-item-main {
          display: flex;
          align-items: center;
          gap: 0.65rem;
          flex: 1;
          min-width: 0;
        }
        .principal-avatar {
          width: 34px;
          height: 34px;
          min-width: 34px;
          border-radius: 50%;
          background: #326080;
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 0.85rem;
          overflow: hidden;
        }
        .principal-avatar-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 50%;
        }
        .principal-info {
          display: flex;
          flex-direction: column;
          text-align: left;
          overflow: hidden;
        }
        .principal-name {
          font-size: 0.85rem;
          font-weight: 700;
          color: #0f172a;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          display: flex;
          align-items: center;
          gap: 0.35rem;
        }
        .principal-school-tag {
          font-size: 0.65rem;
          font-weight: 600;
          background: #e2e8f0;
          color: #475569;
          padding: 0.1rem 0.35rem;
          border-radius: 0.25rem;
          max-width: 120px;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .principal-email {
          font-size: 0.75rem;
          color: #64748b;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .principal-actions {
          display: flex;
          align-items: center;
          gap: 0.25rem;
          flex-shrink: 0;
        }
        .principal-action-btn {
          background: transparent;
          border: none;
          padding: 0.35rem;
          border-radius: 0.375rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.15s ease;
        }
        .principal-action-btn.edit {
          color: #326080;
        }
        .principal-action-btn.edit:hover {
          background: #e0f2fe;
          color: #0369a1;
        }
        .principal-action-btn.delete {
          color: #ef4444;
        }
        .principal-action-btn.delete:hover {
          background: #fee2e2;
          color: #b91c1c;
        }
        .empty-list-text {
          font-size: 0.85rem;
          color: #94a3b8;
          text-align: center;
          padding: 2rem 0;
        }
        
        @media (max-width: 680px) {
          .dev-panel-columns {
            flex-direction: column;
            gap: 1.5rem;
          }
          .dev-panel-right {
            border-left: none;
            border-top: 1px solid #cbd5e1;
            padding-left: 0;
            padding-top: 1.5rem;
          }
          .dev-dashboard-modal {
            max-width: 400px !important;
          }
        }
        @media (max-width: 480px) {
          .signin-card {
            margin: 0.75rem;
            border-radius: 1.5rem;
          }
          .card-header-section {
            padding: 2rem 1.5rem 1.5rem 1.5rem;
          }
          .card-body-section {
            padding: 1.5rem 1.25rem 1.5rem 1.25rem;
          }
          .forgot-modal-card {
            padding: 1.25rem;
            border-radius: 1rem;
          }
          .forgot-modal-backdrop {
            padding: 0.5rem;
          }
        }
      `}</style>
    </div>
  );
}
