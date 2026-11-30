import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getPortalBioData, changePortalPassword } from "../../Api/Student_Portal_Api.js";
import toast from "react-hot-toast";
import {
  User,
  Lock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Calendar,
  Phone,
  Home,
  School,
  ClipboardCheck,
  ArrowRight,
  HeartPulse,
  Users,
} from "lucide-react";

export default function StudentProfile() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Password state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const res = await getPortalBioData();
      setData(res || null);
    } catch (err) {
      toast.error(err.message || "Failed to load profile details");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      return toast.error("New password and confirm password do not match");
    }
    if (passwordForm.newPassword.length < 6) {
      return toast.error("New password must be at least 6 characters");
    }

    try {
      setUpdating(true);
      await changePortalPassword(passwordForm.currentPassword, passwordForm.newPassword);
      toast.success("Password changed successfully!");
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast.error(err.message || "Failed to change password");
    } finally {
      setUpdating(false);
    }
  };

  const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";
  const photoUrl = data?.profileImage
    ? data.profileImage.startsWith("http")
      ? data.profileImage
      : `${API_BASE}${data.profileImage}`
    : null;

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-44 bg-slate-200 rounded-2xl w-full"></div>
        <div className="h-64 bg-slate-200 rounded-2xl w-full"></div>
      </div>
    );
  }

  const isLocked = Boolean(data?.isProfileCompleted);

  return (
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
            Student Profile &amp; Security
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            View your complete institutional records and update credentials
          </p>
        </div>

        <Link
          to="/student-portal/biodata"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-900 text-slate-900 hover:text-white transition w-fit"
        >
          <ClipboardCheck size={14} />
          {isLocked ? "View Official Bio-Data" : "Complete Bio-Data Form"}
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Student Profile Details */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 pb-6 border-b border-slate-100 text-center sm:text-left">
            <div className="w-24 h-24 rounded-full bg-white border-2 border-slate-200 overflow-hidden shrink-0 flex items-center justify-center shadow-xs">
              {photoUrl ? (
                <img src={photoUrl} alt={data?.fullName} className="w-full h-full object-cover rounded-full" />
              ) : (
                <User size={36} className="text-slate-400" />
              )}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-700 border border-slate-200">
                  <ShieldCheck size={12} className="text-slate-600" /> Student Account
                </span>
                {isLocked ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-700 border border-slate-200">
                    <CheckCircle2 size={12} className="text-emerald-600" /> Bio-Data Locked
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-700 border border-slate-200">
                    <AlertCircle size={12} className="text-amber-600" /> Bio-Data Pending
                  </span>
                )}
              </div>
              <h2 className="text-xl font-bold text-slate-900">{data?.fullName || "Student"}</h2>
              <p className="text-xs text-slate-500">
                Class: <strong className="text-slate-700">{data?.className} - {data?.section}</strong> •
                Roll No: <strong className="text-slate-700">#{data?.rollNumber}</strong>
              </p>
            </div>
          </div>

          {/* Academic & Identity Cards */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Academic &amp; Identification
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-slate-400 font-semibold block mb-0.5">Roll Number</span>
                <span className="font-bold text-slate-800 text-sm">{data?.rollNumber || "N/A"}</span>
              </div>

              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-slate-400 font-semibold block mb-0.5">Admission Number</span>
                <span className="font-bold text-slate-800 text-sm">{data?.admissionNumber || "N/A"}</span>
              </div>

              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-slate-400 font-semibold block mb-0.5">B-Form / CNIC</span>
                <span className="font-bold text-slate-800 text-sm">{data?.CNIC || "—"}</span>
              </div>

              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-slate-400 font-semibold block mb-0.5">Date of Birth</span>
                <span className="font-bold text-slate-800 text-sm">{data?.dateOfBirth || "—"}</span>
              </div>
            </div>
          </div>

          {/* Personal & Social Details */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Personal Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-slate-400 font-semibold block mb-0.5">Gender</span>
                <span className="font-bold text-slate-800 text-sm capitalize">{data?.gender || "N/A"}</span>
              </div>

              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-slate-400 font-semibold block mb-0.5">Blood Group</span>
                <span className="font-bold text-slate-800 text-sm">{data?.bloodGroup || "—"}</span>
              </div>

              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-slate-400 font-semibold block mb-0.5">Religion / Nationality</span>
                <span className="font-bold text-slate-800 text-sm">
                  {data?.religion || "Islam"} ({data?.nationality || "Pakistani"})
                </span>
              </div>
            </div>
          </div>

          {/* Parent & Contact Details */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Parent &amp; Guardian Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-slate-400 font-semibold block mb-0.5">Father / Guardian</span>
                <span className="font-bold text-slate-800 text-sm">{data?.guardian?.name || "N/A"}</span>
              </div>

              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-slate-400 font-semibold block mb-0.5">Mother&apos;s Name</span>
                <span className="font-bold text-slate-800 text-sm">{data?.motherName || "—"}</span>
              </div>

              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-slate-400 font-semibold block mb-0.5">Guardian Phone</span>
                <span className="font-bold text-slate-800 text-sm">{data?.guardian?.phone || "N/A"}</span>
              </div>

              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-slate-400 font-semibold block mb-0.5">Guardian CNIC</span>
                <span className="font-bold text-slate-800 text-sm">{data?.guardian?.cnic || "—"}</span>
              </div>

              <div className="sm:col-span-2 p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-slate-400 font-semibold block mb-0.5">Residential Address</span>
                <span className="font-bold text-slate-800 text-sm">
                  {data?.address ? `${data.address}, ${data.city || ""}` : "—"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (1 Col): Security / Change Password */}
        <div className="space-y-6">
          {/* Bio-Data Quick Status Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <ClipboardCheck className="w-4 h-4 text-slate-900" />
              <h3 className="font-bold text-slate-800 text-sm">Bio-Data Status</h3>
            </div>

            {isLocked ? (
              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-xl bg-white border border-slate-200 text-slate-800">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 size={14} className="text-emerald-600" />
                    Verified &amp; Saved
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Your institutional record is locked. To request any edits, contact the school office.
                  </p>
                </div>
                <Link
                  to="/student-portal/biodata"
                  className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition"
                >
                  View Bio-Data Record <ArrowRight size={13} />
                </Link>
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-xl bg-white border border-slate-200 text-slate-800">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertCircle size={14} className="text-amber-600" />
                    Form Incomplete
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Please submit your bio-data once to complete your admission profile in the database.
                  </p>
                </div>
                <Link
                  to="/student-portal/biodata"
                  className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white shadow-xs transition"
                >
                  Fill Bio-Data Now <ArrowRight size={13} />
                </Link>
              </div>
            )}
          </div>

          {/* Change Password Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Lock className="w-4 h-4 text-slate-900" />
              <h3 className="font-bold text-slate-800 text-sm">Change Password</h3>
            </div>

            <p className="text-[11px] text-slate-500">
              Default password is <strong>123456</strong>. You can update it anytime to secure your account.
            </p>

            <form onSubmit={handlePasswordSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Current Password</label>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))
                  }
                  placeholder="Enter current password"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">New Password</label>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))
                  }
                  placeholder="At least 6 characters"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Confirm New Password</label>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))
                  }
                  placeholder="Re-enter new password"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[11px] text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
                >
                  {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                  {showPassword ? "Hide password" : "Show password"}
                </button>
              </div>

              <button
                type="submit"
                disabled={updating}
                className="w-full mt-2 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-bold rounded-xl shadow-xs transition cursor-pointer"
              >
                {updating ? "Updating..." : "Update Password"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
