import { useState, useEffect } from "react";
import { getAllTeachers } from "../../Api/Teacher_Api.js";
import { useAuth } from "../auth/useAuth.js";
import QRCode from "qrcode";
import toast from "react-hot-toast";
import {
  CreditCard,
  Printer,
  Search,
  CheckSquare,
  Square,
  Users,
  Phone,
  User,
  ShieldCheck,
  Briefcase,
} from "lucide-react";

export default function TeacherIDCards() {
  const { schoolName, schoolLogo } = useAuth();
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [qrCodes, setQrCodes] = useState({});
  const [cardOrientation, setCardOrientation] = useState("vertical"); // "vertical" | "horizontal"

  const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";
  const displayLogo = schoolLogo
    ? schoolLogo.startsWith("http")
      ? schoolLogo
      : `${API_BASE}${schoolLogo}`
    : "/vite.svg";

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await getAllTeachers();
      const list = Array.isArray(res) ? res : res.data || [];
      setTeachers(list);

      // Pre-select first 8 teachers
      const initialSelected = new Set(list.slice(0, 8).map((t) => t._id));
      setSelectedIds(initialSelected);
    } catch (err) {
      toast.error("Failed to load staff list: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredTeachers = teachers.filter((t) => {
    return (
      t.name?.toLowerCase().includes(search.toLowerCase()) ||
      t.subject?.toLowerCase().includes(search.toLowerCase()) ||
      t.employeeId?.toLowerCase().includes(search.toLowerCase())
    );
  });

  // Generate QR codes for selected teachers
  useEffect(() => {
    const generateQRs = async () => {
      const newQRs = {};
      const currentHost = window.location.origin;

      for (const t of teachers) {
        if (selectedIds.has(t._id)) {
          const verifyUrl = `${currentHost}/teacher-portal?verify=${t._id}&emp=${t.employeeId || ""}`;
          try {
            const dataUrl = await QRCode.toDataURL(verifyUrl, {
              margin: 1,
              width: 120,
              color: {
                dark: "#0f172a",
                light: "#ffffff",
              },
            });
            newQRs[t._id] = dataUrl;
          } catch (err) {
            console.error("QR generation error:", err);
          }
        }
      }
      setQrCodes(newQRs);
    };

    if (selectedIds.size > 0) {
      generateQRs();
    }
  }, [selectedIds, teachers]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    setSelectedIds(new Set(filteredTeachers.map((t) => t._id)));
  };

  const handleDeselectAll = () => {
    setSelectedIds(new Set());
  };

  const handlePrint = () => {
    if (selectedIds.size === 0) {
      toast.error("Please select at least one staff card to print.");
      return;
    }
    window.print();
  };

  const selectedList = teachers.filter((t) => selectedIds.has(t._id));

  return (
    <div className="space-y-6">
      {/* Print-only CSS injected */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #print-staff-cards-area, #print-staff-cards-area * {
            visibility: visible;
          }
          #print-staff-cards-area {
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
              <span className="p-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-100">
                <CreditCard size={18} />
              </span>
              <span className="text-xs font-semibold tracking-wider text-blue-700 uppercase">
                Staff ID Cards
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Teacher & Staff ID Cards
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Generate and print official employment ID cards for teachers and school staff.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handlePrint}
              disabled={selectedIds.size === 0}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs sm:text-sm font-semibold transition shadow-xs disabled:opacity-50"
            >
              <Printer size={16} />
              <span>Print {selectedIds.size} Selected Cards</span>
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
                placeholder="Search staff by name or subject..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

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
              Selected: <strong className="text-slate-900">{selectedIds.size}</strong> of {filteredTeachers.length}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleSelectAll}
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

      {/* Staff Selection Checkboxes */}
      <div className="no-print bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs">
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
          Select Faculty & Staff ({filteredTeachers.length} found):
        </h3>
        <div className="max-h-40 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 text-xs">
          {filteredTeachers.map((t) => {
            const isSelected = selectedIds.has(t._id);
            return (
              <button
                key={t._id}
                type="button"
                onClick={() => toggleSelect(t._id)}
                className={`p-2 rounded-lg border text-left flex items-start gap-2 transition ${
                  isSelected
                    ? "border-blue-500 bg-blue-50/50 text-slate-900"
                    : "border-slate-200 hover:bg-slate-50 text-slate-600"
                }`}
              >
                <div className="mt-0.5 text-blue-600 shrink-0">
                  {isSelected ? <CheckSquare size={14} /> : <Square size={14} className="text-slate-300" />}
                </div>
                <div className="truncate">
                  <div className="font-bold truncate text-[11px]">{t.name}</div>
                  <div className="text-[10px] text-slate-400 truncate">{t.subject || t.qualification || "Faculty"}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* STAFF CARDS PRINTABLE AREA */}
      <div id="print-staff-cards-area" className="space-y-4">
        {selectedList.length === 0 ? (
          <div className="no-print bg-white rounded-2xl border border-slate-200/80 p-12 text-center shadow-2xs">
            <CreditCard size={32} className="text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-800">No Cards Selected</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              Select one or more staff members from above to preview and print their official employee ID cards.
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
            {selectedList.map((t) => {
              const qr = qrCodes[t._id];
              const teacherPhoto = t.image || t.profileImage || t.photo;

              if (cardOrientation === "horizontal") {
                // Horizontal Classic Layout
                return (
                  <div
                    key={t._id}
                    className="w-full bg-white rounded-xl border-2 border-slate-800 shadow-sm overflow-hidden flex flex-col justify-between text-slate-900"
                    style={{ aspectRatio: "1.58 / 1", minHeight: "220px" }}
                  >
                    {/* Header */}
                    <div className="bg-slate-950 text-white px-3 py-2 flex items-center justify-between border-b border-blue-400">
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
                          <span className="text-[8px] font-bold tracking-widest text-blue-400 uppercase">
                            Faculty & Staff ID
                          </span>
                        </div>
                      </div>
                      <span className="text-[8px] font-bold bg-blue-500 text-white px-1.5 py-0.5 rounded">
                        Staff
                      </span>
                    </div>

                    {/* Body */}
                    <div className="p-3 flex items-center gap-3 flex-1">
                      {/* Photo */}
                      <div className="w-20 h-24 rounded-md border border-slate-300 overflow-hidden bg-slate-100 shrink-0 flex items-center justify-center">
                        {teacherPhoto ? (
                          <img
                            src={teacherPhoto}
                            alt={t.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User size={32} className="text-slate-400" />
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 text-[11px] space-y-0.5 leading-snug">
                        <div className="font-black text-sm text-slate-900 truncate">
                          {t.name}
                        </div>
                        <div className="text-[10px] font-bold text-blue-700">
                          {t.subject || "Senior Teacher"}
                        </div>
                        <div className="text-[10px] text-slate-600">
                          <span className="font-semibold">ID / Code:</span> {t.employeeId || t._id.slice(-6).toUpperCase()}
                        </div>
                        {t.phone && (
                          <div className="text-[10px] text-slate-600">
                            <span className="font-semibold">Contact:</span> {t.phone}
                          </div>
                        )}
                        {t.qualification && (
                          <div className="text-[10px] text-slate-500 truncate">
                            <span className="font-semibold">Education:</span> {t.qualification}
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
                          Staff Pass
                        </span>
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="bg-slate-100 px-3 py-1 border-t border-slate-200 flex items-center justify-between text-[8px] text-slate-500">
                      <span>Official Staff Identity Card</span>
                      <span className="font-bold text-slate-700">Authorized Signature</span>
                    </div>
                  </div>
                );
              }

              // Vertical Badge Layout
              return (
                <div
                  key={t._id}
                  className="w-full bg-white rounded-2xl border-2 border-slate-800 shadow-sm overflow-hidden flex flex-col justify-between text-slate-900 text-center relative"
                  style={{ minHeight: "360px" }}
                >
                  <div className="no-print w-10 h-2 bg-slate-200 rounded-full mx-auto mt-2 mb-1" />

                  {/* Header Banner */}
                  <div className="bg-gradient-to-b from-slate-950 to-blue-950 text-white pt-3 pb-6 px-3 relative border-b-2 border-blue-500">
                    <img
                      src={displayLogo}
                      alt="Logo"
                      className="w-8 h-8 object-contain rounded-full bg-white p-0.5 mx-auto mb-1 shadow-xs"
                    />
                    <h4 className="text-[11px] font-black uppercase tracking-tight line-clamp-1">
                      {schoolName || "The Harvard Grammar School"}
                    </h4>
                    <p className="text-[8px] font-bold text-blue-300 tracking-wider uppercase">
                      Faculty & Staff Pass
                    </p>
                  </div>

                  {/* Circular Avatar Floating Over Header */}
                  <div className="-mt-8 mx-auto relative z-10">
                    <div className="w-20 h-20 rounded-full border-3 border-white shadow-md overflow-hidden bg-slate-100 flex items-center justify-center mx-auto">
                      {teacherPhoto ? (
                        <img
                          src={teacherPhoto}
                          alt={t.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User size={36} className="text-slate-400" />
                      )}
                    </div>
                  </div>

                  {/* Teacher Details */}
                  <div className="px-4 py-2 space-y-1">
                    <h3 className="text-sm font-black text-slate-900 tracking-tight leading-snug">
                      {t.name}
                    </h3>
                    <div className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                      {t.subject || "Faculty Member"}
                    </div>

                    <div className="pt-2 grid grid-cols-2 gap-1 text-[10px] text-left border-t border-slate-100 mt-2">
                      <div className="text-slate-500">Employee ID:</div>
                      <div className="font-bold text-slate-900 text-right">{t.employeeId || t._id.slice(-6).toUpperCase()}</div>

                      {t.phone && (
                        <>
                          <div className="text-slate-500">Contact:</div>
                          <div className="font-semibold text-slate-800 text-right">{t.phone}</div>
                        </>
                      )}

                      {t.qualification && (
                        <>
                          <div className="text-slate-500 truncate">Qualification:</div>
                          <div className="font-semibold text-slate-800 text-right truncate">{t.qualification}</div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* QR & Verification */}
                  <div className="px-4 pb-2 pt-1 flex items-center justify-between border-t border-slate-100">
                    <div className="text-left text-[8px] text-slate-400 leading-tight">
                      <div>Official Employment</div>
                      <div className="font-bold text-slate-700 mt-1">Principal Seal</div>
                    </div>
                    {qr ? (
                      <div className="text-center">
                        <img src={qr} alt="QR" className="w-12 h-12 border border-slate-200 rounded p-0.5" />
                        <span className="text-[6px] text-slate-400 uppercase tracking-tighter block">
                          Verified Pass
                        </span>
                      </div>
                    ) : (
                      <div className="w-12 h-12 bg-slate-100 rounded" />
                    )}
                  </div>

                  {/* Card Bottom Stripe */}
                  <div className="h-1.5 bg-gradient-to-r from-blue-600 via-indigo-500 to-slate-900" />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
