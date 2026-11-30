import { useState, useEffect, useRef } from "react";
import {
  getTeacherProfile,
  changeTeacherPassword,
  updateTeacherProfile,
} from "../../Api/Teacher_Portal_Api.js";
import toast from "react-hot-toast";
import {
  User,
  Phone,
  Mail,
  MapPin,
  GraduationCap,
  Briefcase,
  KeyRound,
  ShieldCheck,
  Save,
  CheckCircle2,
  Camera,
  Loader2,
  UploadCloud,
} from "lucide-react";

export default function TeacherProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Avatar upload state
  const fileInputRef = useRef(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(null);

  // Edit contact info state
  const [contactForm, setContactForm] = useState({
    phone: "",
    alternatePhone: "",
    address: "",
    city: "",
  });
  const [savingContact, setSavingContact] = useState(false);

  // Change Password state
  const [pwdForm, setPwdForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [savingPwd, setSavingPwd] = useState(false);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await getTeacherProfile();
      setProfile(data);
      setContactForm({
        phone: data?.phone || "",
        alternatePhone: data?.alternatePhone || "",
        address: data?.address || "",
        city: data?.city || "",
      });
    } catch (err) {
      toast.error(err.message || "Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleAvatarSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      return toast.error("Please select a valid image file (JPG, PNG, WEBP)");
    }
    if (file.size > 5 * 1024 * 1024) {
      return toast.error("Image file size must be less than 5MB");
    }

    setAvatarPreview(URL.createObjectURL(file));

    try {
      setUploadingAvatar(true);
      const formData = new FormData();
      formData.append("profileImage", file);

      const res = await updateTeacherProfile(formData);
      const newPhotoUrl = res.data?.profileImage;

      if (newPhotoUrl) {
        setProfile((prev) => ({ ...prev, profileImage: newPhotoUrl }));
        localStorage.setItem("userImage", newPhotoUrl);
        window.dispatchEvent(new Event("auth-changed"));
      }
      toast.success("Profile photo uploaded to Cloudinary successfully!");
    } catch (err) {
      toast.error(err.message || "Failed to upload photo");
      setAvatarPreview(null);
    } finally {
      setUploadingAvatar(false);
      // Reset input value so same file can be re-selected if needed
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    try {
      setSavingContact(true);
      await updateTeacherProfile(contactForm);
      toast.success("Contact details updated successfully!");
    } catch (err) {
      toast.error(err.message || "Failed to update profile");
    } finally {
      setSavingContact(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      return toast.error("New password and confirm password do not match");
    }
    if (pwdForm.newPassword.length < 6) {
      return toast.error("New password must be at least 6 characters");
    }

    try {
      setSavingPwd(true);
      await changeTeacherPassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      toast.success("Password changed successfully!");
      setPwdForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast.error(err.message || "Failed to change password");
    } finally {
      setSavingPwd(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-xs text-slate-400">Loading profile details...</div>;
  }

  const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";
  const displayAvatar =
    avatarPreview ||
    (profile?.profileImage
      ? profile.profileImage.startsWith("http")
        ? profile.profileImage
        : `${API_BASE}${profile.profileImage}`
      : null);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* ── Top Header with Circular Avatar Upload ── */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 sm:gap-4">
          {/* Avatar with Camera Overlay Trigger - Strict Circle */}
          <div className="relative group shrink-0">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white text-slate-700 border-2 border-slate-200 overflow-hidden flex items-center justify-center font-black text-xl shadow-xs relative">
              {displayAvatar ? (
                <img
                  src={displayAvatar}
                  alt={profile?.name || "Teacher"}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <span className="font-bold text-2xl text-slate-600">{profile?.name ? profile.name.charAt(0).toUpperCase() : "T"}</span>
              )}
              {uploadingAvatar && (
                <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-xs flex flex-col items-center justify-center text-white rounded-full">
                  <Loader2 size={20} className="animate-spin text-white" />
                  <span className="text-[9px] font-bold mt-1">Uploading...</span>
                </div>
              )}
            </div>

            {/* Camera Floating Button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingAvatar}
              className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center shadow-md border-2 border-white transition active:scale-95 cursor-pointer"
              title="Upload photo to Cloudinary"
            >
              <Camera size={13} />
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleAvatarSelect}
              accept="image/*"
              className="hidden"
            />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-tight">
                {profile?.name}
              </h1>
              <span className="inline-flex sm:hidden items-center gap-0.5 px-2 py-0.5 text-[10px] font-bold rounded-full bg-white text-slate-700 border border-slate-200">
                <ShieldCheck size={11} className="text-slate-600" /> Active
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {profile?.qualification || "Faculty Member"} • ID: {profile?.employeeId}
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingAvatar}
              className="text-[11px] font-semibold text-slate-800 hover:text-slate-900 hover:underline inline-flex items-center gap-1 mt-1 cursor-pointer"
            >
              <UploadCloud size={13} /> Change Profile Photo (Cloudinary)
            </button>
          </div>
        </div>

        <span className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-full bg-white text-slate-700 border border-slate-200 shrink-0">
          <ShieldCheck size={14} className="text-slate-600" /> Active Faculty Staff
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Column: Academic & Employment Credentials */}
        <div className="lg:col-span-2 space-y-4">
          {/* Academic Background */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 sm:p-5 space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
              <GraduationCap size={16} className="text-slate-700" /> Academic & Professional Background
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-slate-400 block text-[10px] font-bold uppercase">Highest Qualification</span>
                <span className="font-bold text-slate-900 mt-0.5 block">{profile?.qualification || "—"}</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-slate-400 block text-[10px] font-bold uppercase">Subject Specialization</span>
                <span className="font-bold text-slate-900 mt-0.5 block">{profile?.specialization || "—"}</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-slate-400 block text-[10px] font-bold uppercase">Graduating University / Institute</span>
                <span className="font-bold text-slate-900 mt-0.5 block">{profile?.university || "Punjab University"}</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-slate-400 block text-[10px] font-bold uppercase">Teaching Experience</span>
                <span className="font-bold text-slate-900 mt-0.5 block">{profile?.experience || "5+ Years"}</span>
              </div>
            </div>
          </div>

          {/* Institutional Record */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 sm:p-5 space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
              <Briefcase size={16} className="text-slate-700" /> Institutional Employment Record
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-slate-400 block text-[10px] font-bold uppercase">Designation / Subject</span>
                <span className="font-bold text-slate-900 mt-0.5 block">{profile?.subject || "Subject Specialist"}</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-slate-400 block text-[10px] font-bold uppercase">Joining Date</span>
                <span className="font-bold text-slate-900 mt-0.5 block">
                  {profile?.joiningDate ? new Date(profile.joiningDate).toLocaleDateString("en-GB") : "—"}
                </span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-slate-400 block text-[10px] font-bold uppercase">Employment Status</span>
                <span className="font-bold text-slate-900 mt-0.5 block">{profile?.employmentStatus || "Permanent"}</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-slate-400 block text-[10px] font-bold uppercase">Remuneration Basis</span>
                <span className="font-bold text-slate-900 capitalize mt-0.5 block">{profile?.salaryBasis || "Monthly"}</span>
              </div>
            </div>
          </div>

          {/* Editable Contact Info */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 sm:p-5 space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
              <Phone size={16} className="text-slate-700" /> Contact Details & Address
            </h3>

            <form onSubmit={handleContactSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Mobile Phone</label>
                  <input
                    type="text"
                    value={contactForm.phone}
                    onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Alternate Phone</label>
                  <input
                    type="text"
                    value={contactForm.alternatePhone}
                    onChange={(e) => setContactForm({ ...contactForm, alternatePhone: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Residential Address</label>
                  <input
                    type="text"
                    value={contactForm.address}
                    onChange={(e) => setContactForm({ ...contactForm, address: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={contactForm.city}
                    onChange={(e) => setContactForm({ ...contactForm, city: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={savingContact}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
                >
                  <Save size={14} /> {savingContact ? "Saving..." : "Update Contact"}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column: Account Security & Password Change */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 sm:p-5 space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
              <KeyRound size={16} className="text-slate-700" /> Change Login Password
            </h3>

            <form onSubmit={handlePasswordSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Current Password</label>
                <input
                  type="password"
                  required
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">New Password</label>
                <input
                  type="password"
                  required
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                  placeholder="At least 6 characters"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                  placeholder="Repeat new password"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <button
                type="submit"
                disabled={savingPwd}
                className="w-full mt-2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
              >
                <KeyRound size={14} /> {savingPwd ? "Updating..." : "Change Password"}
              </button>
            </form>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 text-xs text-slate-500 space-y-1.5">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-slate-600" /> Security Notice
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Your teacher account is authenticated with multi-level role protection. You have access strictly to your assigned academic sections.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
