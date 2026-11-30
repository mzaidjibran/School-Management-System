import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getTeacherDashboard } from "../../Api/Teacher_Portal_Api.js";
import {
  BookOpen,
  Users,
  CalendarCheck,
  Clock,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Megaphone,
  MapPin,
  ChevronRight,
  Radio,
  Receipt,
  Calendar,
} from "lucide-react";

export default function TeacherDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getTeacherDashboard();
      setData(res);
    } catch (err) {
      setError(err.message || "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-36 bg-slate-200 rounded-2xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-slate-200 rounded-2xl" />
          ))}
        </div>
        <div className="h-48 bg-slate-200 rounded-2xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-white rounded-2xl border border-rose-200 text-center max-w-lg mx-auto my-8 space-y-3">
        <AlertCircle size={40} className="text-rose-500 mx-auto" />
        <h3 className="text-sm font-bold text-slate-800">Unable to Load Portal Data</h3>
        <p className="text-xs text-slate-500">{error}</p>
        <button
          onClick={fetchDashboard}
          className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition"
        >
          Try Again
        </button>
      </div>
    );
  }

  const { teacher, stats, todayLectures = [], assignedClasses = [], recentNotices = [] } = data || {};

  // Find next or ongoing lecture for the hero card
  const nextLecture = todayLectures.length > 0 ? todayLectures[0] : null;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* ── Mobile-First Hero Greeting Card ── */}
      <div className="bg-white text-slate-900 rounded-2xl p-4 sm:p-6 shadow-2xs border border-slate-200/90">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded-full">
              Teacher Portal
            </span>
            <span className="text-[11px] text-slate-500 font-mono">
              {new Date().toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" })}
            </span>
          </div>

          <div>
            <h1 className="text-lg sm:text-2xl font-black tracking-tight leading-snug text-slate-900">
              Assalam-o-Alaikum, {teacher?.name || "Teacher"}!
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 line-clamp-1">
              {teacher?.qualification ? `${teacher.qualification} • ` : ""}
              {teacher?.subject || teacher?.specialization || "Teacher"}
              {teacher?.employeeId ? ` (ID: ${teacher.employeeId})` : ""}
            </p>
          </div>

          {/* Hero Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Link
              to="/teacher-portal/attendance"
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs transition"
            >
              <CalendarCheck size={14} /> Mark Attendance
            </Link>
            <Link
              to="/teacher-portal/timetable"
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl border border-slate-200 transition"
            >
              <Clock size={14} /> My Timetable
            </Link>
          </div>
        </div>
      </div>

      {/* ── 4 Primary Metric Stats Strip ── */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          {/* Classes */}
          <Link
            to="/teacher-portal/classes"
            className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors block group"
          >
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <BookOpen size={15} className="text-slate-500 stroke-[1.75]" />
              <span>My Classes</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {stats?.assignedClassesCount || 0}
            </div>
            <div className="text-xs font-normal text-slate-500">
              Assigned sections
            </div>
          </Link>

          {/* Total Students */}
          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <Users size={15} className="text-slate-500 stroke-[1.75]" />
              <span>My Students</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {stats?.totalStudentsCount || 0}
            </div>
            <div className="text-xs font-semibold text-emerald-600">
              Enrolled students
            </div>
          </div>

          {/* Today's Lectures */}
          <Link
            to="/teacher-portal/timetable"
            className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors block group"
          >
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <Clock size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Today's Lectures</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {stats?.todayLecturesCount || 0}
            </div>
            <div className="text-xs font-normal text-slate-500">
              Periods scheduled today
            </div>
          </Link>

          {/* Attendance Rate */}
          <Link
            to="/teacher-portal/attendance"
            className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors block group"
          >
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <CheckCircle2 size={15} className="text-slate-500 stroke-[1.75]" />
              <span>My Attendance</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {stats?.attendanceRate || 100}%
            </div>
            <div className="text-xs font-semibold text-emerald-600">
              {stats?.presentStaffDays || 0} Present / {stats?.totalStaffDays || 0} Days
            </div>
          </Link>
        </div>
      </div>

      {/* ── Today's Teaching Schedule Stream ── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold text-xs">
              <Clock size={14} />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-bold text-slate-900">
                Today's Class Schedule
              </h2>
              <p className="text-[10px] text-slate-400">
                {new Date().toLocaleDateString("en-US", { weekday: "long" })} timetable
              </p>
            </div>
          </div>

          <Link
            to="/teacher-portal/timetable"
            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-0.5"
          >
            All Days <ChevronRight size={14} />
          </Link>
        </div>

        {todayLectures.length > 0 ? (
          <div className="space-y-2.5">
            {todayLectures.map((lec, idx) => (
              <div
                key={idx}
                className="p-3 sm:p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                    P{lec.periodNumber}
                  </span>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">{lec.subject}</h4>
                    <div className="flex items-center gap-2 text-[11px] text-slate-600 mt-0.5">
                      <span className="font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-200">
                        Class {lec.className} {lec.section ? `(${lec.section})` : ""}
                      </span>
                      <span className="flex items-center gap-1 text-slate-500">
                        <MapPin size={11} className="text-slate-400" /> {lec.room || "Room 101"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/60">
                  <span className="text-xs font-mono font-bold text-slate-700 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                    {lec.startTime} – {lec.endTime}
                  </span>
                  <Link
                    to="/teacher-portal/attendance"
                    className="px-2.5 py-1 text-[11px] font-bold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition"
                  >
                    Attendance
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-slate-400 space-y-1">
            <Clock size={28} className="mx-auto mb-1.5 opacity-40" />
            <p className="text-xs font-bold text-slate-700">No Teaching Periods Today</p>
            <p className="text-[11px] text-slate-400">
              Check the full weekly schedule to view upcoming classes
            </p>
          </div>
        )}
      </div>

      {/* ── Quick Action App Launchpad ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <Link
          to="/teacher-portal/attendance"
          className="bg-white p-3.5 rounded-2xl border border-slate-200 hover:border-slate-300 shadow-2xs flex items-center gap-3 transition"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <CalendarCheck size={20} />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900">Mark Attendance</div>
            <div className="text-[10px] text-slate-400">Class registers</div>
          </div>
        </Link>

        <Link
          to="/teacher-portal/marks"
          className="bg-white p-3.5 rounded-2xl border border-slate-200 hover:border-slate-300 shadow-2xs flex items-center gap-3 transition"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
            <FileSpreadsheet size={20} />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900">Enter Marks</div>
            <div className="text-[10px] text-slate-400">Exams & Tests</div>
          </div>
        </Link>

        <Link
          to="/teacher-portal/timetable"
          className="bg-white p-3.5 rounded-2xl border border-slate-200 hover:border-slate-300 shadow-2xs flex items-center gap-3 transition"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Clock size={20} />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900">My Timetable</div>
            <div className="text-[10px] text-slate-400">Weekly plan</div>
          </div>
        </Link>

        <Link
          to="/teacher-portal/salary"
          className="bg-white p-3.5 rounded-2xl border border-slate-200 hover:border-slate-300 shadow-2xs flex items-center gap-3 transition"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <Receipt size={20} />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900">Salary Slips</div>
            <div className="text-[10px] text-slate-400">View vouchers</div>
          </div>
        </Link>
      </div>

      {/* ── Circulars & Announcements ── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
              <Megaphone size={14} />
            </div>
            <h2 className="text-xs sm:text-sm font-bold text-slate-900">
              Staff Circulars & Notices
            </h2>
          </div>
          <Link
            to="/teacher-portal/notices"
            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-0.5"
          >
            All Notices <ChevronRight size={14} />
          </Link>
        </div>

        {recentNotices.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {recentNotices.map((n) => (
              <div
                key={n._id}
                className="p-3 rounded-xl border border-slate-200/70 bg-slate-50/50 hover:bg-white transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-900 truncate">{n.title}</h4>
                  <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-200 text-slate-700 shrink-0">
                    {n.priority || "Normal"}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                  {n.content}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 py-3 text-center">No circulars posted</p>
        )}
      </div>
    </div>
  );
}
