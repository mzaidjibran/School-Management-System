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

  // Filter records by month if selected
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

      {/* ── Summary Counters ── */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3">
        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200/90 shadow-2xs">
          <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Total Sessions
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-800 mt-1">{summary.totalDays}</div>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200/90 shadow-2xs">
          <div className="text-[10px] sm:text-[11px] font-bold text-emerald-600 uppercase tracking-wider">
            Present
          </div>
          <div className="text-xl sm:text-2xl font-black text-emerald-700 mt-1">{summary.presentDays}</div>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200/90 shadow-2xs">
          <div className="text-[10px] sm:text-[11px] font-bold text-amber-600 uppercase tracking-wider">
            Late Entries
          </div>
          <div className="text-xl sm:text-2xl font-black text-amber-700 mt-1">{summary.lateDays}</div>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200/90 shadow-2xs">
          <div className="text-[10px] sm:text-[11px] font-bold text-rose-600 uppercase tracking-wider">
            Absent
          </div>
          <div className="text-xl sm:text-2xl font-black text-rose-700 mt-1">{summary.absentDays}</div>
        </div>

        <div className="col-span-2 sm:col-span-1 bg-slate-900 p-3.5 sm:p-4 rounded-xl text-white shadow-2xs">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-300">
            Attendance %
          </div>
          <div className="text-xl sm:text-2xl font-black mt-1 text-emerald-400">{summary.percentage}%</div>
        </div>
      </div>

      {/* ── Records Table & Mobile Cards ── */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-slate-700" />
            <h3 className="font-semibold text-slate-900 text-sm">Attendance History</h3>
            <span className="text-xs text-slate-400">({filteredRecords.length})</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <label className="text-xs text-slate-500 font-medium shrink-0">Filter Month:</label>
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
                      <tr key={index} className="hover:bg-slate-50/60 transition">
                        <td className="py-3 px-4 text-slate-400">{index + 1}</td>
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
                  <div key={index} className="p-3.5 space-y-2 hover:bg-slate-50/50 transition">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-400 w-5">#{index + 1}</span>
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
