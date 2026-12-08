import { useState, useEffect, useRef } from "react";
import { getAllStudents } from "../../Api/Student_Api.js";
import { getAllClasses } from "../../Api/Class_Api.js";
import { useAuth } from "../auth/useAuth.js";
import QRCode from "qrcode";
import toast from "react-hot-toast";
import {
  CreditCard,
  Printer,
  Search,
  Filter,
  CheckSquare,
  Square,
  GraduationCap,
  Sparkles,
  Phone,
  User,
  ShieldCheck,
  Calendar,
  Eye,
  RefreshCw,
} from "lucide-react";

export default function StudentIDCards() {
  const { schoolName, schoolLogo, schoolAddress, schoolStamp, schoolBrandColor } = useAuth();
  const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";
  const displayStamp = schoolStamp ? (schoolStamp.startsWith("http") ? schoolStamp : `${API_BASE}${schoolStamp}`) : "";
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState(new Set());
  const [qrCodes, setQrCodes] = useState({});
  const [cardOrientation, setCardOrientation] = useState("vertical"); // "vertical" | "horizontal"

  const getStudentName = (st) =>
    st?.Name || st?.name || `${st?.firstName || ""} ${st?.lastName || ""}`.trim() || "Student";
  const getStudentFather = (st) => st?.fatherName || st?.guardian?.name || "";
  const getStudentClassObj = (st) =>
    typeof st?.currentClass === "object" && st?.currentClass
      ? st.currentClass
      : typeof st?.class === "object" && st?.class
      ? st.class
      : null;
  const getStudentClassId = (st) =>
    getStudentClassObj(st)?._id || (typeof st?.currentClass === "string" ? st.currentClass : "");
  const getStudentClassLabel = (st) => {
    const clsObj = getStudentClassObj(st);
    if (clsObj?.name) {
      return `${clsObj.name}${clsObj.section ? ` (${clsObj.section})` : ""}`;
    }
    if (typeof st?.class === "string" && st.class.trim()) return st.class;
    return "Standard Class";
  };

  const displayLogo = schoolLogo
    ? schoolLogo.startsWith("http")
      ? schoolLogo
      : `${API_BASE}${schoolLogo}`
    : "/vite.svg";

  const loadData = async () => {
    try {
      setLoading(true);
      const [stRes, clsRes] = await Promise.all([
        getAllStudents({ section: localStorage.getItem("activeSection") || "all" }),
        getAllClasses({ section: "all" }),
      ]);
      const stList = Array.isArray(stRes) ? stRes : stRes.data || stRes.students || [];
      const clsList = Array.isArray(clsRes) ? clsRes : clsRes.data || clsRes.classes || [];
      setStudents(stList);
      setClasses(clsList);

      // Pre-select first 8 students for immediate preview
      const initialSelected = new Set(stList.slice(0, 8).map((s) => s._id));
      setSelectedStudentIds(initialSelected);
    } catch (err) {
      toast.error("Failed to load students: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter students based on class & search
  const filteredStudents = students.filter((s) => {
    const sClassId = getStudentClassId(s);
    const sName = getStudentName(s).toLowerCase();
    const sFather = getStudentFather(s).toLowerCase();
    const q = search.toLowerCase();
    const matchesClass = selectedClass === "all" || String(sClassId) === String(selectedClass);
    const matchesSearch =
      !q ||
      sName.includes(q) ||
      s.rollNumber?.toLowerCase().includes(q) ||
      sFather.includes(q);
    return matchesClass && matchesSearch;
  });

  // Generate QR codes for selected students
  useEffect(() => {
    const generateQRs = async () => {
      const newQRs = {};
      const currentHost = window.location.origin;

      for (const st of students) {
        if (selectedStudentIds.has(st._id)) {
          const verifyUrl = `${currentHost}/student-portal?verify=${st._id}&roll=${st.rollNumber || ""}`;
          try {
            const dataUrl = await QRCode.toDataURL(verifyUrl, {
              margin: 1,
              width: 120,
              color: {
                dark: "#0f172a",
                light: "#ffffff",
              },
            });
            newQRs[st._id] = dataUrl;
          } catch (err) {
            console.error("QR generation error:", err);
          }
        }
      }
      setQrCodes(newQRs);
    };

    if (selectedStudentIds.size > 0) {
      generateQRs();
    }
  }, [selectedStudentIds, students]);

  const toggleSelectStudent = (id) => {
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAllFiltered = () => {
    const allFilteredIds = new Set(filteredStudents.map((s) => s._id));
    setSelectedStudentIds(allFilteredIds);
  };

  const handleDeselectAll = () => {
    setSelectedStudentIds(new Set());
  };

  const handlePrint = () => {
    if (selectedStudentIds.size === 0) {
      toast.error("Please select at least one student card to print.");
      return;
    }
    window.print();
  };

  const selectedStudentsList = students.filter((s) => selectedStudentIds.has(s._id));

  return (
    <div className="space-y-6">
      {/* Print-only CSS injected */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #print-id-cards-area, #print-id-cards-area * {
            visibility: visible;
          }
          #print-id-cards-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 10px;
            background: white !important;
          }
          .no-print {
            display: none !important;
          }
          @page {
            size: A4 portrait;
            margin: 8mm;
          }
        }
      `}</style>

      {/* Screen Control Panel */}
      <div className="no-print space-y-4">
        {/* Banner */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100">
                <CreditCard size={18} />
              </span>
              <span className="text-xs font-semibold tracking-wider text-indigo-700 uppercase">
                Student ID Cards
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Student ID Cards Generator
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Generate and print standard PVC / paper student ID cards with high-density QR code verification.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handlePrint}
              disabled={selectedStudentIds.size === 0}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs sm:text-sm font-semibold transition shadow-xs disabled:opacity-50"
            >
              <Printer size={16} />
              <span>Print {selectedStudentIds.size} Selected Cards</span>
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs flex flex-col lg:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            {/* Search */}
            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name, roll #..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            {/* Class filter */}
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white"
            >
              <option value="all">All Classes</option>
              {classes.map((cls) => (
                <option key={cls._id} value={cls._id}>
                  {cls.name} {cls.section ? `(${cls.section})` : ""}
                </option>
              ))}
            </select>

            {/* Orientation */}
            <div className="flex items-center gap-1 border border-slate-200 rounded-lg p-0.5 bg-slate-50 text-xs">
              <button
                type="button"
                onClick={() => setCardOrientation("vertical")}
                className={`px-2.5 py-1 rounded text-xs font-medium transition ${
                  cardOrientation === "vertical" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                }`}
              >
                Vertical Badge
              </button>
              <button
                type="button"
                onClick={() => setCardOrientation("horizontal")}
                className={`px-2.5 py-1 rounded text-xs font-medium transition ${
                  cardOrientation === "horizontal" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                }`}
              >
                Horizontal Card
              </button>
            </div>
          </div>

          {/* Selection Actions */}
          <div className="flex items-center gap-2 w-full lg:w-auto justify-between lg:justify-end text-xs">
            <span className="text-slate-500 font-medium">
              Selected: <strong className="text-slate-900">{selectedStudentIds.size}</strong> of {filteredStudents.length}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleSelectAllFiltered}
                className="px-2.5 py-1 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 font-medium"
              >
                Select All
              </button>
              <button
                onClick={handleDeselectAll}
                className="px-2.5 py-1 border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 font-medium"
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Students Selection Checkboxes */}
      <div className="no-print bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs">
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
          Select Students to Generate Cards ({filteredStudents.length} found):
        </h3>
        <div className="max-h-48 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 text-xs">
          {filteredStudents.map((st) => {
            const isSelected = selectedStudentIds.has(st._id);
            return (
              <button
                key={st._id}
                type="button"
                onClick={() => toggleSelectStudent(st._id)}
                className={`p-2 rounded-lg border text-left flex items-start gap-2 transition ${
                  isSelected
                    ? "border-emerald-500 bg-emerald-50/50 text-slate-900"
                    : "border-slate-200 hover:bg-slate-50 text-slate-600"
                }`}
              >
                <div className="mt-0.5 text-emerald-600 shrink-0">
                  {isSelected ? <CheckSquare size={14} /> : <Square size={14} className="text-slate-300" />}
                </div>
                <div className="truncate">
                  <div className="font-bold truncate text-[11px]">{getStudentName(st)}</div>
                  <div className="text-[10px] text-slate-400">Roll #{st.rollNumber || "—"}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ID CARDS PRINTABLE AREA */}
      <div id="print-id-cards-area" className="space-y-4">
        {selectedStudentsList.length === 0 ? (
          <div className="no-print bg-white rounded-2xl border border-slate-200/80 p-12 text-center shadow-2xs">
            <CreditCard size={32} className="text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-800">No Cards Selected</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              Select one or more students from above to preview and print their official ID cards.
            </p>
          </div>
        ) : (
          <div
            className={`grid gap-4 ${
              cardOrientation === "vertical"
                ? "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
                : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {selectedStudentsList.map((st) => {
              const qr = qrCodes[st._id];
              const stName = getStudentName(st);
              const stFather = getStudentFather(st);
              const stClass = getStudentClassLabel(st);

              const studentPhoto = st.image || st.profileImage || st.photo;

              if (cardOrientation === "horizontal") {
                // Horizontal Classic Layout (85.6mm x 54mm aspect ratio)
                return (
                  <div
                    key={st._id}
                    className="w-full bg-white rounded-xl border-2 border-slate-800 shadow-sm overflow-hidden flex flex-col justify-between text-slate-900"
                    style={{ aspectRatio: "1.58 / 1", minHeight: "220px" }}
                  >
                    {/* Header */}
                    <div className="bg-slate-900 text-white px-3 py-2 flex items-center justify-between border-b border-amber-400">
                      <div className="flex items-center gap-2 truncate">
                        <img
                          src={displayLogo}
                          alt="Logo"
                          className="w-7 h-7 object-contain rounded bg-white p-0.5"
                        />
                        <div className="truncate leading-tight">
                          <h4 className="text-[11px] font-black tracking-tight truncate uppercase">
                            {schoolName || "The Harvard Grammar School"}
                          </h4>
                          <span className="text-[8px] font-bold tracking-widest text-emerald-400 uppercase">
                            Student Identity Card
                          </span>
                        </div>
                      </div>
                      <span className="text-[8px] font-bold bg-amber-400 text-slate-950 px-1.5 py-0.5 rounded">
                        2026-27
                      </span>
                    </div>

                    {/* Body */}
                    <div className="p-3 flex items-center gap-3 flex-1">
                      {/* Photo */}
                      <div className="w-20 h-24 rounded-md border border-slate-300 overflow-hidden bg-slate-100 shrink-0 flex items-center justify-center">
                        {studentPhoto ? (
                          <img
                            src={studentPhoto}
                            alt={stName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User size={32} className="text-slate-400" />
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 text-[11px] space-y-0.5 leading-snug">
                        <div className="font-black text-sm text-slate-900 truncate">
                          {stName}
                        </div>
                        <div className="text-[10px] font-bold text-emerald-700">
                          Class: {stClass}
                        </div>
                        <div className="text-[10px] text-slate-600">
                          <span className="font-semibold">Roll No:</span> {st.rollNumber || "—"}
                        </div>
                        {stFather && (
                          <div className="text-[10px] text-slate-600 truncate">
                            <span className="font-semibold">Father:</span> {stFather}
                          </div>
                        )}
                        {(st.guardianPhone || st.phone) && (
                          <div className="text-[10px] text-slate-600">
                            <span className="font-semibold">Emergency:</span> {st.guardianPhone || st.phone}
                          </div>
                        )}
                      </div>

                      {/* QR */}
                      <div className="shrink-0 text-center">
                        {qr ? (
                          <img src={qr} alt="QR" className="w-16 h-16 mx-auto border border-slate-200 rounded p-0.5" />
                        ) : (
                          <div className="w-16 h-16 bg-slate-100 rounded" />
                        )}
                        <span className="text-[7px] text-slate-400 uppercase tracking-tighter block mt-0.5">
                          Scan to Verify
                        </span>
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="bg-slate-100 px-3 py-1 border-t border-slate-200 flex items-center justify-between text-[8px] text-slate-500">
                      <span>Card valid for academic session</span>
                      <span className="font-bold text-slate-700">Authorized Signature</span>
                    </div>
                  </div>
                );
              }

              // Vertical Badge Layout (Standard Lanyard Format)
              return (
                <div
                  key={st._id}
                  className="w-full bg-white rounded-2xl border-2 border-slate-800 shadow-sm overflow-hidden flex flex-col justify-between text-slate-900 text-center relative"
                  style={{ minHeight: "360px" }}
                >
                  {/* Lanyard punch hole preview for screen */}
                  <div className="no-print w-10 h-2 bg-slate-200 rounded-full mx-auto mt-2 mb-1" />

                  {/* Header Banner */}
                  <div className="text-white pt-3 pb-6 px-3 relative border-b-2 border-emerald-400" style={{ backgroundColor: schoolBrandColor || "#1a446c" }}>
                    <img
                      src={displayLogo}
                      alt="Logo"
                      className="w-8 h-8 object-contain rounded-full bg-white p-0.5 mx-auto mb-1 shadow-xs"
                    />
                    <h4 className="text-[11px] font-black uppercase tracking-tight line-clamp-1">
                      {schoolName || "The Harvard Grammar School"}
                    </h4>
                    <p className="text-[8px] font-bold text-emerald-400 tracking-wider uppercase">
                      Official Student Pass
                    </p>
                  </div>

                  {/* Circular Avatar Floating Over Header */}
                  <div className="-mt-8 mx-auto relative z-10">
                    <div className="w-20 h-20 rounded-full border-3 border-white shadow-md overflow-hidden bg-slate-100 flex items-center justify-center mx-auto">
                      {studentPhoto ? (
                        <img
                          src={studentPhoto}
                          alt={stName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User size={36} className="text-slate-400" />
                      )}
                    </div>
                  </div>

                  {/* Student Details */}
                  <div className="px-4 py-2 space-y-1">
                    <h3 className="text-sm font-black text-slate-900 tracking-tight leading-snug">
                      {stName}
                    </h3>
                    <div className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      Class: {stClass}
                    </div>

                    <div className="pt-2 grid grid-cols-2 gap-1 text-[10px] text-left border-t border-slate-100 mt-2">
                      <div className="text-slate-500">Roll Number:</div>
                      <div className="font-bold text-slate-900 text-right">{st.rollNumber || "—"}</div>

                      {stFather && (
                        <>
                          <div className="text-slate-500 truncate">Father Name:</div>
                          <div className="font-semibold text-slate-800 text-right truncate">{stFather}</div>
                        </>
                      )}

                      {(st.guardianPhone || st.phone) && (
                        <>
                          <div className="text-slate-500">Emergency:</div>
                          <div className="font-semibold text-slate-800 text-right">{st.guardianPhone || st.phone}</div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* QR & Verification */}
                  <div className="px-4 pb-2 pt-1 flex items-center justify-between border-t border-slate-100">
                    <div className="text-left text-[8px] text-slate-400 leading-tight">
                      <div>Session 2026-27</div>
                      {displayStamp && (
                        <img src={displayStamp} alt="Principal Stamp" className="h-6 object-contain mt-1" />
                      )}
                      <div className="font-bold text-slate-700 mt-0.5">Principal Seal</div>
                      {schoolAddress && (
                        <div className="text-[7px] text-slate-400 truncate max-w-[120px]">{schoolAddress}</div>
                      )}
                    </div>
                    {qr ? (
                      <div className="text-center">
                        <img src={qr} alt="QR" className="w-12 h-12 border border-slate-200 rounded p-0.5" />
                        <span className="text-[6px] text-slate-400 uppercase tracking-tighter block">
                          QR Verify
                        </span>
                      </div>
                    ) : (
                      <div className="w-12 h-12 bg-slate-100 rounded" />
                    )}
                  </div>

                  {/* Card Bottom Stripe */}
                  <div className="h-1.5 bg-gradient-to-r from-emerald-600 via-amber-400 to-indigo-600" />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
