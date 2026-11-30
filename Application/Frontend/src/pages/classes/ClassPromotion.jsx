import { useState, useEffect } from "react";
import { getAllClasses, getPromotionPreview, promoteStudents } from "../../Api/Class_Api.js";
import toast from "react-hot-toast";
import { confirmToast } from "../../utils/toastHelpers.jsx";
import {
  GraduationCap,
  ArrowRight,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCcw,
  Users,
  Award,
  ShieldAlert,
  Loader2,
  Calendar,
} from "lucide-react";

export default function ClassPromotion() {
  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [loadingClasses, setLoadingClasses] = useState(true);

  // Preview state
  const [previewData, setPreviewData] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  // Action configuration
  const [action, setAction] = useState("promote"); // "promote" | "graduate"
  const [targetClassId, setTargetClassId] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Load available classes
  useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    try {
      setLoadingClasses(true);
      const res = await getAllClasses();
      const list = res.data || [];
      setClasses(list);
      if (list.length > 0) {
        setSelectedClassId(list[0]._id);
      }
    } catch (err) {
      toast.error(err.message || "Failed to load classes");
    } finally {
      setLoadingClasses(false);
    }
  };

  // Load students preview when source class changes
  useEffect(() => {
    if (!selectedClassId) return;
    loadPreview(selectedClassId);
  }, [selectedClassId]);

  const loadPreview = async (classId) => {
    try {
      setLoadingPreview(true);
      setPreviewData(null);
      const data = await getPromotionPreview(classId);
      setPreviewData(data);

      // Auto-configure action: if class is Matric, default to graduate, else promote
      const isMatric = data.sourceClass?.isMatric;
      if (isMatric) {
        setAction("graduate");
      } else {
        setAction("promote");
        // Try to pre-select next logical class if available
        const currentIdx = classes.findIndex((c) => c._id === classId);
        if (currentIdx !== -1 && currentIdx + 1 < classes.length) {
          setTargetClassId(classes[currentIdx + 1]._id);
        } else {
          setTargetClassId("");
        }
      }

      // Pre-select all students recommended for promotion/graduation (passed)
      const passedIds = (data.students || [])
        .filter((s) => s.recommendedAction !== "repeat")
        .map((s) => s._id);
      setSelectedStudentIds(passedIds.length > 0 ? passedIds : (data.students || []).map((s) => s._id));
    } catch (err) {
      toast.error(err.message || "Failed to load students preview");
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSelectAll = (checked) => {
    if (checked) {
      setSelectedStudentIds((previewData?.students || []).map((s) => s._id));
    } else {
      setSelectedStudentIds([]);
    }
  };

  const handleToggleStudent = (id) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const executeAction = async () => {
    try {
      setSubmitting(true);
      const res = await promoteStudents({
        sourceClassId: selectedClassId,
        targetClassId: action === "promote" ? targetClassId : null,
        studentIds: selectedStudentIds,
        action,
      });

      toast.success(res.message || "Operation completed successfully!");
      await loadPreview(selectedClassId);
    } catch (err) {
      toast.error(err.message || "Failed to process students");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = () => {
    if (selectedStudentIds.length === 0) {
      return toast.error("Please select at least one student to continue.");
    }

    if (action === "promote" && !targetClassId) {
      return toast.error("Please select a target/destination class.");
    }

    if (action === "promote" && targetClassId === selectedClassId) {
      return toast.error("Target class cannot be the same as the current class.");
    }

    const targetClassName = classes.find((c) => c._id === targetClassId)?.name || "target class";
    const confirmMsg =
      action === "graduate"
        ? `Graduate ${selectedStudentIds.length} student(s) from "${sourceClass?.name}"? They will be archived as alumni.`
        : `Promote ${selectedStudentIds.length} student(s) from "${sourceClass?.name}" to "${targetClassName}"?`;

    confirmToast(
      confirmMsg,
      executeAction,
      {
        confirmText: action === "graduate" ? "Graduate" : "Promote",
        confirmClass: action === "graduate" ? "bg-purple-600 hover:bg-purple-700 text-white" : "bg-[#326080] hover:bg-[#254961] text-white",
      }
    );
  };

  const students = previewData?.students || [];
  const sourceClass = previewData?.sourceClass;
  const isMatric = sourceClass?.isMatric;

  const passedCount = students.filter((s) => s.recommendedAction !== "repeat").length;
  const repeatCount = students.filter((s) => s.recommendedAction === "repeat").length;

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <GraduationCap className="text-[#326080]" size={26} />
            Class Promotion & Graduation
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Promote passed students to the next grade or archive Matric/10th students as Graduated Alumni
          </p>
        </div>
      </div>

      {/* ── Selection & Action Panel ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 1. Source Class Dropdown */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              1. Current Class
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              disabled={loadingClasses || submitting}
              className="w-full text-xs sm:text-sm font-semibold border border-slate-200 rounded-xl px-3 py-2.5 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#326080]/30"
            >
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} {c.section ? `(${c.section})` : ""} - {c.academicYear}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Action Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              2. Action Type
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAction("promote")}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 ${
                  action === "promote"
                    ? "bg-[#326080] text-white border-[#326080] shadow-xs"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <ArrowRight size={14} /> Promote to Next Class
              </button>
              <button
                type="button"
                onClick={() => setAction("graduate")}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 ${
                  action === "graduate"
                    ? "bg-purple-700 text-white border-purple-700 shadow-xs"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <GraduationCap size={15} /> Graduate (Matric)
              </button>
            </div>
          </div>

          {/* 3. Destination Class (if promote) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              3. Destination Class
            </label>
            {action === "promote" ? (
              <select
                value={targetClassId}
                onChange={(e) => setTargetClassId(e.target.value)}
                disabled={submitting}
                className="w-full text-xs sm:text-sm font-semibold border border-slate-200 rounded-xl px-3 py-2.5 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#326080]/30"
              >
                <option value="">-- Select Target Class --</option>
                {classes
                  .filter((c) => c._id !== selectedClassId)
                  .map((c) => (
                    <option key={c._id} value={c._id}>
                      Promote to: {c.name} ({c.section || "A"}) - {c.academicYear}
                    </option>
                  ))}
              </select>
            ) : (
              <div className="py-2.5 px-3 rounded-xl bg-purple-50 border border-purple-200 text-purple-800 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 size={15} className="text-purple-600" />
                Will archive as &ldquo;Graduated Alumni&rdquo; (No next class)
              </div>
            )}
          </div>
        </div>

        {/* Informative Warning / Notice Banner */}
        {isMatric && (
          <div className="p-3.5 bg-purple-50 border border-purple-200 rounded-xl text-xs text-purple-900 flex items-start gap-2.5">
            <GraduationCap size={18} className="text-purple-600 shrink-0 mt-0.5" />
            <div>
              <strong>Final Class Detected:</strong> This class is recognized as Matric/10th. Selecting <strong>Graduate</strong> will mark students as officially passed out, keeping their academic transcripts permanently safe while removing them from daily active attendance.
            </div>
          </div>
        )}
      </div>

      {/* ── Summary Counters Strip ── */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden mb-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <svg className="w-4 h-4 text-slate-500 stroke-[1.75]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
              <span>Total Enrolled</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {students.length}
            </div>
            <div className="text-xs font-normal text-slate-500">
              Class roster size
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <svg className="w-4 h-4 text-slate-500 stroke-[1.75]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Recommended (Pass)</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {passedCount}
            </div>
            <div className="text-xs font-semibold text-emerald-600">
              Eligible for next grade
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <svg className="w-4 h-4 text-slate-500 stroke-[1.75]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>Needs Attention</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {repeatCount}
            </div>
            <div className="text-xs font-semibold text-amber-600">
              Suggested repeat/review
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <svg className="w-4 h-4 text-slate-500 stroke-[1.75]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <span>Selected for Action</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {selectedStudentIds.length} / {students.length}
            </div>
            <div className="text-xs font-semibold text-indigo-600">
              Ready for batch promotion
            </div>
          </div>
        </div>
      </div>

      {/* ── Students Review Table ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#326080]" />
            <h3 className="font-bold text-slate-800 text-sm">
              Students in {sourceClass?.name || "Class"} ({students.length})
            </h3>
          </div>

          {/* Quick Select Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelectAll(true)}
              className="px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={() => setSelectedStudentIds(students.filter((s) => s.recommendedAction !== "repeat").map((s) => s._id))}
              className="px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
            >
              Select Only Passed
            </button>
            <button
              type="button"
              onClick={() => handleSelectAll(false)}
              className="px-2.5 py-1 text-xs font-semibold text-slate-500 hover:text-slate-800 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Deselect All
            </button>
          </div>
        </div>

        {loadingPreview ? (
          <div className="py-16 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#326080] mb-2" />
            <span className="text-xs">Loading students and exam records...</span>
          </div>
        ) : students.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-xs">
            No students enrolled in this class.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={selectedStudentIds.length === students.length && students.length > 0}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      className="rounded border-slate-300 text-[#326080] focus:ring-[#326080]"
                    />
                  </th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Roll No</th>
                  <th className="py-3 px-4">Current Status</th>
                  <th className="py-3 px-4">Latest Exam Performance</th>
                  <th className="py-3 px-4 text-center">Recommended</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {students.map((s) => {
                  const isChecked = selectedStudentIds.includes(s._id);
                  const exam = s.latestExam;
                  return (
                    <tr
                      key={s._id}
                      onClick={() => handleToggleStudent(s._id)}
                      className={`cursor-pointer transition ${
                        isChecked ? "bg-[#326080]/5 hover:bg-[#326080]/10" : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="py-3.5 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleStudent(s._id)}
                          className="rounded border-slate-300 text-[#326080] focus:ring-[#326080]"
                        />
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900 flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-slate-200 text-[#326080] flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                          {s.profileImage ? (
                            <img src={s.profileImage} alt="" className="w-full h-full object-cover" />
                          ) : (
                            s.name.charAt(0)
                          )}
                        </div>
                        <span>{s.name}</span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-600">#{s.rollNumber}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            s.status === "graduated"
                              ? "bg-purple-100 text-purple-800"
                              : s.status === "active"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {exam ? (
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-800">
                              {exam.obtainedMarks} / {exam.totalMarks}
                            </span>
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                              Grade {exam.grade}
                            </span>
                            {exam.status === "pass" ? (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                                <CheckCircle2 size={10} /> Pass
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-red-700 bg-red-50 px-1.5 py-0.5 rounded">
                                <XCircle size={10} /> Fail
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px]">No exam record yet</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {s.recommendedAction === "graduate" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800">
                            <GraduationCap size={11} /> Graduate
                          </span>
                        )}
                        {s.recommendedAction === "promote" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            <ArrowRight size={11} /> Promote
                          </span>
                        )}
                        {s.recommendedAction === "repeat" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                            <RotateCcw size={11} /> Repeat Class
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Bottom Execution Bar ── */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500 font-medium">
            <strong>{selectedStudentIds.length}</strong> of {students.length} students selected for{" "}
            <span className="font-bold text-slate-800 uppercase">{action}</span>.
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || selectedStudentIds.length === 0}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-sm transition flex items-center gap-2 ${
              action === "graduate"
                ? "bg-purple-700 hover:bg-purple-800 disabled:opacity-50"
                : "bg-[#326080] hover:bg-[#254961] disabled:opacity-50"
            }`}
          >
            {submitting ? (
              <>
                <Loader2 size={15} className="animate-spin" /> Processing...
              </>
            ) : action === "graduate" ? (
              <>
                <GraduationCap size={16} /> Graduate & Archive {selectedStudentIds.length} Students
              </>
            ) : (
              <>
                <ArrowRight size={16} /> Promote {selectedStudentIds.length} Students to Selected Class
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
