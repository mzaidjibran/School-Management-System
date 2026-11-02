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
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  // ── Forgot Password Modal State ─────────────────────────────────────────────
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState("email");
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

  const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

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
      toast.success(`Welcome back, ${result.Name || "User"}!`);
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

  const matchedPrincipal = principalsList.find(
    (p) =>
      p.email &&
      p.email.toLowerCase().trim() === form.email.toLowerCase().trim()
  );
  const displaySchoolName =
    matchedPrincipal?.schoolName ||
    principalsList[0]?.schoolName ||
    "Punjab Public High School";
  const displaySchoolLogo =
    matchedPrincipal?.schoolLogo || principalsList[0]?.schoolLogo || "";

  const initialLetter = (displaySchoolName || "S").trim().charAt(0).toUpperCase();

  return (
    <div className="pos-login-page">
      {/* Ambient background glow like Inventory POS */}
      <div className="pos-ambient-glow"></div>

      {/* Main Login Card (Compact Shopify Polaris Style) */}
      <div className="pos-login-card">
        {/* Logo area with orbital dashed ring animation */}
        <div className="pos-logo-wrap">
          <div className="pos-logo-pulse-halo"></div>
          <div className="pos-logo-orbit">
            <span className="pos-orbit-dot pos-orbit-dot-1"></span>
            <span className="pos-orbit-dot pos-orbit-dot-2"></span>
            <span className="pos-orbit-dot pos-orbit-dot-3"></span>
          </div>
          <div className="pos-logo-circle">
            {displaySchoolLogo ? (
              <img
                src={
                  displaySchoolLogo.startsWith("http")
                    ? displaySchoolLogo
                    : `${API_BASE}${displaySchoolLogo}`
                }
                alt="School Logo"
                className="pos-logo-img"
              />
            ) : (
              <div className="pos-logo-monogram">
                {initialLetter}
              </div>
            )}
          </div>
        </div>

        {/* School Name & Subtitle */}
        <div className="text-center">
          <h2 className="pos-shop-name">{displaySchoolName}</h2>
          <div className="pos-shop-subtitle">School Management ERP</div>
        </div>

        {/* Sign In Form */}
        <form onSubmit={handleSubmit} className="pos-form">
          <div className="pos-field-group">
            <label className="pos-field-label">Email or Roll Number</label>
            <div className="pos-input-wrapper">
              <Mail className="pos-field-icon" size={15} />
              <input
                name="email"
                type="text"
                className="pos-input"
                placeholder="name@school.com or Roll No"
                value={form.email}
                onChange={handleChange}
                required
                autoFocus
              />
            </div>
          </div>

          <div className="pos-field-group">
            <label className="pos-field-label">Password</label>
            <div className="pos-input-wrapper">
              <Lock className="pos-field-icon" size={15} />
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                className="pos-input"
                placeholder="Enter password"
                value={form.password}
                onChange={handleChange}
                required
              />
              <button
                type="button"
                className="pos-pw-toggle"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex="-1"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div className="pos-options-row">
            <label className="pos-remember-label">
              <input type="checkbox" className="pos-checkbox" />
              <span>Remember me</span>
            </label>
            <button
              type="button"
              className="pos-forgot-btn"
              onClick={openForgotPassword}
            >
              Forgot password?
            </button>
          </div>

          <button
            type="submit"
            className="pos-btn-primary"
            disabled={loading}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="animate-spin" size={16} />
                Signing in...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-1.5">
                Sign In to Portal <ArrowRight size={14} />
              </span>
            )}
          </button>
        </form>

        {/* Footer, Trust Note & Developed by Nullstack */}
        <div className="pos-login-footer text-center">
          <div className="pos-trust-badge">
            <ShieldCheck size={11} />
            <span>Authorized Access Only</span>
          </div>
          <p className="pos-trust-note">
            Secure multi-role authentication for Students, Teachers &amp; Admins
          </p>

          <div className="pos-credit-brand">
            <span>Developed by </span>
            <a
              href="https://nullstack.com"
              target="_blank"
              rel="noopener noreferrer"
              className="pos-credit-link"
            >
              Nullstack
            </a>
          </div>

          <div className="pos-dev-trigger-wrap">
            <button
              type="button"
              className="pos-dev-trigger-btn"
              onClick={openDevAccess}
            >
              Developer Access
            </button>
          </div>
        </div>
      </div>

      {/* Floating Brand Badge (Bottom Left) */}
      <div className="pos-brand-badge">
        <div className="pos-brand-inner">N</div>
        <span className="pos-brand-text">nullstack</span>
      </div>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div className="pos-modal-backdrop">
          <div className="pos-modal-card">
            <div className="pos-modal-header">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#326080]/10 text-[#326080] flex items-center justify-center">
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
                  Enter your registered email address and we&apos;ll send you a 6-digit OTP code to reset your password.
                </p>
                <div className="pos-field-group">
                  <label className="pos-field-label">Registered Email</label>
                  <div className="pos-input-wrapper">
                    <Mail className="pos-field-icon" size={15} />
                    <input
                      type="email"
                      className="pos-input"
                      value={forgotForm.email}
                      onChange={(e) =>
                        setForgotForm((p) => ({ ...p, email: e.target.value }))
                      }
                      placeholder="name@school.com"
                      required
                      autoFocus
                    />
                  </div>
                </div>
                <div className="pos-modal-actions">
                  <button type="submit" className="pos-btn-primary">
                    Send OTP Code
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
                  Please enter the 6-digit verification code sent to <strong>{forgotForm.email}</strong>.
                </p>
                <div className="pos-field-group">
                  <label className="pos-field-label">Enter OTP Code</label>
                  <div className="pos-input-wrapper">
                    <ShieldAlert className="pos-field-icon" size={15} />
                    <input
                      type="text"
                      className="pos-input text-center tracking-widest font-mono text-base"
                      value={forgotForm.otp}
                      onChange={(e) =>
                        setForgotForm((p) => ({ ...p, otp: e.target.value }))
                      }
                      placeholder="• • • • • •"
                      maxLength={6}
                      required
                      autoFocus
                    />
                  </div>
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
                  Verification successful. Choose a strong new password for your account.
                </p>
                <div className="pos-field-group">
                  <label className="pos-field-label">New Password</label>
                  <div className="pos-input-wrapper">
                    <Lock className="pos-field-icon" size={15} />
                    <input
                      type="password"
                      className="pos-input"
                      value={forgotForm.newPassword}
                      onChange={(e) =>
                        setForgotForm((p) => ({
                          ...p,
                          newPassword: e.target.value,
                        }))
                      }
                      placeholder="At least 6 characters"
                      required
                      autoFocus
                    />
                  </div>
                </div>
                <div className="pos-field-group">
                  <label className="pos-field-label">Confirm Password</label>
                  <div className="pos-input-wrapper">
                    <Lock className="pos-field-icon" size={15} />
                    <input
                      type="password"
                      className="pos-input"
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

      {/* Developer Access Modal */}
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
              <button
                type="button"
                className="pos-modal-close"
                onClick={closeDevAccess}
              >
                <X size={15} />
              </button>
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
              <div className="pos-dev-console-grid">
                {/* Left Column: Create or Edit Principal */}
                <div className="pos-dev-form-col">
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
                        placeholder="e.g. Punjab Public High School"
                      />
                    </div>

                    <div className="pos-field-group">
                      <label className="pos-field-label">Email Address</label>
                      <input
                        name="email"
                        type="email"
                        className="pos-input"
                        value={principalForm.email}
                        onChange={handlePrincipalChange}
                        placeholder="principal@school.edu"
                        required
                      />
                    </div>

                    <div className="pos-field-group">
                      <label className="pos-field-label">
                        {editingPrincipalId
                          ? "New Password (Leave blank to keep)"
                          : "Account Password"}
                      </label>
                      <input
                        name="password"
                        type="password"
                        className="pos-input"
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
                          "Update Principal"
                        ) : (
                          "Create Principal"
                        )}
                      </button>
                      {editingPrincipalId && (
                        <button
                          type="button"
                          className="pos-btn-secondary"
                          onClick={handleCancelEditPrincipal}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                </div>

                {/* Right Column: Principals List */}
                <div className="pos-dev-list-col">
                  <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-100">
                    <h6 className="pos-col-title">
                      Active Institutions ({principalsList.length})
                    </h6>
                  </div>

                  <div className="pos-dev-list-scroll">
                    {principalsList.length === 0 ? (
                      <div className="py-12 text-center text-slate-400 text-xs">
                        No principal accounts registered yet.
                      </div>
                    ) : (
                      principalsList.map((p, idx) => {
                        const pImg = p.profileImage || p.image || "";
                        const pImgUrl = pImg
                          ? pImg.startsWith("http")
                            ? pImg
                            : `${API_BASE}${pImg}`
                          : null;
                        const isSelected = editingPrincipalId === p._id;
                        return (
                          <div
                            key={p._id || idx}
                            className={`pos-principal-item ${
                              isSelected ? "pos-principal-item-active" : ""
                            }`}
                          >
                            <div className="pos-principal-item-avatar">
                              {pImgUrl ? (
                                <img
                                  src={pImgUrl}
                                  alt={p.Name}
                                  className="w-full h-full object-cover rounded-full"
                                />
                              ) : (
                                <span>{p.Name ? p.Name.charAt(0).toUpperCase() : "P"}</span>
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="font-bold text-slate-800 text-xs truncate flex items-center gap-1.5">
                                <span>{p.Name}</span>
                                {p.schoolName && (
                                  <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 truncate max-w-[120px]">
                                    {p.schoolName}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">
                                {p.email}
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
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
            )}
          </div>
        </div>
      )}

      {/* POS Theme CSS (Embedded for clean isolation and exact POS look) */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700&display=swap');

        .pos-login-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: radial-gradient(
            ellipse at 50% 20%,
            #1e293b 0%,
            #0f172a 60%,
            #020617 100%
          );
          position: relative;
          padding: 1.25rem;
          font-family: 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          overflow: hidden;
        }

        .pos-ambient-glow {
          position: absolute;
          width: 550px;
          height: 550px;
          background: radial-gradient(
            circle,
            rgba(50, 96, 128, 0.22) 0%,
            rgba(0, 0, 0, 0) 70%
          );
          top: 10%;
          left: 50%;
          transform: translateX(-50%);
          pointer-events: none;
        }

        /* Main POS Card — Ultra-Compact & Elegant Shopify Style */
        .pos-login-card {
          width: 330px;
          max-width: 94vw;
          background: #ffffff;
          border: 1px solid #e1e3e5;
          border-radius: 12px;
          box-shadow:
            0 20px 45px -10px rgba(0, 0, 0, 0.45),
            0 2px 10px rgba(50, 96, 128, 0.1);
          padding: 1.25rem 1.35rem 1rem 1.35rem;
          position: relative;
          z-index: 10;
          animation: posCardSlide 0.35s ease-out;
        }

        @keyframes posCardSlide {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* Logo Area with Orbital Dot Animation */
        .pos-logo-wrap {
          position: relative;
          width: 60px;
          height: 60px;
          margin: 0.1rem auto 0.45rem auto;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .pos-logo-pulse-halo {
          position: absolute;
          inset: -5px;
          border-radius: 50%;
          background: radial-gradient(
            circle,
            rgba(50, 96, 128, 0.28) 0%,
            rgba(50, 96, 128, 0) 70%
          );
          animation: posHaloBreath 3s ease-in-out infinite alternate;
          pointer-events: none;
          z-index: 1;
        }

        @keyframes posHaloBreath {
          0% {
            transform: scale(0.92);
            opacity: 0.4;
          }
          100% {
            transform: scale(1.15);
            opacity: 0.9;
          }
        }

        .pos-logo-orbit {
          position: absolute;
          inset: -4px;
          border-radius: 50%;
          border: 1.5px dashed rgba(50, 96, 128, 0.45);
          animation: posOrbitSpin 8s linear infinite;
          pointer-events: none;
          z-index: 2;
        }

        @keyframes posOrbitSpin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        .pos-orbit-dot {
          position: absolute;
          border-radius: 50%;
        }

        .pos-orbit-dot-1 {
          top: -3.5px;
          left: 50%;
          transform: translateX(-50%);
          width: 6.5px;
          height: 6.5px;
          background: #326080;
          box-shadow: 0 0 8px #326080, 0 0 14px rgba(50, 96, 128, 0.85);
        }

        .pos-orbit-dot-2 {
          bottom: -3.5px;
          left: 50%;
          transform: translateX(-50%);
          width: 5.5px;
          height: 5.5px;
          background: #38bdf8;
          box-shadow: 0 0 6px #38bdf8, 0 0 12px rgba(56, 189, 248, 0.75);
        }

        .pos-orbit-dot-3 {
          top: 50%;
          right: -3px;
          transform: translateY(-50%);
          width: 4px;
          height: 4px;
          background: #6366f1;
          box-shadow: 0 0 5px #6366f1;
        }

        .pos-logo-circle {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: #ffffff;
          border: 1.5px solid #e1e3e5;
          box-shadow:
            0 3px 10px rgba(0, 0, 0, 0.08),
            0 0 0 2px rgba(50, 96, 128, 0.12);
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          position: relative;
          z-index: 3;
          transition: transform 0.25s ease, box-shadow 0.25s ease;
        }

        .pos-logo-wrap:hover .pos-logo-circle {
          transform: scale(1.05);
          box-shadow:
            0 4px 14px rgba(0, 0, 0, 0.12),
            0 0 0 3px rgba(50, 96, 128, 0.22);
        }

        .pos-logo-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 50%;
          padding: 2px;
        }

        .pos-logo-monogram {
          width: 100%;
          height: 100%;
          border-radius: 50%;
          background: linear-gradient(135deg, #326080 0%, #1c3d52 100%);
          color: #ffffff;
          font-family: 'Plus Jakarta Sans', sans-serif;
          font-size: 20px;
          font-weight: 800;
          display: flex;
          align-items: center;
          justify-content: center;
          letter-spacing: 0.5px;
          box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.2);
        }

        /* School Name & Subtitle */
        .pos-shop-name {
          font-family: 'Plus Jakarta Sans', sans-serif;
          font-size: 1.15rem;
          font-weight: 800;
          letter-spacing: -0.3px;
          color: #1e293b;
          margin-bottom: 0.1rem;
          line-height: 1.25;
        }

        .pos-shop-subtitle {
          font-size: 0.68rem;
          color: #64748b;
          font-weight: 600;
          letter-spacing: 0.5px;
          text-transform: uppercase;
          margin-bottom: 0.85rem;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
        }

        .pos-shop-subtitle::before,
        .pos-shop-subtitle::after {
          content: "";
          display: inline-block;
          width: 12px;
          height: 1px;
          background: #e2e8f0;
        }

        /* Form elements */
        .pos-form {
          display: flex;
          flex-direction: column;
        }

        .pos-field-group {
          margin-bottom: 0.65rem;
        }

        .pos-field-label {
          font-size: 11px;
          font-weight: 600;
          color: #334155;
          margin-bottom: 0.25rem;
          display: block;
        }

        .pos-input-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }

        .pos-field-icon {
          position: absolute;
          left: 10px;
          color: #94a3b8;
          pointer-events: none;
        }

        .pos-input {
          width: 100%;
          border: 1px solid #cbd5e1;
          background: #ffffff;
          border-radius: 6px;
          padding: 0.44rem 0.75rem 0.44rem 2rem;
          font-size: 0.825rem;
          color: #0f172a;
          transition: all 0.2s ease;
        }

        .pos-input:focus {
          border-color: #326080;
          box-shadow: 0 0 0 2.5px rgba(50, 96, 128, 0.18);
          outline: none;
        }

        .pos-pw-toggle {
          position: absolute;
          right: 10px;
          background: transparent;
          border: none;
          color: #94a3b8;
          cursor: pointer;
          display: flex;
          align-items: center;
          padding: 0;
        }

        .pos-pw-toggle:hover {
          color: #334155;
        }

        .pos-options-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 0.1rem;
          margin-bottom: 0.75rem;
        }

        .pos-remember-label {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 11px;
          color: #64748b;
          font-weight: 500;
          cursor: pointer;
        }

        .pos-checkbox {
          width: 13px;
          height: 13px;
          accent-color: #326080;
          cursor: pointer;
        }

        .pos-forgot-btn {
          background: none;
          border: none;
          padding: 0;
          font-size: 11px;
          font-weight: 600;
          color: #326080;
          cursor: pointer;
          transition: color 0.15s;
        }

        .pos-forgot-btn:hover {
          color: #1c3d52;
          text-decoration: underline;
        }

        /* Primary Button */
        .pos-btn-primary {
          width: 100%;
          background: #326080;
          border: 1px solid #254961;
          color: #ffffff;
          border-radius: 6px;
          padding: 0.52rem 0.85rem;
          font-weight: 700;
          font-size: 0.84rem;
          box-shadow: 0 2px 6px rgba(50, 96, 128, 0.25);
          transition: all 0.2s ease;
          cursor: pointer;
        }

        .pos-btn-primary:hover:not(:disabled) {
          background: #254961;
          box-shadow: 0 4px 12px rgba(50, 96, 128, 0.35);
          transform: translateY(-1px);
        }

        .pos-btn-primary:active:not(:disabled) {
          transform: translateY(0);
        }

        .pos-btn-primary:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .pos-btn-secondary {
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          color: #334155;
          border-radius: 6px;
          padding: 0.48rem 0.85rem;
          font-weight: 600;
          font-size: 0.825rem;
          cursor: pointer;
          transition: all 0.15s;
        }

        .pos-btn-secondary:hover {
          background: #f1f5f9;
          color: #0f172a;
        }

        /* Footer & Credits */
        .pos-login-footer {
          margin-top: 0.75rem;
          padding-top: 0.65rem;
          border-top: 1px solid #f1f5f9;
        }

        .pos-trust-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          background: #f0fdf4;
          border: 1px solid #bbf7d0;
          padding: 2px 7px;
          border-radius: 4px;
          font-size: 9.5px;
          font-weight: 700;
          color: #166534;
          margin-bottom: 3px;
        }

        .pos-trust-note {
          font-size: 9.5px;
          color: #64748b;
          line-height: 1.3;
          margin-bottom: 0.35rem;
        }

        .pos-credit-brand {
          font-size: 10.5px;
          color: #64748b;
          font-weight: 500;
          margin-bottom: 0.2rem;
        }

        .pos-credit-link {
          color: #0f172a;
          font-weight: 700;
          text-decoration: none;
          transition: color 0.15s;
        }

        .pos-credit-link:hover {
          color: #326080;
          text-decoration: underline;
        }

        .pos-dev-trigger-wrap {
          border-top: 1px dashed #e2e8f0;
          margin-top: 0.45rem;
          padding-top: 0.45rem;
        }

        .pos-dev-trigger-btn {
          background: transparent;
          border: 1px solid #cbd5e1;
          color: #64748b;
          font-size: 10px;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: 4px;
          transition: all 0.2s ease;
          cursor: pointer;
        }

        .pos-dev-trigger-btn:hover {
          background: #0f172a;
          border-color: #0f172a;
          color: #ffffff;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
        }

        /* Floating Brand Badge (Bottom-Left) */
        .pos-brand-badge {
          position: fixed;
          bottom: 1.25rem;
          left: 1.25rem;
          display: flex;
          align-items: center;
          gap: 0.45rem;
          background: rgba(15, 23, 42, 0.7);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          padding: 0.35rem 0.7rem;
          border-radius: 9999px;
          color: #ffffff;
          font-size: 0.75rem;
          font-weight: 600;
          z-index: 20;
          transition: all 0.2s;
        }

        .pos-brand-badge:hover {
          background: rgba(15, 23, 42, 0.9);
          border-color: rgba(50, 96, 128, 0.4);
        }

        .pos-brand-inner {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #ffffff;
          color: #0f172a;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          font-size: 0.65rem;
        }

        .pos-brand-text {
          letter-spacing: 0.02em;
        }

        /* Modals */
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
          animation: posFadeIn 0.2s ease-out;
        }

        @keyframes posFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .pos-modal-card {
          width: 100%;
          max-width: 380px;
          background: #ffffff;
          border: 1px solid #e1e3e5;
          border-radius: 12px;
          padding: 1.5rem;
          box-shadow: 0 20px 45px rgba(0, 0, 0, 0.25);
          animation: posCardSlide 0.25s ease-out;
          max-height: 90vh;
          overflow-y: auto;
        }

        .pos-dev-modal-wide {
          max-width: 760px;
        }

        .pos-modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 1rem;
          padding-bottom: 0.5rem;
          border-bottom: 1px solid #f1f5f9;
        }

        .pos-modal-title {
          font-size: 1rem;
          font-weight: 750;
          color: #0f172a;
          margin: 0;
        }

        .pos-modal-close {
          background: #f1f5f9;
          border: none;
          color: #64748b;
          border-radius: 50%;
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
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

        /* Developer Console Grid */
        .pos-dev-console-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.5rem;
          margin-top: 0.5rem;
        }

        @media (max-width: 680px) {
          .pos-dev-console-grid {
            grid-template-columns: 1fr;
            gap: 1.25rem;
          }
          .pos-dev-list-col {
            border-top: 1px solid #e2e8f0;
            padding-top: 1rem;
          }
        }

        .pos-col-title {
          font-size: 0.8rem;
          font-weight: 700;
          color: #0f172a;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin: 0;
        }

        .pos-principal-photo-circle {
          width: 58px;
          height: 58px;
          border-radius: 50%;
          background: #f8fafc;
          border: 1.5px dashed #cbd5e1;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }

        .pos-photo-badge {
          position: absolute;
          bottom: -2px;
          right: -2px;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #326080;
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
          transition: transform 0.15s ease;
        }

        .pos-photo-badge:hover {
          transform: scale(1.1);
        }

        .pos-dev-list-scroll {
          max-height: 280px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          padding-right: 0.25rem;
        }

        .pos-principal-item {
          display: flex;
          align-items: center;
          gap: 0.65rem;
          padding: 0.5rem 0.65rem;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          transition: all 0.15s;
        }

        .pos-principal-item:hover {
          background: #f1f5f9;
          border-color: #cbd5e1;
        }

        .pos-principal-item-active {
          background: #f0fdf4;
          border-color: #22c55e;
          box-shadow: 0 0 0 1.5px rgba(34, 197, 94, 0.3);
        }

        .pos-principal-item-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: #326080;
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 0.8rem;
          shrink-0: 0;
          overflow: hidden;
        }

        .pos-icon-btn {
          background: transparent;
          border: none;
          padding: 0.3rem;
          border-radius: 5px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.15s ease;
        }

        .pos-icon-edit {
          color: #326080;
        }
        .pos-icon-edit:hover {
          background: #e0f2fe;
          color: #0369a1;
        }

        .pos-icon-del {
          color: #ef4444;
        }
        .pos-icon-del:hover {
          background: #fee2e2;
          color: #b91c1c;
        }
      `}</style>
    </div>
  );
}
