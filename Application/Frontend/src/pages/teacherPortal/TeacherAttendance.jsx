import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  getTeacherClasses,
  getAttendanceSheet,
  submitAttendanceSheet,
  getTeacherAttendanceHistory,
} from "../../Api/Teacher_Portal_Api.js";
import toast from "react-hot-toast";
import {
  CalendarCheck,
  Check,
  X,
  Clock,
  Calendar,
  Save,
  CheckCheck,
  UserCheck,
  History,
  AlertCircle,
  MessageSquare,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { sendAbsentAlertWhatsApp } from "../../utils/whatsappHelper.js";

export default function TeacherAttendance() {
  const [searchParams] = useSearchParams();
  const initialClassId = searchParams.get("classId") || "";

  const [activeTab, setActiveTab] = useState("class"); // "class" | "my-history"
  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState(initialClassId);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [sheet, setSheet] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // My Attendance State
  const [myHistory, setMyHistory] = useState([]);
  const [mySummary, setMySummary] = useState(null);
  const [myLoading, setMyLoading] = useState(false);

  // Load teacher classes
  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const res = await getTeacherClasses();
        setClasses(res || []);
        if (!selectedClassId && res && res.length > 0) {
          setSelectedClassId(res[0]._id);
        }
      } catch (err) {
        console.error("Classes load error:", err);
      }
    };
    fetchClasses();
  }, []);

  // Load Attendance Sheet whenever selectedClassId or date changes
  useEffect(() => {
    if (!selectedClassId) return;
    const fetchSheet = async () => {
      try {
        setLoading(true);
        const res = await getAttendanceSheet(selectedClassId, date);
        setSheet(res.data || []);
      } catch (err) {
        toast.error(err.message || "Failed to load attendance sheet");
      } finally {
        setLoading(false);
      }
    };
    fetchSheet();
  }, [selectedClassId, date]);

  // Load My Attendance History
  const loadMyHistory = async () => {
    try {
      setMyLoading(true);
      const res = await getTeacherAttendanceHistory();
      setMyHistory(res.data || []);
      setMySummary(res.summary || null);
    } catch (err) {
      toast.error(err.message || "Failed to load staff attendance");
    } finally {
      setMyLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "my-history") {
      loadMyHistory();
    }
  }, [activeTab]);

  const setStatusForStudent = (studentId, status) => {
    setSheet((prev) =>
      prev.map((item) => (item.studentId === studentId ? { ...item, status } : item))
    );
  };

  const setRemarksForStudent = (studentId, remarks) => {
    setSheet((prev) =>
      prev.map((item) => (item.studentId === studentId ? { ...item, remarks } : item))
    );
  };

  const markAllPresent = () => {
    setSheet((prev) => prev.map((item) => ({ ...item, status: "present" })));
    toast.success("All students marked Present");
  };

  const handleSaveAttendance = async () => {
    if (!selectedClassId || sheet.length === 0) return;
    try {
      setSaving(true);
      const payload = {
        classId: selectedClassId,
        date,
        records: sheet.map((item) => ({
          studentId: item.studentId,
          status: item.status,
          lateMinutes: item.lateMinutes || 0,
          remarks: item.remarks || "",
        })),
      };
      await submitAttendanceSheet(payload);
      toast.success("Attendance saved successfully!");
    } catch (err) {
      toast.error(err.message || "Failed to save attendance");
    } finally {
      setSaving(false);
    }
  };

  // Stats calculation
  const total = sheet.length;
  const presentCount = sheet.filter((s) => s.status === "present").length;
  const absentCount = sheet.filter((s) => s.status === "absent").length;
  const lateCount = sheet.filter((s) => s.status === "late").length;
  const leaveCount = sheet.filter((s) => s.status === "leave").length;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* ── Top Header & Tab Controls ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-xs">
            <CalendarCheck size={19} />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              Class Attendance Register
            </h1>
            <p className="text-xs text-slate-500">
              Mark student daily attendance and track personal punch logs
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start sm:self-auto border border-slate-200/60">
          <button
            onClick={() => setActiveTab("class")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              activeTab === "class"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Mark Students
          </button>
          <button
            onClick={() => setActiveTab("my-history")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              activeTab === "my-history"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            My Punch-In Log
          </button>
        </div>
      </div>

      {activeTab === "class" ? (
        /* ── Tab 1: Student Attendance ── */
        <div className="space-y-4">
          {/* Class & Date Selector Card */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {/* Class Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Select Teaching Class
                </label>
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 transition"
                >
                  {classes.map((cls) => (
                    <option key={cls._id} value={cls._id}>
                      Class {cls.name} ({cls.section}) — Room {cls.room || "101"}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date Picker */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Attendance Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 transition"
                />
              </div>

              {/* Action Buttons (Desktop layout) */}
              <div className="sm:col-span-2 lg:col-span-1 flex items-end gap-2">
                <button
                  type="button"
                  onClick={markAllPresent}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl border border-slate-200 transition"
                >
                  <CheckCheck size={15} className="text-emerald-600" /> Mark All Present
                </button>
                <button
                  type="button"
                  onClick={handleSaveAttendance}
                  disabled={saving || loading || sheet.length === 0}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition"
                >
                  <Save size={14} /> {saving ? "Saving..." : "Save Register"}
                </button>
              </div>
            </div>

            {/* Attendance Counter Strips */}
            <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100">
              <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl p-2 text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Present</div>
                <div className="text-base sm:text-lg font-bold">{presentCount}</div>
              </div>
              <div className="bg-rose-50 text-rose-800 border border-rose-200 rounded-xl p-2 text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-rose-600">Absent</div>
                <div className="text-base sm:text-lg font-bold">{absentCount}</div>
              </div>
              <div className="bg-amber-50 text-amber-800 border border-amber-200 rounded-xl p-2 text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600">Late</div>
                <div className="text-base sm:text-lg font-bold">{lateCount}</div>
              </div>
              <div className="bg-blue-50 text-blue-800 border border-blue-200 rounded-xl p-2 text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Leave</div>
                <div className="text-base sm:text-lg font-bold">{leaveCount}</div>
              </div>
            </div>
          </div>

          {/* ── MOBILE CARD VIEW (Default on phones < 768px) ── */}
          <div className="md:hidden space-y-3">
            {loading ? (
              <div className="space-y-2.5 animate-pulse">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-28 bg-slate-200 rounded-2xl" />
                ))}
              </div>
            ) : sheet.length > 0 ? (
              sheet.map((st) => (
                <div
                  key={st.studentId}
                  className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs space-y-2.5"
                >
                  {/* Student Header */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {st.rollNumber}
                      </span>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 leading-tight">
                          {st.name}
                        </h4>
                        <span className="text-[10px] text-slate-400 capitalize">
                          Gender: {st.gender || "—"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          st.status === "present"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : st.status === "absent"
                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                            : st.status === "late"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-blue-50 text-blue-700 border border-blue-200"
                        }`}
                      >
                        {st.status}
                      </span>
                      {st.status === "absent" && (
                        <button
                          type="button"
                          onClick={() =>
                            sendAbsentAlertWhatsApp({
                              student: {
                                name: st.name,
                                rollNumber: st.rollNumber,
                                phone: st.phone || st.guardianPhone,
                              },
                              date,
                              className: classes.find((c) => c._id === selectedClassId)?.name || "Class",
                            })
                          }
                          className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 flex items-center gap-1 transition cursor-pointer"
                          title="WhatsApp Absent Notice to Parent"
                        >
                          <FaWhatsapp size={11} /> Alert
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 4 Touch Status Buttons */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {/* Present */}
                    <button
                      type="button"
                      onClick={() => setStatusForStudent(st.studentId, "present")}
                      className={`py-2 text-xs font-bold rounded-xl border transition-all flex items-center justify-center gap-1 ${
                        st.status === "present"
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-xs scale-102"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <Check size={13} /> Present
                    </button>

                    {/* Absent */}
                    <button
                      type="button"
                      onClick={() => setStatusForStudent(st.studentId, "absent")}
                      className={`py-2 text-xs font-bold rounded-xl border transition-all flex items-center justify-center gap-1 ${
                        st.status === "absent"
                          ? "bg-rose-600 text-white border-rose-600 shadow-xs scale-102"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <X size={13} /> Absent
                    </button>

                    {/* Late */}
                    <button
                      type="button"
                      onClick={() => setStatusForStudent(st.studentId, "late")}
                      className={`py-2 text-xs font-bold rounded-xl border transition-all flex items-center justify-center gap-1 ${
                        st.status === "late"
                          ? "bg-amber-600 text-white border-amber-600 shadow-xs scale-102"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <Clock size={13} /> Late
                    </button>

                    {/* Leave */}
                    <button
                      type="button"
                      onClick={() => setStatusForStudent(st.studentId, "leave")}
                      className={`py-2 text-xs font-bold rounded-xl border transition-all flex items-center justify-center gap-1 ${
                        st.status === "leave"
                          ? "bg-blue-600 text-white border-blue-600 shadow-xs scale-102"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      Leave
                    </button>
                  </div>

                  {/* Remarks Input */}
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Add note or reason..."
                      value={st.remarks || ""}
                      onChange={(e) => setRemarksForStudent(st.studentId, e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                    />
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-400 text-xs">
                No students enrolled in this class.
              </div>
            )}
          </div>

          {/* ── DESKTOP TABLE VIEW (>= 768px) ── */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            {loading ? (
              <div className="py-12 text-center text-xs text-slate-400">Loading student sheet...</div>
            ) : sheet.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-bold">
                      <th className="py-3 px-4 w-20">Roll #</th>
                      <th className="py-3 px-4">Student Name</th>
                      <th className="py-3 px-4">Attendance Status</th>
                      <th className="py-3 px-4">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sheet.map((st) => (
                      <tr key={st.studentId} className="hover:bg-slate-50/50 transition">
                        <td className="py-3 px-4 font-bold text-slate-900 font-mono">
                          {st.rollNumber}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-800">
                          {st.name}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setStatusForStudent(st.studentId, "present")}
                              className={`px-3 py-1 text-xs font-bold rounded-lg border transition ${
                                st.status === "present"
                                  ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                                  : "bg-white text-slate-600 border-slate-200 hover:bg-emerald-50"
                              }`}
                            >
                              Present
                            </button>
                            <button
                              type="button"
                              onClick={() => setStatusForStudent(st.studentId, "absent")}
                              className={`px-3 py-1 text-xs font-bold rounded-lg border transition ${
                                st.status === "absent"
                                  ? "bg-rose-600 text-white border-rose-600 shadow-2xs"
                                  : "bg-white text-slate-600 border-slate-200 hover:bg-rose-50"
                              }`}
                            >
                              Absent
                            </button>
                            <button
                              type="button"
                              onClick={() => setStatusForStudent(st.studentId, "late")}
                              className={`px-3 py-1 text-xs font-bold rounded-lg border transition ${
                                st.status === "late"
                                  ? "bg-amber-600 text-white border-amber-600 shadow-2xs"
                                  : "bg-white text-slate-600 border-slate-200 hover:bg-amber-50"
                              }`}
                            >
                              Late
                            </button>
                            <button
                              type="button"
                              onClick={() => setStatusForStudent(st.studentId, "leave")}
                              className={`px-3 py-1 text-xs font-bold rounded-lg border transition ${
                                st.status === "leave"
                                  ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                                  : "bg-white text-slate-600 border-slate-200 hover:bg-blue-50"
                              }`}
                            >
                              Leave
                            </button>
                            {st.status === "absent" && (
                              <button
                                type="button"
                                onClick={() =>
                                  sendAbsentAlertWhatsApp({
                                    student: {
                                      name: st.name,
                                      rollNumber: st.rollNumber,
                                      phone: st.phone || st.guardianPhone,
                                    },
                                    date,
                                    className: classes.find((c) => c._id === selectedClassId)?.name || "Class",
                                  })
                                }
                                className="px-2.5 py-1 text-xs font-bold rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 flex items-center gap-1 transition cursor-pointer"
                                title="Send WhatsApp Absent Notice to Parent"
                              >
                                <FaWhatsapp size={13} /> Notice
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="text"
                            placeholder="Optional remark..."
                            value={st.remarks || ""}
                            onChange={(e) => setRemarksForStudent(st.studentId, e.target.value)}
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

          {/* ── MOBILE IN-FLOW SAVE ACTION ── */}
          <div className="md:hidden pt-3 pb-6">
            <button
              onClick={handleSaveAttendance}
              disabled={saving || loading || sheet.length === 0}
              className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg flex items-center justify-center gap-2 border border-slate-800 active:scale-98 transition"
            >
              <Save size={15} />
              <span>{saving ? "Saving Changes..." : `Save Attendance (${presentCount} Present)`}</span>
            </button>
          </div>
        </div>
      ) : (
        /* ── Tab 2: My Personal Punch-In History ── */
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-[11px] font-semibold text-slate-500">Working Days</span>
              <div className="text-xl font-bold text-slate-900 mt-1">{mySummary?.total || 0}</div>
            </div>
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-[11px] font-semibold text-emerald-600">Present Days</span>
              <div className="text-xl font-bold text-emerald-700 mt-1">{mySummary?.present || 0}</div>
            </div>
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-[11px] font-semibold text-amber-600">Late Arrivals</span>
              <div className="text-xl font-bold text-amber-700 mt-1">{mySummary?.late || 0}</div>
            </div>
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-[11px] font-semibold text-blue-600">Approved Leaves</span>
              <div className="text-xl font-bold text-blue-700 mt-1">{mySummary?.leave || 0}</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <History size={14} className="text-slate-400" /> My Attendance Log History
              </h3>
            </div>

            {myLoading ? (
              <div className="py-12 text-center text-xs text-slate-400">Loading history...</div>
            ) : myHistory.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {myHistory.map((rec) => {
                  const d = new Date(rec.date);
                  return (
                    <div
                      key={rec._id}
                      className="p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-slate-50/60 transition"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 flex flex-col items-center justify-center font-bold text-slate-800 shrink-0">
                          <span className="text-xs leading-none">{d.getDate()}</span>
                          <span className="text-[9px] uppercase text-slate-400 font-medium">
                            {d.toLocaleDateString("en-US", { month: "short" })}
                          </span>
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900">
                            {d.toLocaleDateString("en-US", { weekday: "long" })}
                          </div>
                          <div className="text-[11px] text-slate-500">{rec.remarks || "Regular session"}</div>
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold uppercase ${
                          rec.status === "present"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : rec.status === "late"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : rec.status === "leave"
                            ? "bg-blue-50 text-blue-700 border border-blue-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {rec.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-12 text-center text-slate-400 text-xs">No punch records logged</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
