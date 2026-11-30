import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  X,
  GraduationCap,
  Users,
  School,
  DollarSign,
  CalendarCheck,
  ArrowRight,
  Phone,
  Hash,
  FileSpreadsheet,
  Settings,
  UsersRound,
  BookOpen,
  Clock,
  Megaphone,
  TrendingDown,
  Loader2,
  ChevronLeft,
  ExternalLink,
} from "lucide-react";
import { globalSearch, getStudentQuickSummary } from "../../Api/Search_Api.js";
import { useAuth } from "../../pages/auth/useAuth.js";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

const QUICK_PAGES = [
  { label: "Dashboard Overview", path: "/", icon: School, keywords: "home dashboard stats" },
  { label: "All Students", path: "/students", icon: GraduationCap, keywords: "students admission list" },
  { label: "Add New Student", path: "/students/add", icon: GraduationCap, keywords: "new student admit register" },
  { label: "Families & Siblings", path: "/students/families", icon: UsersRound, keywords: "family sibling discount challan group" },
  { label: "Student ID Cards", path: "/students/id-cards", icon: GraduationCap, keywords: "id card print" },
  { label: "Certificates & SLC", path: "/students/certificates", icon: GraduationCap, keywords: "certificate slc leaving character" },
  { label: "Teachers Directory", path: "/teachers", icon: Users, keywords: "teachers staff faculty" },
  { label: "Teacher Payroll", path: "/teachers/payroll", icon: DollarSign, keywords: "salary payroll payslip", adminOnly: true },
  { label: "Mark Attendance", path: "/attendance/mark", icon: CalendarCheck, keywords: "attendance present absent mark" },
  { label: "Attendance Reports", path: "/attendance/reports", icon: CalendarCheck, keywords: "attendance report monthly" },
  { label: "Fee Records & Invoices", path: "/fees", icon: DollarSign, keywords: "fee voucher challan pending overdue" },
  { label: "Collect Fee", path: "/fees/collection", icon: DollarSign, keywords: "collect fee payment receipt" },
  { label: "Exams & Marks Entry", path: "/exams/marks", icon: FileSpreadsheet, keywords: "exam marks entry grades" },
  { label: "Exam Result Reports", path: "/exams/results", icon: FileSpreadsheet, keywords: "result card report gazette" },
  { label: "Subjects", path: "/subjects", icon: BookOpen, keywords: "subjects curriculum" },
  { label: "Timetable", path: "/timetable", icon: Clock, keywords: "timetable schedule periods" },
  { label: "Notice Board", path: "/notices", icon: Megaphone, keywords: "notices circular announcement" },
  { label: "School Expenses", path: "/expenses", icon: TrendingDown, keywords: "expenses budget voucher", adminOnly: true },
  { label: "White-Label School Settings", path: "/settings", icon: Settings, keywords: "branding logo stamp color settings address", adminOnly: true },
];

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function GlobalSearchModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const inputRef = useRef(null);

  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState({ students: [], teachers: [], classes: [] });
  const [activeIndex, setActiveIndex] = useState(0);

  // Student 360 Quick Preview State
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [quickLoading, setQuickLoading] = useState(false);
  const [quickData, setQuickData] = useState(null);
  const [quickError, setQuickError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery("");
      setResults({ students: [], teachers: [], classes: [] });
      setSelectedStudentId(null);
      setQuickData(null);
      setQuickError("");
      setActiveIndex(0);
    }
  }, [isOpen]);

  // Debounced DB Search
  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults({ students: [], teachers: [], classes: [] });
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await globalSearch(trimmed, controller.signal);
        setResults({
          students: data?.students || [],
          teachers: data?.teachers || [],
          classes: data?.classes || [],
        });
        setActiveIndex(0);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Global search error:", err);
        }
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, isOpen]);

  // Fetch Student 360 Summary when a student is clicked
  const openStudentQuickView = async (studentId) => {
    setSelectedStudentId(studentId);
    setQuickLoading(true);
    setQuickError("");
    setQuickData(null);
    try {
      const data = await getStudentQuickSummary(studentId);
      setQuickData(data);
    } catch (err) {
      setQuickError(err.message || "Failed to load student details");
    } finally {
      setQuickLoading(false);
    }
  };

  const filteredPages = useMemo(() => {
    const q = query.trim().toLowerCase();
    const allowed = QUICK_PAGES.filter((p) => !p.adminOnly || isAdmin);
    if (!q) return allowed.slice(0, 6);
    return allowed
      .filter(
        (p) =>
          p.label.toLowerCase().includes(q) ||
          p.keywords.toLowerCase().includes(q) ||
          p.path.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [query, isAdmin]);

  // Flattened navigable items for arrow keys
  const flatItems = useMemo(() => {
    const list = [];
    results.students.forEach((s) => list.push({ type: "student", item: s }));
    results.teachers.forEach((t) => list.push({ type: "teacher", item: t }));
    results.classes.forEach((c) => list.push({ type: "class", item: c }));
    filteredPages.forEach((p) => list.push({ type: "page", item: p }));
    return list;
  }, [results, filteredPages]);

  const handleSelectFlat = (entry) => {
    if (!entry) return;
    if (entry.type === "student") {
      openStudentQuickView(entry.item._id);
    } else if (entry.type === "teacher") {
      onClose();
      navigate(`/teachers?search=${encodeURIComponent(entry.item.name || entry.item.employeeId || "")}`);
    } else if (entry.type === "class") {
      onClose();
      navigate("/classes");
    } else if (entry.type === "page") {
      onClose();
      navigate(entry.item.path);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (selectedStudentId) {
          setSelectedStudentId(null);
          setQuickData(null);
          setTimeout(() => inputRef.current?.focus(), 20);
        } else {
          onClose();
        }
      } else if (!selectedStudentId && flatItems.length > 0) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setActiveIndex((prev) => (prev + 1) % flatItems.length);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
        } else if (e.key === "Enter") {
          e.preventDefault();
          handleSelectFlat(flatItems[activeIndex]);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, selectedStudentId, flatItems, activeIndex]);

  if (!isOpen) return null;

  const jumpTo = (path) => {
    onClose();
    navigate(path);
  };

  const resolveImg = (img) => {
    if (!img) return null;
    if (img.startsWith("http")) return img;
    return `${API_BASE}${img.startsWith("/") ? "" : "/"}${img}`;
  };

  let runningIdx = -1;

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-xs flex items-start justify-center pt-[8vh] sm:pt-[11vh] px-3 sm:px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Search Bar */}
        <div className="flex items-center gap-2.5 px-4 py-3.5 border-b border-slate-100">
          {selectedStudentId ? (
            <button
              onClick={() => {
                setSelectedStudentId(null);
                setQuickData(null);
                setTimeout(() => inputRef.current?.focus(), 20);
              }}
              className="p-1 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
              title="Back to search results"
            >
              <ChevronLeft size={18} />
            </button>
          ) : (
            <Search size={18} className="text-slate-400 shrink-0" />
          )}

          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              if (selectedStudentId) setSelectedStudentId(null);
              setQuery(e.target.value);
            }}
            placeholder="Search student name, roll no, phone, guardian, teacher, or page..."
            className="flex-1 text-sm text-slate-800 placeholder:text-slate-400 outline-none bg-transparent"
          />

          {loading && <Loader2 size={16} className="text-slate-400 animate-spin shrink-0" />}

          {query && (
            <button
              onClick={() => {
                setQuery("");
                setSelectedStudentId(null);
                inputRef.current?.focus();
              }}
              className="text-xs text-slate-400 hover:text-slate-600 px-1.5 py-0.5 rounded cursor-pointer"
            >
              Clear
            </button>
          )}

          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            aria-label="Close search"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body: Either Student 360 Quick View OR Search Results */}
        <div className="overflow-y-auto flex-1">
          {selectedStudentId ? (
            <div className="p-4 sm:p-5 space-y-4">
              {quickLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400">
                  <Loader2 size={24} className="animate-spin text-[#1a446c]" />
                  <span className="text-xs font-medium">Loading live student records...</span>
                </div>
              ) : quickError ? (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {quickError}
                </div>
              ) : quickData ? (
                <>
                  {/* Student Header Card */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      {resolveImg(quickData.student.profileImage) ? (
                        <img
                          src={resolveImg(quickData.student.profileImage)}
                          alt={quickData.student.firstName}
                          className="w-12 h-12 rounded-full object-cover border border-slate-200"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-base border border-slate-200">
                          {(quickData.student.firstName?.[0] || "S").toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-bold text-slate-900">
                            {quickData.student.firstName} {quickData.student.lastName}
                          </h3>
                          <span className="px-2 py-0.5 text-[10px] font-semibold uppercase rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                            {quickData.student.status || "active"}
                          </span>
                          {quickData.student.familyCode && (
                            <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                              {quickData.student.familyCode}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                          <span className="flex items-center gap-1">
                            <Hash size={12} /> Roll: {quickData.student.rollNumber || "—"}
                          </span>
                          <span className="flex items-center gap-1">
                            <School size={12} /> {quickData.student.currentClass?.name || "Unassigned"}
                            {quickData.student.section ? ` (${quickData.student.section})` : ""}
                          </span>
                          <span className="flex items-center gap-1">
                            <Phone size={12} /> {quickData.student.guardian?.phone || quickData.student.phone || "—"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Action Deep Links */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      onClick={() =>
                        jumpTo(
                          `/students?search=${encodeURIComponent(
                            quickData.student.rollNumber || quickData.student.firstName
                          )}`
                        )
                      }
                      className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition cursor-pointer"
                    >
                      <GraduationCap size={14} className="text-slate-500" />
                      Profile
                    </button>
                    <button
                      onClick={() =>
                        jumpTo(
                          `/fees?search=${encodeURIComponent(
                            quickData.student.rollNumber || quickData.student.firstName
                          )}`
                        )
                      }
                      className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition cursor-pointer"
                    >
                      <DollarSign size={14} className="text-slate-500" />
                      Fee History
                    </button>
                    <button
                      onClick={() =>
                        jumpTo(
                          `/attendance?search=${encodeURIComponent(
                            quickData.student.rollNumber || quickData.student.firstName
                          )}`
                        )
                      }
                      className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition cursor-pointer"
                    >
                      <CalendarCheck size={14} className="text-slate-500" />
                      Attendance
                    </button>
                    <button
                      onClick={() =>
                        jumpTo(
                          quickData.student.familyCode
                            ? `/students/families?family=${encodeURIComponent(quickData.student.familyCode)}`
                            : "/students/families"
                        )
                      }
                      className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition cursor-pointer"
                    >
                      <UsersRound size={14} className="text-slate-500" />
                      {quickData.student.familyCode ? "Family Challan" : "Link Family"}
                    </button>
                  </div>

                  {/* Live Attendance + Fee Strip */}
                  <div className="bg-slate-50/70 rounded-xl border border-slate-200/80 overflow-hidden">
                    <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/70">
                      <div className="p-3">
                        <div className="text-[11px] font-medium text-slate-500">Attendance Rate</div>
                        <div className="text-lg font-bold text-slate-900 mt-0.5">
                          {quickData.attendanceSummary.attendanceRate !== null
                            ? `${quickData.attendanceSummary.attendanceRate}%`
                            : "—"}
                        </div>
                        <div className="text-[11px] text-emerald-600 font-medium">
                          {quickData.attendanceSummary.present}P / {quickData.attendanceSummary.absent}A / {quickData.attendanceSummary.leave}L
                        </div>
                      </div>
                      <div className="p-3">
                        <div className="text-[11px] font-medium text-slate-500">Fee Paid</div>
                        <div className="text-lg font-bold text-slate-900 mt-0.5">
                          Rs {quickData.feeSummary.totalPaid.toLocaleString()}
                        </div>
                        <div className="text-[11px] text-emerald-600 font-medium">Received</div>
                      </div>
                      <div className="p-3">
                        <div className="text-[11px] font-medium text-slate-500">Pending Dues</div>
                        <div className="text-lg font-bold text-slate-900 mt-0.5">
                          Rs {quickData.feeSummary.totalPending.toLocaleString()}
                        </div>
                        <div
                          className={`text-[11px] font-medium ${
                            quickData.feeSummary.totalPending > 0 ? "text-rose-600" : "text-emerald-600"
                          }`}
                        >
                          {quickData.feeSummary.totalPending > 0 ? "Balance due" : "All clear"}
                        </div>
                      </div>
                      <div className="p-3">
                        <div className="text-[11px] font-medium text-slate-500">Guardian</div>
                        <div className="text-sm font-bold text-slate-900 mt-1 truncate">
                          {quickData.student.guardian?.name || "—"}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {quickData.student.guardian?.cnic || quickData.student.guardian?.relationship || "Guardian"}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Linked Siblings (if any) */}
                  {quickData.siblings?.length > 0 && (
                    <div className="space-y-1.5">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Linked Siblings ({quickData.student.familyCode})
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {quickData.siblings.map((sib) => (
                          <button
                            key={sib._id}
                            onClick={() => openStudentQuickView(sib._id)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-50/70 hover:bg-indigo-100 text-indigo-800 text-xs font-semibold transition cursor-pointer"
                          >
                            <span>
                              {sib.firstName} {sib.lastName}
                            </span>
                            <span className="text-[10px] text-indigo-500">
                              ({sib.currentClass?.name || sib.rollNumber || "Sibling"})
                            </span>
                            <ExternalLink size={11} />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recent Fee Invoices */}
                  {quickData.feeSummary.recentFees?.length > 0 && (
                    <div className="space-y-1.5">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Recent Fee Invoices
                      </h4>
                      <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
                        {quickData.feeSummary.recentFees.map((f) => {
                          const net = Math.max(
                            0,
                            (Number(f.amount) || 0) + (Number(f.fine) || 0) - (Number(f.discount) || 0)
                          );
                          return (
                            <div
                              key={f._id}
                              className="px-3 py-2 bg-white flex items-center justify-between text-xs"
                            >
                              <div>
                                <span className="font-semibold text-slate-800 capitalize">
                                  {f.feeType}
                                </span>
                                <span className="text-slate-400 ml-1.5">
                                  {f.month ? `${MONTHS_SHORT[f.month - 1]} ` : ""}
                                  {f.year}
                                </span>
                                {f.discount > 0 && (
                                  <span className="ml-1.5 text-[10px] text-emerald-600 font-semibold">
                                    (Disc Rs {f.discount})
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2.5">
                                <span className="font-bold text-slate-800">
                                  Rs {net.toLocaleString()}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                                    f.status === "paid"
                                      ? "bg-emerald-50 text-emerald-700"
                                      : f.status === "overdue"
                                        ? "bg-rose-50 text-rose-700"
                                        : "bg-amber-50 text-amber-700"
                                  }`}
                                >
                                  {f.status}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              ) : null}
            </div>
          ) : (
            <div className="p-2.5 space-y-3">
              {/* Students Results */}
              {results.students.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Students ({results.students.length})
                  </div>
                  <div className="space-y-0.5">
                    {results.students.map((s) => {
                      runningIdx += 1;
                      const isActive = runningIdx === activeIndex;
                      return (
                        <button
                          key={s._id}
                          onClick={() => openStudentQuickView(s._id)}
                          className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 transition cursor-pointer ${
                            isActive ? "bg-slate-100" : "hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-bold text-slate-600 shrink-0">
                              {(s.firstName?.[0] || "S").toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-slate-800 truncate">
                                  {s.firstName} {s.lastName}
                                </span>
                                {s.rollNumber && (
                                  <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">
                                    #{s.rollNumber}
                                  </span>
                                )}
                                {s.familyCode && (
                                  <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded">
                                    {s.familyCode}
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-500 truncate">
                                {s.currentClass?.name || "Unassigned"}
                                {s.guardian?.name ? ` · Guardian: ${s.guardian.name}` : ""}
                                {s.guardian?.phone ? ` · ${s.guardian.phone}` : ""}
                              </div>
                            </div>
                          </div>
                          <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1 shrink-0">
                            Quick View <ArrowRight size={12} />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Teachers Results */}
              {results.teachers.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Teachers ({results.teachers.length})
                  </div>
                  <div className="space-y-0.5">
                    {results.teachers.map((t) => {
                      runningIdx += 1;
                      const isActive = runningIdx === activeIndex;
                      return (
                        <button
                          key={t._id}
                          onClick={() =>
                            jumpTo(`/teachers?search=${encodeURIComponent(t.name || t.employeeId || "")}`)
                          }
                          className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-3 transition cursor-pointer ${
                            isActive ? "bg-slate-100" : "hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 shrink-0">
                              <Users size={14} />
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-slate-800 truncate">
                                {t.name}{" "}
                                {t.employeeId && (
                                  <span className="text-[11px] font-mono text-slate-400">
                                    ({t.employeeId})
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-500 truncate">
                                {t.subject || "Faculty"} {t.phone ? `· ${t.phone}` : ""}
                              </div>
                            </div>
                          </div>
                          <ArrowRight size={13} className="text-slate-400 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Classes Results */}
              {results.classes.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Classes ({results.classes.length})
                  </div>
                  <div className="space-y-0.5">
                    {results.classes.map((cl) => {
                      runningIdx += 1;
                      const isActive = runningIdx === activeIndex;
                      return (
                        <button
                          key={cl._id}
                          onClick={() => jumpTo("/classes")}
                          className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-3 transition cursor-pointer ${
                            isActive ? "bg-slate-100" : "hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <School size={15} className="text-slate-500" />
                            <span className="text-sm font-semibold text-slate-800">
                              {cl.name} {cl.section ? `— ${cl.section}` : ""}
                            </span>
                          </div>
                          <ArrowRight size={13} className="text-slate-400" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quick Navigation Pages */}
              {filteredPages.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {query.trim() ? "Matching Pages" : "Quick Navigation"}
                  </div>
                  <div className="space-y-0.5">
                    {filteredPages.map((p) => {
                      runningIdx += 1;
                      const isActive = runningIdx === activeIndex;
                      const Icon = p.icon;
                      return (
                        <button
                          key={p.path}
                          onClick={() => jumpTo(p.path)}
                          className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between transition cursor-pointer ${
                            isActive ? "bg-slate-100" : "hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
                            <Icon size={15} className="text-slate-500 stroke-[1.75]" />
                            <span>{p.label}</span>
                          </div>
                          <span className="text-[11px] text-slate-400 font-mono">{p.path}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Empty state */}
              {query.trim() && !loading && flatItems.length === 0 && (
                <div className="py-10 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    No results found for "{query}"
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Try searching by student name, roll number, guardian phone, CNIC, or family code.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
