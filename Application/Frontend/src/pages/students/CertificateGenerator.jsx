import { useState, useEffect, useRef } from "react";
import { getAllStudents } from "../../Api/Student_Api.js";
import { getAllClasses } from "../../Api/Class_Api.js";
import {
  generateCertificate,
  getAllCertificates,
  deleteCertificate,
} from "../../Api/Certificate_Api.js";
import { useAuth } from "../auth/useAuth.js";
import QRCode from "qrcode";
import toast from "react-hot-toast";
import { confirmToast } from "../../utils/toastHelpers.jsx";
import {
  Award,
  Printer,
  Search,
  FileText,
  CheckCircle2,
  Calendar,
  User,
  ShieldCheck,
  History,
  Trash2,
  Sparkles,
  Download,
  School,
  ExternalLink,
} from "lucide-react";

export default function CertificateGenerator() {
  const { schoolName, schoolLogo, schoolAddress, schoolPhone, schoolStamp, schoolBrandColor } = useAuth();
  const displayStamp = schoolStamp ? (schoolStamp.startsWith("http") ? schoolStamp : `${API_BASE}${schoolStamp}`) : "";
  const [activeTab, setActiveTab] = useState("generate"); // "generate" | "register"
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Selected student for live preview
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState("");

  // Form State
  const [form, setForm] = useState({
    certificateType: "slc", // "slc" | "character" | "bonafide"
    certificateNo: "",
    leavingDate: new Date().toISOString().split("T")[0],
    issueDate: new Date().toISOString().split("T")[0],
    reasonForLeaving: "At Parent's Request",
    conduct: "Exemplary & Good",
    academicPerformance: "Good & Satisfactory",
    duesStatus: "All school dues cleared up to date",
    remarks: "Promoted to next grade before leaving.",
    updateStudentStatus: false,
  });

  const [registerFilterType, setRegisterFilterType] = useState("all");
  const [registerSearch, setRegisterSearch] = useState("");

  const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";
  const displayLogo = schoolLogo
    ? schoolLogo.startsWith("http")
      ? schoolLogo
      : `${API_BASE}${schoolLogo}`
    : "/vite.svg";

  const loadData = async () => {
    try {
      setLoading(true);
      const [stRes, clsRes, certRes] = await Promise.all([
        getAllStudents(),
        getAllClasses(),
        getAllCertificates(),
      ]);
      const stList = Array.isArray(stRes) ? stRes : stRes.data || [];
      const clsList = Array.isArray(clsRes) ? clsRes : clsRes.data || [];
      setStudents(stList);
      setClasses(clsList);
      setCertificates(certRes || []);

      if (stList.length > 0 && !selectedStudentId) {
        setSelectedStudentId(stList[0]._id);
        setSelectedStudent(stList[0]);
      }
    } catch (err) {
      toast.error("Failed to load records: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Update selected student when dropdown changes
  useEffect(() => {
    if (selectedStudentId) {
      const found = students.find((s) => s._id === selectedStudentId);
      if (found) {
        setSelectedStudent(found);
      }
    }
  }, [selectedStudentId, students]);

  // Generate QR code for certificate preview
  useEffect(() => {
    const genQR = async () => {
      if (selectedStudent) {
        const certNoText = form.certificateNo || `${form.certificateType.toUpperCase()}-2026-PREVIEW`;
        const payload = `Verified ${form.certificateType.toUpperCase()} | Serial: ${certNoText} | Student: ${selectedStudent.name} | Roll #${selectedStudent.rollNumber || "N/A"} | School: ${schoolName || "The Harvard Grammar School"}`;
        try {
          const url = await QRCode.toDataURL(payload, {
            margin: 1,
            width: 110,
            color: { dark: "#0f172a", light: "#ffffff" },
          });
          setQrDataUrl(url);
        } catch (e) {
          console.error(e);
        }
      }
    };
    genQR();
  }, [selectedStudent, form.certificateType, form.certificateNo, schoolName]);

  const handleIssueCertificate = async (e) => {
    e.preventDefault();
    if (!selectedStudentId) {
      toast.error("Please select a student first.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await generateCertificate({
        ...form,
        studentId: selectedStudentId,
      });
      toast.success(res.message || "Certificate issued and registered!");
      // Reload register
      const certRes = await getAllCertificates();
      setCertificates(certRes || []);
      // Trigger print automatically
      setTimeout(() => {
        window.print();
      }, 500);
    } catch (err) {
      toast.error(err.message || "Failed to generate certificate");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCertificate = (id, certNo) => {
    confirmToast(`Revoke and delete certificate "${certNo}"?`, async () => {
      try {
        await deleteCertificate(id);
        toast.success("Certificate removed from register");
        setCertificates((prev) => prev.filter((c) => c._id !== id));
      } catch (err) {
        toast.error(err.message || "Failed to delete certificate");
      }
    });
  };

  // Re-print an already issued certificate
  const handlePrintExisting = (cert) => {
    // Populate form and student for preview
    const st = students.find((s) => s._id === (cert.student?._id || cert.student));
    if (st) {
      setSelectedStudent(st);
      setSelectedStudentId(st._id);
    } else {
      setSelectedStudent({
        name: cert.studentName,
        fatherName: cert.fatherName,
        rollNumber: cert.rollNumber,
        admissionNumber: cert.admissionNo,
        class: { name: cert.className },
        dob: cert.dob,
        admissionDate: cert.admissionDate,
      });
    }

    setForm({
      certificateType: cert.certificateType,
      certificateNo: cert.certificateNo,
      leavingDate: cert.leavingDate ? new Date(cert.leavingDate).toISOString().split("T")[0] : "",
      issueDate: cert.issueDate ? new Date(cert.issueDate).toISOString().split("T")[0] : "",
      reasonForLeaving: cert.reasonForLeaving,
      conduct: cert.conduct,
      academicPerformance: cert.academicPerformance,
      duesStatus: cert.duesStatus,
      remarks: cert.remarks,
      updateStudentStatus: false,
    });

    setActiveTab("generate");
    toast.success(`Loaded "${cert.certificateNo}". Ready to print!`);
  };

  const filteredRegister = certificates.filter((c) => {
    const matchesType = registerFilterType === "all" || c.certificateType === registerFilterType;
    const matchesSearch =
      c.studentName?.toLowerCase().includes(registerSearch.toLowerCase()) ||
      c.certificateNo?.toLowerCase().includes(registerSearch.toLowerCase()) ||
      c.rollNumber?.toLowerCase().includes(registerSearch.toLowerCase());
    return matchesType && matchesSearch;
  });

  const studentClass = selectedStudent?.class?.name
    ? `${selectedStudent.class.name}${selectedStudent.class.section ? ` (${selectedStudent.class.section})` : ""}`
    : selectedStudent?.className || "Senior Class";

  const dobFormatted = selectedStudent?.dob
    ? new Date(selectedStudent.dob).toLocaleDateString("en-PK", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "As per Official School Admission Register";

  const admissionDateFormatted = selectedStudent?.admissionDate
    ? new Date(selectedStudent.admissionDate).toLocaleDateString("en-PK", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "On Academic Session Commencement";

  const leavingDateFormatted = form.leavingDate
    ? new Date(form.leavingDate).toLocaleDateString("en-PK", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : new Date().toLocaleDateString("en-PK", { day: "numeric", month: "long", year: "numeric" });

  const issueDateFormatted = form.issueDate
    ? new Date(form.issueDate).toLocaleDateString("en-PK", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : new Date().toLocaleDateString("en-PK", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="space-y-6">
      {/* Print CSS isolation */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #official-certificate-canvas, #official-certificate-canvas * {
            visibility: visible;
          }
          #official-certificate-canvas {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 20px;
            background: white !important;
            box-shadow: none !important;
          }
          .no-print {
            display: none !important;
          }
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
        }
      `}</style>

      {/* Screen Control Panel */}
      <div className="no-print space-y-4">
        {/* Banner */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="p-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
                <Award size={18} />
              </span>
              <span className="text-xs font-semibold tracking-wider text-amber-700 uppercase">
                Certificates
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Certificates & SLC Generator
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Issue School Leaving Certificates (SLC), Character Certificates, and Bonafide Certificates with official seals and QR codes.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("generate")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === "generate"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200"
              }`}
            >
              <FileText size={15} /> Generator
            </button>
            <button
              onClick={() => setActiveTab("register")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === "register"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200"
              }`}
            >
              <History size={15} /> Issued Register ({certificates.length})
            </button>
          </div>
        </div>
      </div>

      {activeTab === "register" ? (
        /* ── REGISTER VIEW ── */
        <div className="no-print space-y-4">
          <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <div className="relative w-full sm:w-64">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by student or cert #..."
                  value={registerSearch}
                  onChange={(e) => setRegisterSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <select
                value={registerFilterType}
                onChange={(e) => setRegisterFilterType(e.target.value)}
                className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white"
              >
                <option value="all">All Certificate Types</option>
                <option value="slc">School Leaving Certificate (SLC)</option>
                <option value="character">Character Certificate</option>
                <option value="bonafide">Bonafide / Enrollment</option>
              </select>
            </div>

            <div className="text-xs text-slate-500 font-medium">
              Total Issued: <strong className="text-slate-900">{filteredRegister.length}</strong>
            </div>
          </div>

          {filteredRegister.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center shadow-2xs">
              <Award size={32} className="text-slate-300 mx-auto mb-2" />
              <h3 className="text-sm font-bold text-slate-800">No Certificates Issued Yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Certificates generated and registered will appear here for reprint and verification records.
              </p>
              <button
                onClick={() => setActiveTab("generate")}
                className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-medium hover:bg-slate-800 transition"
              >
                Issue Certificate
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredRegister.map((cert) => (
                <div
                  key={cert._id}
                  className="bg-white rounded-xl border border-slate-200/90 shadow-2xs hover:shadow-md transition p-5 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        {cert.certificateType === "slc"
                          ? "School Leaving (SLC)"
                          : cert.certificateType === "character"
                          ? "Character Cert"
                          : "Bonafide Cert"}
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-700">
                        {cert.certificateNo}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 truncate">
                      {cert.studentName}
                    </h3>

                    <div className="text-xs text-slate-500 space-y-0.5">
                      <div>Father: {cert.fatherName || "—"}</div>
                      <div>Class: {cert.className || "Standard"}</div>
                      <div>Issued On: {new Date(cert.issueDate).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}</div>
                    </div>

                    {cert.reasonForLeaving && cert.certificateType === "slc" && (
                      <div className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded border border-slate-100">
                        Reason: {cert.reasonForLeaving}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 mt-3 flex items-center justify-between gap-2">
                    <button
                      onClick={() => handlePrintExisting(cert)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition"
                    >
                      <Printer size={13} /> Print Copy
                    </button>

                    <button
                      onClick={() => handleDeleteCertificate(cert._id, cert.certificateNo)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      title="Revoke / Delete Record"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* ── GENERATE & PREVIEW VIEW ── */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Form Column (no-print) */}
          <div className="no-print lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileText size={16} className="text-amber-600" />
                Certificate Parameters
              </h2>
              <span className="text-[11px] text-slate-400 font-medium">Pre-filled</span>
            </div>

            <form onSubmit={handleIssueCertificate} className="space-y-3.5 text-xs">
              {/* Type */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Certificate Type <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: "slc", label: "Leaving (SLC)" },
                    { id: "character", label: "Character" },
                    { id: "bonafide", label: "Bonafide" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setForm({ ...form, certificateType: t.id })}
                      className={`py-2 px-1 text-center font-bold rounded-lg border transition ${
                        form.certificateType === t.id
                          ? "bg-slate-900 text-white border-slate-900 shadow-2xs"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Student Picker */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Select Student <span className="text-rose-500">*</span>
                </label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  required
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white"
                >
                  <option value="">Choose a student...</option>
                  {students.map((st) => (
                    <option key={st._id} value={st._id}>
                      {st.name} (Roll #{st.rollNumber || "—"}, {st.class?.name || "Class"})
                    </option>
                  ))}
                </select>
              </div>

              {/* Certificate Serial No (Optional manual override) */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Certificate Serial No (Leave blank to auto-generate)
                </label>
                <input
                  type="text"
                  placeholder="e.g. SLC-2026-0042 (Auto if empty)"
                  value={form.certificateNo}
                  onChange={(e) => setForm({ ...form, certificateNo: e.target.value })}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {form.certificateType === "slc" ? "Leaving Date" : "Effective Date"}
                  </label>
                  <input
                    type="date"
                    value={form.leavingDate}
                    onChange={(e) => setForm({ ...form, leavingDate: e.target.value })}
                    required
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Issue Date
                  </label>
                  <input
                    type="date"
                    value={form.issueDate}
                    onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                    required
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>
              </div>

              {/* Specific fields for SLC */}
              {form.certificateType === "slc" && (
                <>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Reason for Leaving
                    </label>
                    <select
                      value={form.reasonForLeaving}
                      onChange={(e) => setForm({ ...form, reasonForLeaving: e.target.value })}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white"
                    >
                      <option value="At Parent's Request">At Parent's Request</option>
                      <option value="Parent's Transfer to Another City">Parent's Transfer to Another City</option>
                      <option value="Completed Matriculation / High School Studies">Completed Matriculation / High School Studies</option>
                      <option value="Admission to College / Higher Education">Admission to College / Higher Education</option>
                      <option value="Change of Residence">Change of Residence</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      School Dues Clearance Status
                    </label>
                    <input
                      type="text"
                      value={form.duesStatus}
                      onChange={(e) => setForm({ ...form, duesStatus: e.target.value })}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                    />
                  </div>
                </>
              )}

              {/* Conduct & Character */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Conduct / Behavior
                  </label>
                  <input
                    type="text"
                    value={form.conduct}
                    onChange={(e) => setForm({ ...form, conduct: e.target.value })}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Academic Progress
                  </label>
                  <input
                    type="text"
                    value={form.academicPerformance}
                    onChange={(e) => setForm({ ...form, academicPerformance: e.target.value })}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  General Remarks
                </label>
                <input
                  type="text"
                  value={form.remarks}
                  onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                  placeholder="e.g. Promoted to Grade 10 / Best wishes."
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              {form.certificateType === "slc" && (
                <label className="flex items-center gap-2 cursor-pointer p-2.5 rounded-lg border border-slate-200 bg-slate-50">
                  <input
                    type="checkbox"
                    checked={form.updateStudentStatus}
                    onChange={(e) => setForm({ ...form, updateStudentStatus: e.target.checked })}
                    className="rounded text-amber-600 focus:ring-amber-500"
                  />
                  <span className="text-[11px] text-slate-700 font-medium">
                    Mark student as "Transferred / Left" in school database upon issuing
                  </span>
                </label>
              )}

              <div className="pt-2 flex items-center gap-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl transition shadow-xs flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Award size={16} />
                  <span>{submitting ? "Issuing..." : "Issue & Print Certificate"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold rounded-xl transition flex items-center gap-1.5"
                  title="Direct Print Preview"
                >
                  <Printer size={16} />
                </button>
              </div>
            </form>
          </div>

          {/* Right Preview Column (Official Certificate Canvas) */}
          <div className="lg:col-span-7 space-y-3">
            <div className="no-print flex items-center justify-between px-2">
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles size={14} className="text-amber-500" />
                Official Certificate Preview (A4 Sheet):
              </span>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:underline"
              >
                <Printer size={13} /> Print Official Document
              </button>
            </div>

            {/* THE PRINTABLE CERTIFICATE CANVAS */}
            <div
              id="official-certificate-canvas"
              className="bg-white rounded-2xl border-4 border-double border-amber-900/80 shadow-md p-8 sm:p-12 relative text-slate-900 overflow-hidden"
              style={{ minHeight: "680px" }}
            >
              {/* Ornate corner decorative accents */}
              <div className="absolute top-2 left-2 w-8 h-8 border-t-2 border-l-2 border-amber-800 pointer-events-none" />
              <div className="absolute top-2 right-2 w-8 h-8 border-t-2 border-r-2 border-amber-800 pointer-events-none" />
              <div className="absolute bottom-2 left-2 w-8 h-8 border-b-2 border-l-2 border-amber-800 pointer-events-none" />
              <div className="absolute bottom-2 right-2 w-8 h-8 border-b-2 border-r-2 border-amber-800 pointer-events-none" />

              {/* Watermark in center */}
              <div className="absolute inset-0 flex items-center justify-center opacity-4 pointer-events-none select-none">
                <img src={displayLogo} alt="Watermark" className="w-80 h-80 object-contain grayscale" />
              </div>

              {/* Header */}
              <div className="text-center relative z-10 pb-4 border-b-2 border-amber-900/30">
                <div className="flex items-center justify-center gap-3 mb-2">
                  <img
                    src={displayLogo}
                    alt="Logo"
                    className="w-14 h-14 object-contain rounded-full border border-amber-200 bg-white p-1"
                  />
                  <div>
                    <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-slate-950 font-serif">
                      {schoolName || "The Harvard Grammar School"}
                    </h1>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">
                      {schoolAddress || "Recognized & Affiliated Secondary School"}
                      {schoolPhone ? ` · ${schoolPhone}` : ""}
                    </p>
                  </div>
                </div>

                <div className="inline-block mt-3 px-6 py-1.5 bg-amber-900/10 border-2 border-amber-900/40 rounded-full">
                  <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-amber-950 font-serif">
                    {form.certificateType === "slc"
                      ? "School Leaving Certificate / Transfer Certificate"
                      : form.certificateType === "character"
                      ? "Character & Conduct Certificate"
                      : "Bonafide Student Certificate"}
                  </h2>
                </div>

                <div className="mt-4 flex items-center justify-between text-[11px] font-serif px-2 text-slate-600">
                  <div>
                    <strong>Certificate No:</strong>{" "}
                    <span className="font-mono font-bold text-slate-900">
                      {form.certificateNo || `${form.certificateType.toUpperCase()}-2026-0042`}
                    </span>
                  </div>
                  <div>
                    <strong>Date of Issue:</strong>{" "}
                    <span className="font-bold text-slate-900">{issueDateFormatted}</span>
                  </div>
                </div>
              </div>

              {/* Certificate Body */}
              <div className="relative z-10 py-8 px-2 text-justify text-xs sm:text-sm font-serif leading-loose text-slate-800 space-y-4">
                {form.certificateType === "slc" && (
                  <p>
                    This is to solemnly certify that{" "}
                    <span className="font-bold underline decoration-amber-600 underline-offset-4 uppercase text-slate-950">
                      {selectedStudent?.name || "STUDENT FULL NAME"}
                    </span>
                    , Son / Daughter of{" "}
                    <span className="font-bold underline decoration-amber-600 underline-offset-4 uppercase text-slate-950">
                      {selectedStudent?.fatherName || "GUARDIAN NAME"}
                    </span>
                    , bearing School Admission / Roll No.{" "}
                    <span className="font-bold font-mono text-slate-950">
                      {selectedStudent?.rollNumber || selectedStudent?.admissionNumber || "—"}
                    </span>
                    , was admitted to this institution on{" "}
                    <span className="font-semibold">{admissionDateFormatted}</span> and left this school on{" "}
                    <span className="font-bold text-slate-950">{leavingDateFormatted}</span>.
                  </p>
                )}

                {form.certificateType === "slc" && (
                  <p>
                    According to the official School Admission Register, his / her Date of Birth is{" "}
                    <span className="font-bold text-slate-950 underline decoration-slate-400 underline-offset-2">
                      {dobFormatted}
                    </span>
                    . He / She last studied in Class{" "}
                    <span className="font-bold uppercase text-slate-950">{studentClass}</span>. His / Her academic progress during his stay was{" "}
                    <span className="font-semibold">{form.academicPerformance}</span> and moral conduct was{" "}
                    <span className="font-bold text-emerald-900 uppercase">{form.conduct}</span>.
                  </p>
                )}

                {form.certificateType === "slc" && (
                  <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200/60 text-xs space-y-1 font-sans">
                    <div>
                      <span className="font-bold text-slate-700">Reason for Leaving:</span>{" "}
                      <span className="text-slate-900">{form.reasonForLeaving}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-700">Dues Status:</span>{" "}
                      <span className="text-slate-900">{form.duesStatus}</span>
                    </div>
                    {form.remarks && (
                      <div>
                        <span className="font-bold text-slate-700">Special Remarks:</span>{" "}
                        <span className="text-slate-900">{form.remarks}</span>
                      </div>
                    )}
                  </div>
                )}

                {form.certificateType === "character" && (
                  <>
                    <p>
                      This is to certify that{" "}
                      <span className="font-bold underline decoration-amber-600 underline-offset-4 uppercase text-slate-950">
                        {selectedStudent?.name || "STUDENT FULL NAME"}
                      </span>
                      , Son / Daughter of{" "}
                      <span className="font-bold underline decoration-amber-600 underline-offset-4 uppercase text-slate-950">
                        {selectedStudent?.fatherName || "GUARDIAN NAME"}
                      </span>
                      , has been a regular student of Class{" "}
                      <span className="font-bold text-slate-950 uppercase">{studentClass}</span> in this institution.
                    </p>
                    <p>
                      To the best of our knowledge and belief, he / she bears an{" "}
                      <strong className="uppercase text-emerald-950 underline decoration-emerald-500">
                        {form.conduct}
                      </strong>{" "}
                      moral character and displayed commendable discipline, obedience, and punctuality. He / She actively took part in academic coursework and curricular activities.
                    </p>
                    <p>
                      We found him / her diligent and respectful towards faculty. We wholeheartedly recommend him / her for admission to higher academic institutions and wish him / her every success in all future pursuits.
                    </p>
                  </>
                )}

                {form.certificateType === "bonafide" && (
                  <>
                    <p>
                      This is to certify that{" "}
                      <span className="font-bold underline decoration-amber-600 underline-offset-4 uppercase text-slate-950">
                        {selectedStudent?.name || "STUDENT FULL NAME"}
                      </span>
                      , Son / Daughter of{" "}
                      <span className="font-bold underline decoration-amber-600 underline-offset-4 uppercase text-slate-950">
                        {selectedStudent?.fatherName || "GUARDIAN NAME"}
                      </span>
                      , is a bonafide, regularly enrolled student of Class{" "}
                      <span className="font-bold text-slate-950 uppercase">{studentClass}</span> of this school for the academic session 2026–2027.
                    </p>
                    <p>
                      His / Her Roll Number in the school records is{" "}
                      <span className="font-bold font-mono text-slate-950">
                        {selectedStudent?.rollNumber || "—"}
                      </span>
                      . This certificate is issued upon the official request of his / her parent / guardian for administrative and official record purposes.
                    </p>
                  </>
                )}
              </div>

              {/* Signatures & Seal Section */}
              <div className="relative z-10 pt-10 mt-8 border-t border-amber-900/30 flex items-end justify-between text-center font-serif text-xs">
                {/* Class Teacher */}
                <div className="space-y-1 w-40">
                  <div className="h-10 border-b border-slate-700 mx-auto" />
                  <div className="font-bold text-slate-900">Class Incharge</div>
                  <div className="text-[10px] text-slate-500">Prepared By</div>
                </div>

                {/* QR Code & School Seal in Center */}
                <div className="space-y-1 text-center">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="Verify QR"
                      className="w-16 h-16 mx-auto border border-amber-800/40 p-0.5 rounded bg-white shadow-2xs"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-slate-100 rounded mx-auto" />
                  )}
                  <div className="text-[8px] font-sans font-bold uppercase tracking-wider text-amber-950">
                    Official QR Seal
                  </div>
                </div>

                {/* Principal Signature */}
                <div className="space-y-1 w-44">
                  {displayStamp ? (
                    <img src={displayStamp} alt="Principal Stamp" className="h-12 mx-auto object-contain mb-0.5" />
                  ) : (
                    <div className="h-10 border-b-2 border-slate-900 mx-auto" />
                  )}
                  <div className="font-bold text-slate-950 uppercase">Headmaster / Principal</div>
                  <div className="text-[10px] text-slate-500">Official Signature & Stamp</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
