import { useState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import {
  getPortalBioData,
  submitPortalBioData,
} from "../../Api/Student_Portal_Api.js";
import {
  User,
  ShieldCheck,
  Lock,
  Camera,
  AlertCircle,
  CheckCircle2,
  Phone,
  Mail,
  MapPin,
  HeartPulse,
  GraduationCap,
  Users,
  Printer,
  Calendar,
  AlertTriangle,
  Loader2,
  FileCheck,
  Building2,
  Sparkles,
} from "lucide-react";

export default function StudentBioData() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [submittedDate, setSubmittedDate] = useState(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [studentMeta, setStudentMeta] = useState(null);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    gender: "male",
    bloodGroup: "",
    cnic: "",
    religion: "Islam",
    nationality: "Pakistani",
    phone: "",
    email: "",
    address: "",
    city: "",
    guardianName: "",
    guardianRelationship: "father",
    motherName: "",
    guardianPhone: "",
    guardianCnic: "",
    guardianEmail: "",
    previousSchool: "",
    emergencyName: "",
    emergencyPhone: "",
    medicalInfo: "",
  });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    loadBioData();
  }, []);

  const loadBioData = async () => {
    try {
      setLoading(true);
      const res = await getPortalBioData();
      if (res) {
        setStudentMeta(res);
        setIsLocked(Boolean(res.isProfileCompleted));
        setSubmittedDate(res.profileSubmittedAt || null);

        setForm({
          firstName: res.firstName || "",
          lastName: res.lastName || "",
          dateOfBirth: res.dateOfBirth || "",
          gender: res.gender || "male",
          bloodGroup: res.bloodGroup || "",
          cnic: res.CNIC || "",
          religion: res.religion || "Islam",
          nationality: res.nationality || "Pakistani",
          phone: res.phone || "",
          email: res.email || "",
          address: res.address || "",
          city: res.city || "",
          guardianName: res.guardian?.name || "",
          guardianRelationship: res.guardian?.relationship || "father",
          motherName: res.motherName || "",
          guardianPhone: res.guardian?.phone || "",
          guardianCnic: res.guardian?.cnic || "",
          guardianEmail: res.guardian?.email || "",
          previousSchool: res.previousSchool || "",
          emergencyName: res.emergencyName || "",
          emergencyPhone: res.emergencyPhone || "",
          medicalInfo: res.medicalInfo || "",
        });

        if (res.profileImage) {
          const API_BASE =
            import.meta.env.VITE_API_BASE || "http://localhost:5000";
          setImagePreview(
            res.profileImage.startsWith("http")
              ? res.profileImage
              : `${API_BASE}${res.profileImage}`,
          );
        }
      }
    } catch (err) {
      toast.error(err.message || "Failed to load bio-data");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    if (isLocked) return;
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    if (isLocked) return;
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      return toast.error("Only JPG, PNG or WEBP image files are allowed.");
    }
    if (file.size > 3 * 1024 * 1024) {
      return toast.error("Image size must be less than 3MB.");
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handlePreSubmitCheck = (e) => {
    e.preventDefault();
    if (isLocked) return;

    if (!form.firstName.trim()) {
      return toast.error("Student First Name is required.");
    }
    if (!form.dateOfBirth) {
      return toast.error("Date of Birth is required.");
    }
    if (!form.guardianName.trim()) {
      return toast.error("Father / Guardian Name is required.");
    }
    if (!form.guardianPhone.trim()) {
      return toast.error("Guardian Mobile Phone number is required.");
    }

    // Open confirmation warning modal
    setConfirmModalOpen(true);
  };

  const handleFinalSubmit = async () => {
    try {
      setSubmitting(true);
      const formData = new FormData();

      Object.keys(form).forEach((key) => {
        if (form[key] !== null && form[key] !== undefined) {
          formData.append(key, form[key]);
        }
      });

      if (imageFile) {
        formData.append("profileImage", imageFile);
      }

      await submitPortalBioData(formData);
      toast.success("Bio-Data submitted successfully and locked!");
      setConfirmModalOpen(false);
      setIsLocked(true);
      setSubmittedDate(new Date().toISOString());
      await loadBioData();
    } catch (err) {
      toast.error(err.message || "Failed to submit bio-data");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrintRecord = () => {
    if (!studentMeta) return;

    const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";
    const logoUrl = studentMeta.schoolLogo
      ? studentMeta.schoolLogo.startsWith("http")
        ? studentMeta.schoolLogo
        : `${API_BASE}${studentMeta.schoolLogo}`
      : "";

    const photoUrl = imagePreview || "";

    const printHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Student Bio-Data Record - ${form.firstName} ${form.lastName}</title>
          <style>
            @page { size: A4 portrait; margin: 15mm; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; margin: 0; padding: 0; }
            .sheet { border: 2px solid #0f172a; border-radius: 8px; padding: 24px; }
            .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 20px; }
            .school-brand { display: flex; align-items: center; gap: 14px; }
            .logo { width: 56px; height: 56px; object-fit: contain; }
            .school-title { font-size: 20px; font-weight: 800; color: #0f172a; margin: 0; }
            .doc-subtitle { font-size: 11px; color: #64748b; margin: 2px 0 0; text-transform: uppercase; letter-spacing: 0.5px; }
            .student-hero { display: flex; justify-content: space-between; align-items: center; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 14px 18px; margin-bottom: 20px; }
            .hero-details { font-size: 12px; line-height: 1.7; }
            .hero-photo { width: 80px; height: 95px; object-fit: cover; border: 1px solid #cbd5e1; border-radius: 4px; }
            .sec-title { font-size: 12px; font-weight: 700; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 4px; margin: 18px 0 10px; }
            .grid-table { width: 100%; border-collapse: collapse; font-size: 11.5px; margin-bottom: 12px; }
            .grid-table td { padding: 6px 10px; border: 1px solid #e2e8f0; }
            .label-cell { font-weight: 600; background: #f1f5f9; width: 25%; color: #475569; }
            .val-cell { width: 25%; font-weight: 500; color: #0f172a; }
            .signatures { display: flex; justify-content: space-between; margin-top: 55px; padding-top: 15px; }
            .sig-box { width: 170px; border-top: 1px dashed #94a3b8; text-align: center; font-size: 11px; font-weight: 600; padding-top: 6px; color: #475569; }
          </style>
        </head>
        <body>
          <div class="sheet">
            <div class="header">
              <div class="school-brand">
                ${logoUrl ? `<img class="logo" src="${logoUrl}" />` : ""}
                <div>
                  <h1 class="school-title">${studentMeta.schoolName || "School ERP"}</h1>
                  <p class="doc-subtitle">Official Student Admission &amp; Bio-Data Form</p>
                </div>
              </div>
              <div style="text-align: right; font-size: 11px; color: #64748b;">
                <strong>Record Status:</strong> VERIFIED &amp; LOCKED<br/>
                Date: ${new Date().toLocaleDateString()}
              </div>
            </div>

            <div class="student-hero">
              <div class="hero-details">
                <div><strong>Student Name:</strong> ${form.firstName} ${form.lastName}</div>
                <div><strong>Class &amp; Section:</strong> ${studentMeta.className} (${studentMeta.section})</div>
                <div><strong>Roll Number:</strong> ${studentMeta.rollNumber} | <strong>Adm No:</strong> ${studentMeta.admissionNumber}</div>
                <div><strong>Submission Date:</strong> ${submittedDate ? new Date(submittedDate).toLocaleDateString() : "Recorded"}</div>
              </div>
              ${photoUrl ? `<img class="hero-photo" src="${photoUrl}" />` : ""}
            </div>

            <div class="sec-title">1. Personal Details</div>
            <table class="grid-table">
              <tr>
                <td class="label-cell">Date of Birth</td>
                <td class="val-cell">${form.dateOfBirth || "—"}</td>
                <td class="label-cell">Gender</td>
                <td class="val-cell" style="text-transform: capitalize;">${form.gender || "—"}</td>
              </tr>
              <tr>
                <td class="label-cell">B-Form / CNIC</td>
                <td class="val-cell">${form.cnic || "—"}</td>
                <td class="label-cell">Blood Group</td>
                <td class="val-cell">${form.bloodGroup || "—"}</td>
              </tr>
              <tr>
                <td class="label-cell">Religion</td>
                <td class="val-cell">${form.religion || "—"}</td>
                <td class="label-cell">Nationality</td>
                <td class="val-cell">${form.nationality || "—"}</td>
              </tr>
            </table>

            <div class="sec-title">2. Contact &amp; Residential Information</div>
            <table class="grid-table">
              <tr>
                <td class="label-cell">Student Mobile</td>
                <td class="val-cell">${form.phone || "—"}</td>
                <td class="label-cell">Student Email</td>
                <td class="val-cell">${form.email || "—"}</td>
              </tr>
              <tr>
                <td class="label-cell">Residential Address</td>
                <td class="val-cell" colspan="3">${form.address || "—"}, ${form.city || ""}</td>
              </tr>
            </table>

            <div class="sec-title">3. Parent / Guardian Information</div>
            <table class="grid-table">
              <tr>
                <td class="label-cell">Father / Guardian</td>
                <td class="val-cell">${form.guardianName || "—"}</td>
                <td class="label-cell">Relationship</td>
                <td class="val-cell" style="text-transform: capitalize;">${form.guardianRelationship || "—"}</td>
              </tr>
              <tr>
                <td class="label-cell">Mother's Name</td>
                <td class="val-cell">${form.motherName || "—"}</td>
                <td class="label-cell">Guardian Phone</td>
                <td class="val-cell">${form.guardianPhone || "—"}</td>
              </tr>
              <tr>
                <td class="label-cell">Guardian CNIC</td>
                <td class="val-cell">${form.guardianCnic || "—"}</td>
                <td class="label-cell">Guardian Email</td>
                <td class="val-cell">${form.guardianEmail || "—"}</td>
              </tr>
            </table>

            <div class="sec-title">4. Academic &amp; Emergency Details</div>
            <table class="grid-table">
              <tr>
                <td class="label-cell">Previous School</td>
                <td class="val-cell" colspan="3">${form.previousSchool || "—"}</td>
              </tr>
              <tr>
                <td class="label-cell">Emergency Contact</td>
                <td class="val-cell">${form.emergencyName || "—"}</td>
                <td class="label-cell">Emergency Phone</td>
                <td class="val-cell">${form.emergencyPhone || "—"}</td>
              </tr>
              <tr>
                <td class="label-cell">Medical Conditions</td>
                <td class="val-cell" colspan="3">${form.medicalInfo || "None Reported"}</td>
              </tr>
            </table>

            <div class="signatures">
              <div class="sig-box">Student Signature</div>
              <div class="sig-box">Parent / Guardian Signature</div>
              <div class="sig-box">Principal / Registrar Signature</div>
            </div>
          </div>
        </body>
      </html>
    `;

    const printWin = window.open("", "_blank");
    if (printWin) {
      printWin.document.write(printHtml);
      printWin.document.close();
      printWin.focus();
      setTimeout(() => {
        printWin.print();
        printWin.close();
      }, 350);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-28 bg-slate-200 rounded-2xl w-full"></div>
        <div className="h-96 bg-slate-200 rounded-2xl w-full"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10">
      {/* ── Page Header & Status Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Official Student Bio-Data Form
            </h1>
            {isLocked ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                <CheckCircle2 size={12} /> Verified &amp; Locked
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                <AlertTriangle size={12} /> Submission Pending
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Class:{" "}
            <strong className="text-slate-800">{studentMeta?.className}</strong>{" "}
            • Section:{" "}
            <strong className="text-slate-800">{studentMeta?.section}</strong> •
            Roll No:{" "}
            <strong className="text-slate-800">
              #{studentMeta?.rollNumber}
            </strong>
          </p>
        </div>

        {isLocked && (
          <button
            type="button"
            onClick={handlePrintRecord}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white shadow-xs transition cursor-pointer"
          >
            <Printer size={15} /> Print Bio-Data Record
          </button>
        )}
      </div>

      {/* ── Lock Status Notice Banner ── */}
      {isLocked ? (
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-emerald-200 text-slate-800 flex items-start gap-3 shadow-2xs">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0 mt-0.5">
            <Lock size={18} />
          </div>
          <div className="text-xs space-y-1">
            <div className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
              <span>Student Profile Form Submitted &amp; Verified</span>
            </div>
            <p className="text-slate-600">
              Your official profile details were submitted on{" "}
              <strong>
                {submittedDate
                  ? new Date(submittedDate).toLocaleDateString()
                  : "Record"}
              </strong>{" "}
              and recorded into school database. If you require any official
              corrections (e.g., address change or legal name update), please
              contact your school administration office.
            </p>
          </div>
        </div>
      ) : (
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-amber-200 text-slate-800 flex items-start gap-3 shadow-2xs">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0 mt-0.5">
            <AlertCircle size={18} />
          </div>
          <div className="text-xs space-y-1">
            <div className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
              <span>Complete Your Profile Details</span>
            </div>
            <p className="text-slate-600">
              Please enter your full information carefully. Ensure accurate
              spelling, B-Form / CNIC, and phone numbers.
              <strong className="text-slate-900">
                {" "}
                You can only submit this form once.
              </strong>
            </p>
          </div>
        </div>
      )}

      {/* ── Main Bio-Data Form ── */}
      <form onSubmit={handlePreSubmitCheck} className="space-y-6">
        {/* SECTION 1: Personal Details */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-900 flex items-center justify-center">
                <User size={15} />
              </div>
              <h3 className="font-bold text-slate-800 text-sm">
                1. Personal Information
              </h3>
            </div>
            {isLocked && (
              <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1">
                <Lock size={11} /> Locked
              </span>
            )}
          </div>

          {/* Photo Upload Circle - Strictly Circular */}
          <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl bg-white border border-slate-200">
            <div className="relative w-24 h-24 rounded-full bg-white border-2 border-slate-200 overflow-hidden flex items-center justify-center shadow-xs shrink-0">
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Student Preview"
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <User size={40} className="text-slate-300" />
              )}
              {!isLocked && (
                <label
                  htmlFor="bio-photo-input"
                  className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center shadow-xs cursor-pointer transition border border-white"
                  title="Upload Passport Size Photo"
                >
                  <Camera size={14} />
                  <input
                    id="bio-photo-input"
                    type="file"
                    accept="image/*"
                    ref={fileInputRef}
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            <div className="text-center sm:text-left space-y-1">
              <div className="font-bold text-slate-800 text-xs sm:text-sm">
                Student Profile Photo
              </div>
              <p className="text-[11px] text-slate-500">
                {isLocked
                  ? "Official passport-size photograph registered in the institutional database."
                  : "Upload a clear passport-size photo (JPEG or PNG, under 3MB)."}
              </p>
              {!isLocked && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-1 px-3 py-1 rounded-lg text-[11px] font-bold bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 transition cursor-pointer"
                >
                  Select Photo
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                First Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="firstName"
                required
                disabled={isLocked}
                value={form.firstName}
                onChange={handleInputChange}
                placeholder="e.g. Zain"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Last Name
              </label>
              <input
                type="text"
                name="lastName"
                disabled={isLocked}
                value={form.lastName}
                onChange={handleInputChange}
                placeholder="e.g. Sajjad"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Date of Birth <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                name="dateOfBirth"
                required
                disabled={isLocked}
                value={form.dateOfBirth}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Gender <span className="text-red-500">*</span>
              </label>
              <select
                name="gender"
                disabled={isLocked}
                value={form.gender}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600 bg-white"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Blood Group
              </label>
              <select
                name="bloodGroup"
                disabled={isLocked}
                value={form.bloodGroup}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600 bg-white"
              >
                <option value="">Select Blood Group</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Student B-Form / CNIC Number
              </label>
              <input
                type="text"
                name="cnic"
                disabled={isLocked}
                value={form.cnic}
                onChange={handleInputChange}
                placeholder="e.g. 35201-1234567-1"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Religion
              </label>
              <input
                type="text"
                name="religion"
                disabled={isLocked}
                value={form.religion}
                onChange={handleInputChange}
                placeholder="e.g. Islam"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Nationality
              </label>
              <input
                type="text"
                name="nationality"
                disabled={isLocked}
                value={form.nationality}
                onChange={handleInputChange}
                placeholder="e.g. Pakistani"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>
          </div>
        </div>

        {/* SECTION 2: Contact & Residence Details */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <MapPin size={15} />
              </div>
              <h3 className="font-bold text-slate-800 text-sm">
                2. Contact &amp; Residential Address
              </h3>
            </div>
            {isLocked && (
              <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1">
                <Lock size={11} /> Locked
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Student Mobile / WhatsApp
              </label>
              <input
                type="text"
                name="phone"
                disabled={isLocked}
                value={form.phone}
                onChange={handleInputChange}
                placeholder="0300-1234567"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Student Email Address
              </label>
              <input
                type="email"
                name="email"
                disabled={isLocked}
                value={form.email}
                onChange={handleInputChange}
                placeholder="student@example.com"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-bold text-slate-700 block mb-1">
                Permanent Residential Address
              </label>
              <input
                type="text"
                name="address"
                disabled={isLocked}
                value={form.address}
                onChange={handleInputChange}
                placeholder="House / Street, Sector / Area"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                City
              </label>
              <input
                type="text"
                name="city"
                disabled={isLocked}
                value={form.city}
                onChange={handleInputChange}
                placeholder="e.g. Lahore"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>
          </div>
        </div>

        {/* SECTION 3: Parent & Guardian Details */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Users size={15} />
              </div>
              <h3 className="font-bold text-slate-800 text-sm">
                3. Parent &amp; Guardian Information
              </h3>
            </div>
            {isLocked && (
              <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1">
                <Lock size={11} /> Locked
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Father / Guardian Full Name{" "}
                <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="guardianName"
                required
                disabled={isLocked}
                value={form.guardianName}
                onChange={handleInputChange}
                placeholder="Father or Guardian Name"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Relationship
              </label>
              <select
                name="guardianRelationship"
                disabled={isLocked}
                value={form.guardianRelationship}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600 bg-white"
              >
                <option value="father">Father</option>
                <option value="mother">Mother</option>
                <option value="other">Legal Guardian / Other</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Mother&apos;s Full Name
              </label>
              <input
                type="text"
                name="motherName"
                disabled={isLocked}
                value={form.motherName}
                onChange={handleInputChange}
                placeholder="Mother's Name"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Guardian Mobile Phone <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="guardianPhone"
                required
                disabled={isLocked}
                value={form.guardianPhone}
                onChange={handleInputChange}
                placeholder="0300-9876543"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Guardian CNIC
              </label>
              <input
                type="text"
                name="guardianCnic"
                disabled={isLocked}
                value={form.guardianCnic}
                onChange={handleInputChange}
                placeholder="e.g. 35201-7654321-1"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Guardian Email
              </label>
              <input
                type="email"
                name="guardianEmail"
                disabled={isLocked}
                value={form.guardianEmail}
                onChange={handleInputChange}
                placeholder="guardian@example.com"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>
          </div>
        </div>

        {/* SECTION 4: Academic History & Emergency Info */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <HeartPulse size={15} />
              </div>
              <h3 className="font-bold text-slate-800 text-sm">
                4. Emergency &amp; Medical Details
              </h3>
            </div>
            {isLocked && (
              <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1">
                <Lock size={11} /> Locked
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Previous School / College Attended
              </label>
              <input
                type="text"
                name="previousSchool"
                disabled={isLocked}
                value={form.previousSchool}
                onChange={handleInputChange}
                placeholder="Name of previous institution"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Emergency Contact Person
              </label>
              <input
                type="text"
                name="emergencyName"
                disabled={isLocked}
                value={form.emergencyName}
                onChange={handleInputChange}
                placeholder="Name of emergency contact"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Emergency Contact Phone
              </label>
              <input
                type="text"
                name="emergencyPhone"
                disabled={isLocked}
                value={form.emergencyPhone}
                onChange={handleInputChange}
                placeholder="Emergency contact number"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Medical Notes / Allergies
              </label>
              <input
                type="text"
                name="medicalInfo"
                disabled={isLocked}
                value={form.medicalInfo}
                onChange={handleInputChange}
                placeholder="Any chronic illness, allergies, or medicines"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>
          </div>
        </div>

        {/* ── Action Buttons ── */}
        {!isLocked && (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-slate-500">
              <strong className="text-slate-800">Final Verification:</strong>{" "}
              Ensure all entries match your official documents before
              submitting.
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white shadow-xs transition cursor-pointer"
            >
              <FileCheck size={16} /> Submit &amp; Lock Bio-Data
            </button>
          </div>
        )}
      </form>

      {/* ── Confirmation Modal ── */}
      {confirmModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
              <AlertTriangle size={24} />
            </div>

            <div className="text-center space-y-1">
              <h3 className="font-extrabold text-base text-slate-900">
                Confirm One-Time Bio-Data Submission?
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Once submitted, this form will be{" "}
                <strong className="text-slate-900">permanently locked</strong>{" "}
                into the institutional database. You will not be able to edit or
                resubmit your information.
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-700 space-y-1">
              <div>
                • <strong>Student Name:</strong> {form.firstName}{" "}
                {form.lastName}
              </div>
              <div>
                • <strong>Date of Birth:</strong> {form.dateOfBirth}
              </div>
              <div>
                • <strong>Guardian:</strong> {form.guardianName} (
                {form.guardianPhone})
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs transition cursor-pointer"
              >
                Review Again
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={handleFinalSubmit}
                className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> Saving...
                  </>
                ) : (
                  "Confirm & Lock"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
