import { useState, useEffect } from "react";
import {
  getParentOverview,
  changeParentPortalPassword,
} from "../../Api/Parent_Portal_Api.js";
import { resolveMediaUrl } from "./ChildSelectorBar.jsx";
import toast from "react-hot-toast";
import {
  User,
  Lock,
  ShieldCheck,
  Eye,
  EyeOff,
  Phone,
  School,
  Users,
} from "lucide-react";

export default function ParentProfile() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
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
      const res = await getParentOverview();
      setData(res);
    } catch (err) {
      toast.error(err.message || "Failed to load guardian profile");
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
      await changeParentPortalPassword(
        passwordForm.currentPassword,
        passwordForm.newPassword,
      );
      toast.success("Parent portal password updated!");
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err) {
      toast.error(err.message || "Failed to update password");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-44 bg-slate-200 rounded-2xl w-full" />
        <div className="h-64 bg-slate-200 rounded-2xl w-full" />
      </div>
    );
  }

  const parent = data?.parent || {};
  const children = data?.children || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
          Guardian Profile &amp; Security
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Verified guardian information, linked children, and account password
          settings
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-5">
            <div className="flex items-center gap-4 pb-5 border-b border-slate-100">
              <div className="w-16 h-16 rounded-full bg-indigo-50 border-2 border-indigo-200 flex items-center justify-center font-extrabold text-xl text-indigo-700 shrink-0">
                {(parent.name || "P").charAt(0).toUpperCase()}
              </div>
              <div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ShieldCheck size={11} /> Verified Guardian Account
                </span>
                <h2 className="text-lg font-extrabold text-slate-900 mt-1">
                  {parent.name}
                </h2>
                <p className="text-xs text-slate-500">{parent.schoolName}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-slate-400 font-medium flex items-center gap-1.5">
                  <Phone size={12} /> Registered Mobile
                </div>
                <div className="font-bold text-slate-800 text-sm mt-1">
                  {parent.phone || "—"}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-slate-400 font-medium flex items-center gap-1.5">
                  <User size={12} /> Guardian CNIC
                </div>
                <div className="font-bold text-slate-800 text-sm mt-1">
                  {parent.cnic || "Not registered"}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-slate-400 font-medium flex items-center gap-1.5">
                  <School size={12} /> School Contact
                </div>
                <div className="font-bold text-slate-800 text-sm mt-1">
                  {parent.schoolPhone || parent.schoolEmail || "Contact Office"}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-slate-400 font-medium flex items-center gap-1.5">
                  <Users size={12} /> Family Link Code
                </div>
                <div className="font-bold text-slate-800 text-sm mt-1">
                  {parent.familyCodes?.length > 0
                    ? parent.familyCodes.join(", ")
                    : "Matched via Guardian Contact"}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Linked Children ({children.length})
            </h3>
            <div className="divide-y divide-slate-100">
              {children.map((c) => {
                const photo = resolveMediaUrl(c.profileImage);
                return (
                  <div
                    key={c.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center text-xs font-bold text-slate-700 shrink-0">
                        {photo ? (
                          <img
                            src={photo}
                            alt={c.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          (c.firstName || c.name || "S").charAt(0).toUpperCase()
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-sm text-slate-900">
                          {c.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          Class {c.className}
                          {c.section ? ` (${c.section})` : ""} · Roll #
                          {c.rollNumber}
                        </div>
                      </div>
                    </div>
                    {c.siblingDiscountPercent > 0 && (
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {c.siblingDiscountPercent}% Sibling Disc.
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs h-fit">
          <div className="flex items-center gap-2 pb-4 mb-4 border-b border-slate-100">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center">
              <Lock size={15} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Change Password
              </h3>
              <p className="text-[11px] text-slate-500">
                Keep your account secure with a strong password
              </p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm((p) => ({
                      ...p,
                      currentPassword: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs outline-none focus:border-slate-900"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                New Password
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={passwordForm.newPassword}
                onChange={(e) =>
                  setPasswordForm((p) => ({
                    ...p,
                    newPassword: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs outline-none focus:border-slate-900"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Confirm New Password
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={passwordForm.confirmPassword}
                onChange={(e) =>
                  setPasswordForm((p) => ({
                    ...p,
                    confirmPassword: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs outline-none focus:border-slate-900"
                required
              />
            </div>

            <button
              type="submit"
              disabled={updating}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-60"
            >
              {updating ? "Updating Password..." : "Update Password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
