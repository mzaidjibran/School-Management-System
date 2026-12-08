import { useState, useEffect } from "react";
import {
  getTeacherExams,
  getExamMarksSheet,
  submitExamMarksSheet,
} from "../../Api/Teacher_Portal_Api.js";
import toast from "react-hot-toast";
import {
  FileSpreadsheet,
  Save,
  Award,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Layers,
  Sparkles,
} from "lucide-react";

export default function TeacherMarksEntry() {
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState("");
  const [examMeta, setExamMeta] = useState(null);
  const [sheet, setSheet] = useState([]);
  const [loadingExams, setLoadingExams] = useState(true);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchExams = async () => {
      try {
        setLoadingExams(true);
        const res = await getTeacherExams();
        setExams(res || []);
        if (res && res.length > 0) {
          setSelectedExamId(res[0]._id);
        }
      } catch (err) {
        toast.error(err.message || "Failed to load exams");
      } finally {
        setLoadingExams(false);
      }
    };
    fetchExams();
  }, []);

  useEffect(() => {
    if (!selectedExamId) return;
    let cancelled = false;
    setExamMeta(null);
    setSheet([]);
    const fetchMarks = async () => {
      try {
        setLoadingSheet(true);
        const res = await getExamMarksSheet(selectedExamId);
        if (cancelled) return;
        setExamMeta(res.exam || null);
        setSheet(res.data || []);
      } catch (err) {
        if (!cancelled) toast.error(err.message || "Failed to load marks sheet");
      } finally {
        if (!cancelled) setLoadingSheet(false);
      }
    };
    fetchMarks();
    return () => { cancelled = true; };
  }, [selectedExamId]);

  const calculateGradeAndStatus = (obtained, total, passing) => {
    if (obtained === "" || obtained === null || isNaN(obtained)) {
      return { grade: "-", status: "-" };
    }
    const val = Number(obtained);
    const percentage = total > 0 ? (val / total) * 100 : 0;
    let grade = "F";
    if (percentage >= 90) grade = "A+";
    else if (percentage >= 80) grade = "A";
    else if (percentage >= 70) grade = "B";
    else if (percentage >= 60) grade = "C";
    else if (percentage >= 50) grade = "D";

    const status = val >= passing ? "pass" : "fail";
    return { grade, status };
  };

  const handleMarksChange = (studentId, val) => {
    const maxVal = examMeta?.totalMarks || 100;
    const numVal = val === "" ? "" : Math.min(Number(val), maxVal);
    setSheet((prev) =>
      prev.map((item) => {
        if (item.studentId === studentId) {
          const { grade, status } = calculateGradeAndStatus(
            numVal,
            examMeta?.totalMarks || 100,
            examMeta?.passingMarks || 40
          );
          return {
            ...item,
            obtainedMarks: numVal,
            grade,
            status,
          };
        }
        return item;
      })
    );
  };

  const handleRemarksChange = (studentId, remarks) => {
    setSheet((prev) =>
      prev.map((item) => (item.studentId === studentId ? { ...item, remarks } : item))
    );
  };

  const handleSaveMarks = async () => {
    if (!selectedExamId || sheet.length === 0) return;
    try {
      setSaving(true);
      const payload = {
        examId: selectedExamId,
        results: sheet.map((s) => ({
          studentId: s.studentId,
          obtainedMarks: s.obtainedMarks,
          remarks: s.remarks || "",
        })),
      };
      await submitExamMarksSheet(payload);
      toast.success("Exam marks and Punjab Board grades updated successfully!");
    } catch (err) {
      toast.error(err.message || "Failed to save marks");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold shadow-xs">
            <FileSpreadsheet size={19} />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              Assessment Marks Entry & Grading
            </h1>
            <p className="text-xs text-slate-500">
              Input test scores with real-time Punjab Board grading (A+, A, B, C, D, F)
            </p>
          </div>
        </div>

        <button
          onClick={handleSaveMarks}
          disabled={saving || loadingSheet || sheet.length === 0}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition"
        >
          <Save size={14} /> {saving ? "Saving..." : "Save Marks & Calculate"}
        </button>
      </div>

      {/* ── Assessment Selector & Meta Chips ── */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3.5">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Select Examination / Test
          </label>
          <select
            value={selectedExamId}
            onChange={(e) => setSelectedExamId(e.target.value)}
            className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 transition"
          >
            {exams.map((ex) => (
              <option key={ex._id} value={ex._id}>
                {ex.name} — {ex.subject} (Class {ex.class?.name || "Assigned"})
              </option>
            ))}
          </select>
        </div>

        {examMeta && (
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 text-xs">
            <span className="bg-slate-100 px-3 py-1 rounded-lg border border-slate-200 font-semibold text-slate-800">
              Class: {examMeta.className} ({examMeta.section})
            </span>
            <span className="bg-slate-100 px-3 py-1 rounded-lg border border-slate-200 font-semibold text-slate-800">
              Subject: {examMeta.subject}
            </span>
            <span className="bg-slate-100 px-3 py-1 rounded-lg border border-slate-200 font-semibold text-slate-800">
              Total: {examMeta.totalMarks} Marks
            </span>
            <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-lg font-bold">
              Passing: {examMeta.passingMarks} Marks
            </span>
          </div>
        )}
      </div>

      {/* ── MOBILE STUDENT CARDS VIEW (< 768px) ── */}
      <div className="md:hidden space-y-3">
        {loadingSheet ? (
          <div className="space-y-2.5 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 bg-slate-200 rounded-2xl" />
            ))}
          </div>
        ) : sheet.length > 0 ? (
          sheet.map((st) => (
            <div
              key={st.studentId}
              className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs space-y-3"
            >
              {/* Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {st.rollNumber}
                  </span>
                  <h4 className="text-xs font-bold text-slate-900">{st.name}</h4>
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-black ${
                      st.grade === "A+" || st.grade === "A"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : st.grade === "B" || st.grade === "C"
                        ? "bg-blue-50 text-blue-700 border border-blue-200"
                        : st.grade === "D"
                        ? "bg-amber-50 text-amber-700 border border-amber-200"
                        : st.grade === "F"
                        ? "bg-rose-50 text-rose-700 border border-rose-200"
                        : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    {st.grade || "-"}
                  </span>

                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      st.status === "pass"
                        ? "bg-emerald-100 text-emerald-800"
                        : st.status === "fail"
                        ? "bg-rose-100 text-rose-800"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {st.status || "-"}
                  </span>
                </div>
              </div>

              {/* Marks Input Bar */}
              <div className="flex items-center gap-2">
                <label className="text-[11px] font-bold text-slate-600 shrink-0">
                  Obtained:
                </label>
                <div className="flex-1 flex items-center gap-1.5">
                  <input
                    type="number"
                    min="0"
                    max={examMeta?.totalMarks || 100}
                    placeholder="Marks"
                    value={st.obtainedMarks}
                    onChange={(e) => handleMarksChange(st.studentId, e.target.value)}
                    className="w-24 px-3 py-1.5 text-xs font-black bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 text-center"
                  />
                  <span className="text-xs font-semibold text-slate-400">
                    / {examMeta?.totalMarks}
                  </span>
                </div>
              </div>

              {/* Remarks */}
              <input
                type="text"
                placeholder="Optional teacher feedback..."
                value={st.remarks || ""}
                onChange={(e) => handleRemarksChange(st.studentId, e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
          ))
        ) : (
          <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-400 text-xs">
            {exams.length === 0 ? "No assessments found" : "No students in this class"}
          </div>
        )}

        {/* Mobile In-Flow Save Action Button */}
        <div className="pt-3 pb-6">
          <button
            onClick={handleSaveMarks}
            disabled={saving || loadingSheet || sheet.length === 0}
            className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg flex items-center justify-center gap-2 border border-slate-800 active:scale-98 transition"
          >
            <Save size={15} />
            <span>{saving ? "Saving Scores..." : "Save Assessment Marks"}</span>
          </button>
        </div>
      </div>

      {/* ── DESKTOP DATA TABLE VIEW (>= 768px) ── */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {loadingSheet ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading student sheet...</div>
        ) : sheet.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-bold">
                  <th className="py-3 px-4 w-20">Roll #</th>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4 w-36">Obtained Marks</th>
                  <th className="py-3 px-4 w-24">Grade</th>
                  <th className="py-3 px-4 w-24">Status</th>
                  <th className="py-3 px-4">Teacher Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sheet.map((st) => (
                  <tr key={st.studentId} className="hover:bg-slate-50/50 transition">
                    <td className="py-3 px-4 font-bold text-slate-900 font-mono">
                      {st.rollNumber}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{st.name}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min="0"
                          max={examMeta?.totalMarks || 100}
                          placeholder="0"
                          value={st.obtainedMarks}
                          onChange={(e) => handleMarksChange(st.studentId, e.target.value)}
                          className="w-20 px-2.5 py-1 text-xs font-bold bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 text-center"
                        />
                        <span className="text-slate-400 font-medium text-[11px]">
                          / {examMeta?.totalMarks}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded text-[11px] font-black ${
                          st.grade === "A+" || st.grade === "A"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : st.grade === "B" || st.grade === "C"
                            ? "bg-blue-50 text-blue-700 border border-blue-200"
                            : st.grade === "D"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : st.grade === "F"
                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                            : "text-slate-400"
                        }`}
                      >
                        {st.grade || "-"}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                          st.status === "pass"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : st.status === "fail"
                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                            : "text-slate-400"
                        }`}
                      >
                        {st.status || "-"}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="text"
                        placeholder="Remarks..."
                        value={st.remarks || ""}
                        onChange={(e) => handleRemarksChange(st.studentId, e.target.value)}
                        className="w-full max-w-xs px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </div>
  );
}
