import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { getParentAttendance } from "../../Api/Parent_Portal_Api.js";
import ChildSelectorBar, { getInitialChildId } from "./ChildSelectorBar.jsx";
import {
  CalendarCheck,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  CalendarOff,
  AlertCircle,
} from "lucide-react";

const MONTHS = [
  { value: "all", label: "All Months" },
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

export default function ParentAttendance() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedChildId, setSelectedChildId] = useState(() =>
    getInitialChildId(searchParams, false),
  );
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [monthFilter, setMonthFilter] = useState("all");

  useEffect(() => {
    loadAttendance(selectedChildId);
  }, [selectedChildId]);

  const loadAttendance = async (cid) => {
    try {
      setLoading(true);
      setError(null);
      const res = await getParentAttendance(cid);
      setData(res);
      if (!cid && res?.child?.id) {
        setSelectedChildId(res.child.id);
      }
    } catch (err) {
      setError(err.message || "Failed to load attendance records");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectChild = (cid) => {
    setSelectedChildId(cid);
    setSearchParams({ child: cid });
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 bg-slate-200 rounded-xl w-full" />
        <div className="h-64 bg-slate-200 rounded-2xl w-full" />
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
          onClick={() => loadAttendance(selectedChildId)}
          className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const { child, children, summary, records } = data;
  const filteredRecords = records.filter((r) => {
    if (monthFilter === "all") return true;
    return String(new Date(r.date).getMonth() + 1) === monthFilter;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
            Attendance Tracking
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Daily attendance, late arrivals, and approved leave records for{" "}
            <strong className="text-slate-700">{child.name}</strong> (
            {child.className}
            {child.section ? `-${child.section}` : ""})
          </p>
        </div>
      </div>

      <ChildSelectorBar
        childrenList={children}
        selectedChildId={child.id}
        onSelectChild={handleSelectChild}
      />

      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <Calendar size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Total Days</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {summary.totalDays}
            </div>
            <div className="text-xs text-slate-500">
              Rate: {summary.percentage}%
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <CheckCircle2
                size={15}
                className="text-slate-500 stroke-[1.75]"
              />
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
              <XCircle size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Absent</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {summary.absentDays}
            </div>
            <div className="text-xs font-semibold text-rose-600">
              Unexcused / absent
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <Clock size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Late</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {summary.lateDays}
            </div>
            <div className="text-xs font-semibold text-amber-600">
              Late check-ins
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors col-span-2 sm:col-span-1">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <CalendarOff size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Leaves</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {summary.leaveDays}
            </div>
            <div className="text-xs font-semibold text-sky-600">
              Approved leaves
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarCheck size={17} className="text-slate-600" />
            <h3 className="font-bold text-slate-800 text-sm">
              Daily Attendance Log ({filteredRecords.length})
            </h3>
          </div>
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-slate-50 outline-none focus:border-slate-900 cursor-pointer"
          >
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="text-center py-12 text-xs text-slate-400">
            No attendance entries found for the selected filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredRecords.map((rec, i) => (
              <div
                key={rec._id || i}
                className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Calendar size={15} className="text-slate-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-slate-800">
                      {new Date(rec.date).toLocaleDateString("en-US", {
                        weekday: "short",
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </div>
                    {rec.remarks && (
                      <div className="text-[11px] text-slate-500 truncate">
                        {rec.remarks}
                      </div>
                    )}
                  </div>
                </div>

                <div className="shrink-0">
                  {rec.status === "present" && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 size={11} /> Present
                    </span>
                  )}
                  {rec.status === "absent" && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                      <XCircle size={11} /> Absent
                    </span>
                  )}
                  {rec.status === "late" && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                      <Clock size={11} /> Late
                      {rec.lateMinutes ? ` (${rec.lateMinutes}m)` : ""}
                    </span>
                  )}
                  {rec.status === "leave" && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                      <CalendarOff size={11} /> Leave
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
