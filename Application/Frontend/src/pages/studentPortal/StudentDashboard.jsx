import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getPortalDashboard } from "../../Api/Student_Portal_Api.js";
import {
  CalendarCheck,
  Clock,
  FileSpreadsheet,
  DollarSign,
  Megaphone,
  User,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Calendar,
  Award,
  ClipboardCheck,
} from "lucide-react";

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getPortalDashboard();
      setData(res);
    } catch (err) {
      setError(err.message || "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-40 bg-slate-200 rounded-2xl w-full"></div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="h-28 bg-slate-200 rounded-xl"></div>
          <div className="h-28 bg-slate-200 rounded-xl"></div>
          <div className="h-28 bg-slate-200 rounded-xl"></div>
          <div className="h-28 bg-slate-200 rounded-xl"></div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-2xl text-center my-6">
        <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-2" />
        <h3 className="font-bold text-base mb-1">Could Not Load Dashboard</h3>
        <p className="text-xs text-red-600 mb-4">{error}</p>
        <button
          onClick={loadDashboard}
          className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 transition"
        >
          Try Again
        </button>
      </div>
    );
  }

  const { student, stats, todaySchedule, recentAttendance, notices } = data;

  const photoUrl = student.profileImage
    ? student.profileImage.startsWith("http")
      ? student.profileImage
      : `${API_BASE}${student.profileImage}`
    : null;

  return (
    <div className="space-y-6">
      {/* ── Student Profile Form Pending Notice ── */}
      {!student.isProfileCompleted && (
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-amber-200 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
              <ClipboardCheck size={17} />
            </div>
            <div>
              <div className="font-extrabold text-sm text-slate-900">
                Action Required: Complete Your Student Profile Form
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Your student profile details are incomplete. Please fill out the form to register your official information in school records.
              </p>
            </div>
          </div>
          <Link
            to="/student-portal/biodata"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-xs transition shrink-0 whitespace-nowrap cursor-pointer"
          >
            Complete Profile <ArrowRight size={13} />
          </Link>
        </div>
      )}

      {/* ── Student Identity Card Banner ── */}
      <div className="bg-white rounded-2xl text-slate-900 p-5 sm:p-7 shadow-2xs border border-slate-200/90">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 text-center sm:text-left">
          {/* Student Photo - Strictly Circular */}
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-slate-50 border-2 border-slate-200 overflow-hidden shadow-xs shrink-0 flex items-center justify-center">
            {photoUrl ? (
              <img src={photoUrl} alt={student.name} className="w-full h-full object-cover rounded-full" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-700 font-bold text-2xl rounded-full">
                {student.firstName?.charAt(0)}
              </div>
            )}
          </div>

          {/* Student Details */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                Roll No: #{student.rollNumber}
              </span>
              {student.isProfileCompleted ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 size={11} /> Profile Complete
                </span>
              ) : (
                <Link
                  to="/student-portal/biodata"
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition"
                >
                  <AlertCircle size={11} /> Profile Pending
                </Link>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 truncate">
              {student.name}
            </h2>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-4 text-xs text-slate-500 mt-1.5 font-medium">
              <span>Class: <strong className="text-slate-800">{student.className} - {student.section}</strong></span>
              <span>•</span>
              <span>Adm No: <strong className="text-slate-800">{student.admissionNumber}</strong></span>
              <span>•</span>
              <span>Guardian: <strong className="text-slate-800">{student.guardianName}</strong></span>
            </div>
          </div>

          {/* Quick Profile Link */}
          <div className="shrink-0 pt-1">
            <Link
              to="/student-portal/profile"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition shadow-xs"
            >
              <User size={13} /> View Profile
            </Link>
          </div>
        </div>
      </div>

      {/* ── Key Performance Cards (Unified Stats Bar) ── */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          {/* Attendance Rate */}
          <Link
            to="/student-portal/attendance"
            className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors block group"
          >
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <CalendarCheck size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Attendance</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {stats.attendance.percentage}%
            </div>
            <div className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
              <TrendingUp size={12} /> {stats.attendance.presentDays} of {stats.attendance.totalDays} days attended
            </div>
          </Link>

          {/* Exam Average */}
          <Link
            to="/student-portal/results"
            className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors block group"
          >
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <FileSpreadsheet size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Exams</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {stats.exams.averageScore > 0 ? stats.exams.averageScore + '%' : "—"}
            </div>
            <div className="text-xs font-semibold text-blue-600 flex items-center gap-1">
              <Award size={12} /> {stats.exams.passedExams} passed of {stats.exams.totalExams} exams
            </div>
          </Link>

          {/* Fee Status */}
          <Link
            to="/student-portal/fees"
            className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors block group"
          >
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <DollarSign size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Fee Status</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {stats.fees.pendingBalance === 0 ? "All Clear" : 'Rs. ' + stats.fees.pendingBalance}
            </div>
            <div className={'text-xs font-semibold ' + (stats.fees.pendingBalance === 0 ? "text-emerald-600" : "text-amber-600")}>
              {stats.fees.pendingBalance === 0 ? "No pending dues" : stats.fees.pendingCount + " unpaid invoice(s)"}
            </div>
          </Link>

          {/* Today Schedule */}
          <Link
            to="/student-portal/timetable"
            className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors block group"
          >
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <Clock size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Today's Schedule</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {todaySchedule.length} Period{todaySchedule.length !== 1 ? "s" : ""}
            </div>
            <div className="text-xs font-normal text-slate-500">
              {todaySchedule.length > 0 ? "Classes scheduled today" : "No classes scheduled"}
            </div>
          </Link>
        </div>
      </div>

      {/* ── Main Two Columns Section ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Today's Classes & Recent Attendance */}
        <div className="lg:col-span-2 space-y-6">
          {/* Today's Timetable Preview */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-sm">Today&apos;s Class Routine</h3>
              </div>
              <Link
                to="/student-portal/timetable"
                className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1"
              >
                Full Week <ArrowRight size={13} />
              </Link>
            </div>

            {todaySchedule.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                No classes scheduled for today. Enjoy your day!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {todaySchedule.map((period, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-slate-50 transition"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                        Period {period.periodNumber || idx + 1}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {period.startTime} - {period.endTime}
                      </span>
                    </div>
                    <div className="font-bold text-slate-800 text-sm">{period.subject}</div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1.5">
                      <span>Room: {period.room || "Classroom"}</span>
                      <span className="capitalize text-indigo-600 font-medium">{period.type}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Attendance Strip */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-sm">Recent Attendance Records</h3>
              </div>
              <Link
                to="/student-portal/attendance"
                className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1"
              >
                View History <ArrowRight size={13} />
              </Link>
            </div>

            {recentAttendance.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-xs">
                No recent attendance logs recorded yet.
              </div>
            ) : (
              <div className="space-y-2">
                {recentAttendance.map((rec, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <Calendar size={14} className="text-slate-400" />
                      <span className="font-medium text-slate-700">
                        {new Date(rec.date).toLocaleDateString("en-US", {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>

                    <div>
                      {rec.status === "present" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 size={11} /> Present
                        </span>
                      )}
                      {rec.status === "absent" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                          <XCircle size={11} /> Absent
                        </span>
                      )}
                      {rec.status === "late" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                          Late ({rec.lateMinutes || 0}m)
                        </span>
                      )}
                      {rec.status === "leave" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                          Leave
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (1 Col): Notices & Quick Actions */}
        <div className="space-y-6">
          {/* Quick Action Links */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
            <h3 className="font-bold text-slate-800 text-sm mb-3">Quick Navigation</h3>
            <div className="space-y-2">
              <Link
                to="/student-portal/biodata"
                className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition text-xs font-semibold text-slate-700"
              >
                <div className="flex items-center gap-2.5">
                  <ClipboardCheck size={16} className="text-indigo-600" />
                  <span>
                    {student.isProfileCompleted
                      ? "View / Print Bio-Data"
                      : "Fill Official Bio-Data"}
                  </span>
                </div>
                <ArrowRight size={14} className="text-slate-400" />
              </Link>

              <Link
                to="/student-portal/results"
                className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition text-xs font-semibold text-slate-700"
              >
                <div className="flex items-center gap-2.5">
                  <FileSpreadsheet size={16} className="text-indigo-600" />
                  <span>Download Report Card</span>
                </div>
                <ArrowRight size={14} className="text-slate-400" />
              </Link>

              <Link
                to="/student-portal/fees"
                className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition text-xs font-semibold text-slate-700"
              >
                <div className="flex items-center gap-2.5">
                  <DollarSign size={16} className="text-emerald-600" />
                  <span>Print Fee Challan</span>
                </div>
                <ArrowRight size={14} className="text-slate-400" />
              </Link>

              <Link
                to="/student-portal/timetable"
                className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition text-xs font-semibold text-slate-700"
              >
                <div className="flex items-center gap-2.5">
                  <Clock size={16} className="text-blue-600" />
                  <span>Print Class Timetable</span>
                </div>
                <ArrowRight size={14} className="text-slate-400" />
              </Link>
            </div>
          </div>

          {/* School Notices Feed */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-sm">School Notices</h3>
              </div>
              <Link
                to="/student-portal/notices"
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                All
              </Link>
            </div>

            {notices.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-xs">
                No active announcements right now.
              </div>
            ) : (
              <div className="space-y-3">
                {notices.map((n, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                          n.priority === "urgent"
                            ? "bg-red-100 text-red-700"
                            : n.priority === "important"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {n.priority}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(n.publishDate || n.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="font-bold text-slate-800 text-xs">{n.title}</div>
                    <p className="text-slate-600 text-[11px] line-clamp-2">{n.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
