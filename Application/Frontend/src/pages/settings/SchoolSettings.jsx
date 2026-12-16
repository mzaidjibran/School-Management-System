import { useState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import {
  Building2,
  Upload,
  Palette,
  Save,
  MapPin,
  Phone,
  Mail,
  Stamp,
  Percent,
  Check,
  Trash2,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../auth/useAuth.js";
import { updateSchoolSettings, getCurrentUser } from "../../Api/Auth_Api.js";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

const COLOR_PRESETS = [
  { name: "Classic Navy", hex: "#1a446c" },
  { name: "Royal Indigo", hex: "#3730a3" },
  { name: "Slate Steel", hex: "#326080" },
  { name: "Forest Emerald", hex: "#065f46" },
  { name: "Academic Maroon", hex: "#881337" },
  { name: "Charcoal Executive", hex: "#1e293b" },
];

const resolveUrl = (val) => {
  if (!val) return "";
  if (
    val.startsWith("http://") ||
    val.startsWith("https://") ||
    val.startsWith("blob:") ||
    val.startsWith("data:")
  ) {
    return val;
  }
  return `${API_BASE}${val.startsWith("/") ? "" : "/"}${val}`;
};

export default function SchoolSettings() {
  const auth = useAuth();
  const logoInputRef = useRef(null);
  const stampInputRef = useRef(null);

  const [schoolName, setSchoolName] = useState(auth.schoolName || "");
  const [schoolAddress, setSchoolAddress] = useState(auth.schoolAddress || "");
  const [schoolPhone, setSchoolPhone] = useState(auth.schoolPhone || "");
  const [schoolEmail, setSchoolEmail] = useState(auth.schoolEmail || "");
  const [schoolBrandColor, setSchoolBrandColor] = useState(
    auth.schoolBrandColor || "#1a446c",
  );
  const [siblingDiscountPercent, setSiblingDiscountPercent] = useState(
    auth.siblingDiscountPercent ?? 10,
  );

  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(resolveUrl(auth.schoolLogo));
  const [removeLogo, setRemoveLogo] = useState(false);

  const [stampFile, setStampFile] = useState(null);
  const [stampPreview, setStampPreview] = useState(
    resolveUrl(auth.schoolStamp),
  );
  const [removeStamp, setRemoveStamp] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function syncLatest() {
      try {
        const res = await getCurrentUser();
        const u = res?.data;
        if (!active || !u) return;
        setSchoolName(u.schoolName || "");
        setSchoolAddress(u.schoolAddress || "");
        setSchoolPhone(u.schoolPhone || "");
        setSchoolEmail(u.schoolEmail || "");
        setSchoolBrandColor(u.schoolBrandColor || "#1a446c");
        setSiblingDiscountPercent(
          typeof u.siblingDiscountPercent === "number"
            ? u.siblingDiscountPercent
            : 10,
        );
        setLogoPreview(resolveUrl(u.schoolLogo));
        setStampPreview(resolveUrl(u.schoolStamp));
        localStorage.setItem("user", JSON.stringify(u));
        window.dispatchEvent(new Event("auth-changed"));
      } catch (err) {
        console.error("Failed to sync school settings:", err);
      } finally {
        if (active) setLoading(false);
      }
    }
    syncLatest();
    return () => {
      active = false;
    };
  }, []);

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Logo image must be under 5MB");
      return;
    }
    setLogoFile(file);
    setRemoveLogo(false);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleStampChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Stamp/Signature image must be under 5MB");
      return;
    }
    setStampFile(file);
    setRemoveStamp(false);
    setStampPreview(URL.createObjectURL(file));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!schoolName.trim()) {
      toast.error("School Name is required");
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("schoolName", schoolName.trim());
      formData.append("schoolAddress", schoolAddress.trim());
      formData.append("schoolPhone", schoolPhone.trim());
      formData.append("schoolEmail", schoolEmail.trim());
      formData.append("schoolBrandColor", schoolBrandColor || "#1a446c");
      formData.append(
        "siblingDiscountPercent",
        String(Math.max(0, Math.min(100, Number(siblingDiscountPercent) || 0))),
      );
      if (logoFile) formData.append("schoolLogo", logoFile);
      if (removeLogo) formData.append("removeLogo", "true");
      if (stampFile) formData.append("schoolStamp", stampFile);
      if (removeStamp) formData.append("removeStamp", "true");

      const res = await updateSchoolSettings(formData);
      if (res?.data) {
        localStorage.setItem("user", JSON.stringify(res.data));
        window.dispatchEvent(new Event("auth-changed"));
        setLogoFile(null);
        setStampFile(null);
        setRemoveLogo(false);
        setRemoveStamp(false);
        setLogoPreview(resolveUrl(res.data.schoolLogo));
        setStampPreview(resolveUrl(res.data.schoolStamp));
      }
      toast.success("White-label school branding saved to database!");
    } catch (err) {
      toast.error(err.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-slate-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-slate-400 mb-0.5">Dashboard / Settings</p>
          <h1 className="text-xl font-bold text-slate-900">
            White-Label School Branding & Settings
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Customize your institution's identity — automatically applied to ID
            Cards, Certificates, Result Cards & Fee Receipts.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
      >
        {/* Left Form Column */}
        <div className="lg:col-span-7 space-y-4">
          {/* School Identity */}
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
              <Building2 size={16} className="text-slate-500 stroke-[1.75]" />
              <h2 className="text-sm font-bold text-slate-800">
                Institution Details
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  School Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="e.g. The Educators Grammar School"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-slate-300"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  <span className="inline-flex items-center gap-1">
                    <Phone size={12} className="text-slate-400" /> Contact Phone
                  </span>
                </label>
                <input
                  type="text"
                  value={schoolPhone}
                  onChange={(e) => setSchoolPhone(e.target.value)}
                  placeholder="+92 300 1234567"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  <span className="inline-flex items-center gap-1">
                    <Mail size={12} className="text-slate-400" /> Official Email
                  </span>
                </label>
                <input
                  type="email"
                  value={schoolEmail}
                  onChange={(e) => setSchoolEmail(e.target.value)}
                  placeholder="info@yourschool.edu.pk"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-slate-300"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={12} className="text-slate-400" /> Campus
                    Address
                  </span>
                </label>
                <input
                  type="text"
                  value={schoolAddress}
                  onChange={(e) => setSchoolAddress(e.target.value)}
                  placeholder="Main Boulevard, Model Town, Lahore"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-slate-300"
                />
              </div>
            </div>
          </div>

          {/* Logo & Principal Stamp Uploads */}
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
              <Stamp size={16} className="text-slate-500 stroke-[1.75]" />
              <h2 className="text-sm font-bold text-slate-800">
                School Logo & Principal Stamp / Signature
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* School Logo */}
              <div className="border border-dashed border-slate-300 rounded-xl p-4 flex flex-col items-center justify-between text-center bg-slate-50/40">
                <span className="text-xs font-bold text-slate-700 mb-2">
                  School Emblem / Logo
                </span>
                {logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="School Logo"
                    className="w-20 h-20 rounded-xl object-contain bg-white border border-slate-200 p-1.5 mb-3"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 mb-3">
                    <Building2 size={28} />
                  </div>
                )}
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleLogoChange}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload size={13} /> Upload Logo
                  </button>
                  {logoPreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setLogoFile(null);
                        setLogoPreview("");
                        setRemoveLogo(true);
                      }}
                      className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      title="Remove Logo"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>

              {/* Principal Stamp / Signature */}
              <div className="border border-dashed border-slate-300 rounded-xl p-4 flex flex-col items-center justify-between text-center bg-slate-50/40">
                <span className="text-xs font-bold text-slate-700 mb-2">
                  Principal Stamp / Signature
                </span>
                {stampPreview ? (
                  <img
                    src={stampPreview}
                    alt="Principal Stamp"
                    className="w-28 h-20 rounded-xl object-contain bg-white border border-slate-200 p-1.5 mb-3"
                  />
                ) : (
                  <div className="w-28 h-20 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 mb-3">
                    <Stamp size={26} />
                  </div>
                )}
                <input
                  ref={stampInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleStampChange}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => stampInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload size={13} /> Upload Stamp
                  </button>
                  {stampPreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setStampFile(null);
                        setStampPreview("");
                        setRemoveStamp(true);
                      }}
                      className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      title="Remove Stamp"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-slate-400 mt-2">
                  Transparent PNG looks sharpest on Certificates & Result Cards
                </p>
              </div>
            </div>
          </div>

          {/* Brand Color & Sibling Discount Policy */}
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
              <Palette size={16} className="text-slate-500 stroke-[1.75]" />
              <h2 className="text-sm font-bold text-slate-800">
                Brand Accent Color & Family Discount Policy
              </h2>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-600">
                Primary Document & Brand Color
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                {COLOR_PRESETS.map((preset) => {
                  const active =
                    schoolBrandColor.toLowerCase() === preset.hex.toLowerCase();
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() => setSchoolBrandColor(preset.hex)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                        active
                          ? "border-slate-900 bg-slate-50 text-slate-900 shadow-2xs"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full flex items-center justify-center text-white"
                        style={{ backgroundColor: preset.hex }}
                      >
                        {active && <Check size={10} />}
                      </span>
                      {preset.name}
                    </button>
                  );
                })}

                <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 cursor-pointer">
                  <input
                    type="color"
                    value={schoolBrandColor}
                    onChange={(e) => setSchoolBrandColor(e.target.value)}
                    className="w-5 h-5 rounded border-0 cursor-pointer bg-transparent"
                  />
                  <span className="font-mono uppercase">
                    {schoolBrandColor}
                  </span>
                </label>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                <span className="inline-flex items-center gap-1">
                  <Percent size={12} className="text-slate-400" /> Default
                  Sibling Fee Discount (%)
                </span>
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={siblingDiscountPercent}
                  onChange={(e) => setSiblingDiscountPercent(e.target.value)}
                  className="w-28 px-3 py-2 text-sm font-bold border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-slate-300"
                />
                <p className="text-xs text-slate-500">
                  Automatically applied to 2nd, 3rd & additional siblings when
                  generating combined family fees.
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl text-white text-sm font-semibold shadow-sm hover:opacity-95 transition inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
              style={{ backgroundColor: schoolBrandColor || "#1a446c" }}
            >
              {saving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              {saving ? "Saving Branding..." : "Save Branding Settings"}
            </button>
          </div>
        </div>

        {/* Right Live Preview Column */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Live Document Preview
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                <ShieldCheck size={13} /> Auto-Synced
              </span>
            </div>

            <div className="p-5 bg-slate-50/70">
              {/* Simulated Official Document (Certificate / Result Card / Receipt) */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                <div
                  className="p-4 text-white flex items-center gap-3"
                  style={{ backgroundColor: schoolBrandColor || "#1a446c" }}
                >
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="Logo preview"
                      className="w-12 h-12 rounded-lg object-contain bg-white p-1 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-white/15 border border-white/25 flex items-center justify-center font-bold text-lg shrink-0">
                      {(schoolName || "S")[0].toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm leading-tight truncate">
                      {schoolName || "Your School Name"}
                    </h3>
                    <p className="text-[11px] text-white/80 truncate mt-0.5">
                      {schoolAddress || "Campus Address goes here"}
                    </p>
                    {(schoolPhone || schoolEmail) && (
                      <p className="text-[10px] text-white/70 truncate mt-0.5">
                        {[schoolPhone, schoolEmail].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs border-b border-slate-100 pb-2">
                    <span className="font-bold text-slate-700">
                      Official Receipt / Report Card
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                      style={{ backgroundColor: schoolBrandColor || "#1a446c" }}
                    >
                      VERIFIED
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-slate-50 p-2 rounded-lg">
                      <div className="text-slate-400">Student</div>
                      <div className="font-semibold text-slate-800">
                        Ali Ahmed · Grade 8
                      </div>
                    </div>
                    <div className="bg-slate-50 p-2 rounded-lg">
                      <div className="text-slate-400">Sibling Discount</div>
                      <div className="font-semibold text-emerald-700">
                        {siblingDiscountPercent || 0}% Active Policy
                      </div>
                    </div>
                  </div>

                  {/* Principal Stamp Area */}
                  <div className="pt-3 flex items-end justify-between border-t border-slate-100">
                    <div className="text-[10px] text-slate-400">
                      Issued via EasySMS
                    </div>
                    <div className="text-center">
                      {stampPreview ? (
                        <img
                          src={stampPreview}
                          alt="Stamp preview"
                          className="h-10 mx-auto object-contain mb-1"
                        />
                      ) : (
                        <div className="h-8 border-b border-dashed border-slate-300 w-28 mb-1" />
                      )}
                      <div className="text-[10px] font-bold text-slate-700 uppercase">
                        Principal Stamp & Signature
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 mt-3 leading-relaxed">
                These branding settings automatically apply to{" "}
                <strong className="text-slate-700">Student ID Cards</strong>,{" "}
                <strong className="text-slate-700">Certificates & SLC</strong>,{" "}
                <strong className="text-slate-700">
                  Result Cards / Gazette
                </strong>
                , <strong className="text-slate-700">Fee Receipts</strong>, and{" "}
                <strong className="text-slate-700">
                  Combined Family Challans
                </strong>
                .
              </p>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
