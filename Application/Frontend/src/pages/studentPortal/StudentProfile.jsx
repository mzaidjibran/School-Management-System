import { useState, useEffect } from "react";
import { getPortalDashboard, changePortalPassword } from "../../Api/Student_Portal_Api.js";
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
      const res = await getPortalDashboard();
      setData(res?.student || null);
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

  return (
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
          Student Profile & Security
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Manage your personal details and account credentials
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Student Profile Details */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 pb-6 border-b border-slate-100 text-center sm:text-left">
            <div className="w-24 h-24 rounded-2xl bg-slate-100 border-2 border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
              {photoUrl ? (
                <img src={photoUrl} alt={data?.name} className="w-full h-full object-cover" />
              ) : (
                <User size={36} className="text-slate-400" />
              )}
            </div>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#326080]/10 text-[#326080]">
                <ShieldCheck size={12} /> Active Student Account
              </div>
              <h2 className="text-xl font-bold text-slate-900">{data?.name}</h2>
              <p className="text-xs text-slate-500">
                Class: <strong className="text-slate-700">{data?.className} - {data?.section}</strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-400 font-semibold block mb-1">Roll Number</span>
              <span className="font-bold text-slate-800 text-sm">{data?.rollNumber || "N/A"}</span>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-400 font-semibold block mb-1">Admission Number</span>
              <span className="font-bold text-slate-800 text-sm">{data?.admissionNumber || "N/A"}</span>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-400 font-semibold block mb-1">Gender</span>
              <span className="font-bold text-slate-800 text-sm capitalize">{data?.gender || "N/A"}</span>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-400 font-semibold block mb-1">Blood Group</span>
              <span className="font-bold text-slate-800 text-sm">{data?.bloodGroup || "N/A"}</span>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-400 font-semibold block mb-1">Guardian Name</span>
              <span className="font-bold text-slate-800 text-sm">{data?.guardianName || "N/A"}</span>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-400 font-semibold block mb-1">Guardian Phone</span>
              <span className="font-bold text-slate-800 text-sm">{data?.guardianPhone || "N/A"}</span>
            </div>
          </div>
        </div>

        {/* Right Column (1 Col): Change Password Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Lock className="w-4 h-4 text-[#326080]" />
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
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#326080]"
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
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#326080]"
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
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#326080]"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-[11px] text-slate-500 hover:text-slate-800 flex items-center gap-1"
              >
                {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                {showPassword ? "Hide password" : "Show password"}
              </button>
            </div>

            <button
              type="submit"
              disabled={updating}
              className="w-full mt-2 py-2.5 px-4 bg-[#326080] hover:bg-[#254961] disabled:opacity-60 text-white font-bold rounded-xl shadow-xs transition"
            >
              {updating ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
