import { useState, useEffect } from "react";
import { getPortalAttendance } from "../../Api/Student_Portal_Api.js";
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  AlertCircle,
  FileText,
} from "lucide-react";

export default function StudentAttendance() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [monthFilter, setMonthFilter] = useState("all");

  useEffect(() => {
    loadAttendance();
  }, []);

  const loadAttendance = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getPortalAttendance();
      setData(res);
    } catch (err) {
      setError(err.message || "Failed to load attendance records");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-28 bg-slate-200 rounded-2xl w-full"></div>
        <div className="h-64 bg-slate-200 rounded-2xl w-full"></div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-2xl text-center my-6">
        <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-2" />
        <h3 className="font-bold text-base mb-1">Attendance Error</h3>
        <p className="text-xs text-red-600 mb-4">{error}</p>
        <button
          onClick={loadAttendance}
          className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const { summary, records } = data;

  const filteredRecords = records.filter((r) => {
    if (monthFilter === "all") return true;
    const m = new Date(r.date).getMonth() + 1;
    return String(m) === monthFilter;
  });

  return (
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
          My Attendance Records
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Monitor your daily attendance, late entries, and leaves
        </p>
      </div>

      {/* ── Summary Counters Strip ── */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <svg
                className="w-4 h-4 text-slate-500 stroke-[1.75]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <span>Total Sessions</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {summary.totalDays}
            </div>
            <div className="text-xs font-normal text-slate-500">
              Recorded school days
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <svg
                className="w-4 h-4 text-slate-500 stroke-[1.75]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span>Present</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {summary.presentDays}
            </div>
            <div className="text-xs font-semibold text-emerald-600">
              Days attended
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <svg
                className="w-4 h-4 text-slate-500 stroke-[1.75]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span>Late Entries</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {summary.lateDays}
            </div>
            <div className="text-xs font-semibold text-amber-600">
              Delayed arrivals
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <svg
                className="w-4 h-4 text-slate-500 stroke-[1.75]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span>Absent</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {summary.absentDays}
            </div>
            <div
              className={`text-xs font-semibold ${summary.absentDays > 0 ? "text-rose-600" : "text-emerald-600"}`}
            >
              {summary.absentDays > 0 ? "Missed sessions" : "Zero absences"}
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <svg
                className="w-4 h-4 text-slate-500 stroke-[1.75]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
              <span>Attendance Rate</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {summary.percentage}%
            </div>
            <div
              className={`text-xs font-semibold ${Number(summary.percentage) >= 75 ? "text-emerald-600" : "text-amber-600"}`}
            >
              {Number(summary.percentage) >= 75
                ? "Good standing"
                : "Needs improvement"}
            </div>
          </div>
        </div>
      </div>

      {/* ── Records Table & Mobile Cards ── */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-slate-700" />
            <h3 className="font-semibold text-slate-900 text-sm">
              Attendance History
            </h3>
            <span className="text-xs text-slate-400">
              ({filteredRecords.length})
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <label className="text-xs text-slate-500 font-medium shrink-0">
              Filter Month:
            </label>
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-slate-900 w-full sm:w-auto"
            >
              <option value="all">All Months</option>
              <option value="1">January</option>
              <option value="2">February</option>
              <option value="3">March</option>
              <option value="4">April</option>
              <option value="5">May</option>
              <option value="6">June</option>
              <option value="7">July</option>
              <option value="8">August</option>
              <option value="9">September</option>
              <option value="10">October</option>
              <option value="11">November</option>
              <option value="12">December</option>
            </select>
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            No attendance entries found for the selected period.
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">#</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Day</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredRecords.map((r, index) => {
                    const d = new Date(r.date);
                    return (
                      <tr
                        key={index}
                        className="hover:bg-slate-50/60 transition"
                      >
                        <td className="py-3 px-4 text-slate-400">
                          {index + 1}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {d.toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </td>
                        <td className="py-3 px-4 text-slate-500">
                          {d.toLocaleDateString("en-US", { weekday: "long" })}
                        </td>
                        <td className="py-3 px-4">
                          {r.status === "present" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 size={11} /> Present
                            </span>
                          )}
                          {r.status === "absent" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                              <XCircle size={11} /> Absent
                            </span>
                          )}
                          {r.status === "late" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                              <Clock size={11} /> Late ({r.lateMinutes || 0}m)
                            </span>
                          )}
                          {r.status === "leave" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                              Leave
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-400 text-[11px]">
                          {r.remarks || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Feed View */}
            <div className="block sm:hidden divide-y divide-slate-100">
              {filteredRecords.map((r, index) => {
                const d = new Date(r.date);
                return (
                  <div
                    key={index}
                    className="p-3.5 space-y-2 hover:bg-slate-50/50 transition"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-400 w-5">
                          #{index + 1}
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            {d.toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {d.toLocaleDateString("en-US", { weekday: "long" })}
                          </p>
                        </div>
                      </div>

                      <div>
                        {r.status === "present" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 size={11} /> Present
                          </span>
                        )}
                        {r.status === "absent" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            <XCircle size={11} /> Absent
                          </span>
                        )}
                        {r.status === "late" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock size={11} /> Late ({r.lateMinutes || 0}m)
                          </span>
                        )}
                        {r.status === "leave" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                            Leave
                          </span>
                        )}
                      </div>
                    </div>

                    {r.remarks && (
                      <p className="text-[11px] text-slate-500 bg-slate-50 px-2.5 py-1 rounded border border-slate-100">
                        {r.remarks}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
