import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getTeacherTimetable } from "../../Api/Teacher_Portal_Api.js";
import {
  Clock,
  Calendar,
  MapPin,
  BookOpen,
  CalendarCheck,
  Radio,
  Layers,
  ChevronRight,
  Sparkles,
} from "lucide-react";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Helper to determine if a period is currently live, upcoming, or completed
function getPeriodStatus(startTimeStr, endTimeStr, isToday) {
  if (!isToday) return null;
  try {
    const now = new Date();
    const currentMins = now.getHours() * 60 + now.getMinutes();

    const parseToMins = (tStr) => {
      if (!tStr) return 0;
      const clean = tStr.trim();
      const isPM = clean.toUpperCase().includes("PM");
      const isAM = clean.toUpperCase().includes("AM");
      const parts = clean.replace(/AM|PM/gi, "").trim().split(":");
      let h = parseInt(parts[0], 10) || 0;
      const m = parseInt(parts[1], 10) || 0;
      if (isPM && h < 12) h += 12;
      if (isAM && h === 12) h = 0;
      return h * 60 + m;
    };

    const startMins = parseToMins(startTimeStr);
    const endMins = parseToMins(endTimeStr);

    if (currentMins >= startMins && currentMins <= endMins) {
      return "live";
    } else if (currentMins < startMins) {
      return "upcoming";
    } else {
      return "completed";
    }
  } catch {
    return null;
  }
}

export default function TeacherTimetable() {
  const [schedule, setSchedule] = useState({});
  const [loading, setLoading] = useState(true);
  const todayName = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const [activeDay, setActiveDay] = useState(DAYS.includes(todayName) ? todayName : "Monday");
  const [viewMode, setViewMode] = useState("cards"); // "cards" | "matrix"

  useEffect(() => {
    const fetchTimetable = async () => {
      try {
        setLoading(true);
        const res = await getTeacherTimetable();
        setSchedule(res || {});
      } catch (err) {
        console.error("Failed to load timetable:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchTimetable();
  }, []);

  const currentDayPeriods = schedule[activeDay] || [];
  const isSelectedDayToday = activeDay === todayName;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* ── App Top Header & View Controls ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold shadow-xs">
              <Clock size={19} />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                My Class Schedules & Timetable
              </h1>
              <p className="text-xs text-slate-500">
                Official timetable created by School Administration
              </p>
            </div>
          </div>
        </div>

        {/* View Switcher Pill */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start sm:self-auto border border-slate-200/60">
          <button
            onClick={() => setViewMode("cards")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              viewMode === "cards"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Day Schedule
          </button>
          <button
            onClick={() => setViewMode("matrix")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              viewMode === "matrix"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Weekly Overview
          </button>
        </div>
      </div>

      {/* ── Horizontal Day Pill Carousel (Touch-friendly & Swipeable) ── */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-none snap-x">
        {DAYS.map((day) => {
          const isToday = day === todayName;
          const isSelected = day === activeDay;
          const count = (schedule[day] || []).length;

          return (
            <button
              key={day}
              onClick={() => setActiveDay(day)}
              className={`flex-1 min-w-[105px] sm:min-w-[125px] p-2.5 sm:p-3 rounded-xl border text-center transition-all snap-start ${
                isSelected
                  ? "bg-slate-900 text-white border-slate-900 shadow-sm scale-[1.02]"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-center gap-1.5">
                <span className="text-xs sm:text-sm font-bold tracking-tight">{day}</span>
                {isToday && (
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isSelected ? "bg-emerald-400 animate-pulse" : "bg-emerald-500"
                    }`}
                    title="Today"
                  />
                )}
              </div>
              <div
                className={`text-[10px] mt-1 font-medium ${
                  isSelected ? "text-slate-300" : "text-slate-400"
                }`}
              >
                {count} {count === 1 ? "Lecture" : "Lectures"}
              </div>
            </button>
          );
        })}
      </div>

      {/* ── Mode 1: Daily Lecture Cards (Native App Experience) ── */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-slate-200 rounded-2xl" />
          ))}
        </div>
      ) : viewMode === "cards" ? (
        <div className="space-y-3.5">
          {/* Header indicator */}
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-slate-800">
                {activeDay}'s Classes
              </span>
              {isSelectedDayToday && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-ping" /> Today
                </span>
              )}
            </div>
            <span className="text-xs text-slate-500 font-medium">
              Total {currentDayPeriods.length} Scheduled
            </span>
          </div>

          {currentDayPeriods.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              {currentDayPeriods.map((period, index) => {
                const status = getPeriodStatus(
                  period.startTime,
                  period.endTime,
                  isSelectedDayToday
                );

                return (
                  <div
                    key={period._id || index}
                    className={`bg-white rounded-2xl border p-4 sm:p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between ${
                      status === "live"
                        ? "border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20"
                        : "border-slate-200"
                    }`}
                  >
                    <div>
                      {/* Top Bar: Period # + Time Pill + Status Pill */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-lg bg-slate-900 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                            P{period.periodNumber}
                          </span>
                          <span className="text-xs font-mono font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200 flex items-center gap-1.5">
                            <Clock size={12} className="text-slate-500" />
                            {period.startTime} – {period.endTime}
                          </span>
                        </div>

                        {/* Live / Upcoming / Completed Beacon */}
                        {status === "live" && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-600 text-white shadow-xs animate-pulse">
                            <Radio size={11} /> LIVE NOW
                          </span>
                        )}
                        {status === "upcoming" && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            Upcoming
                          </span>
                        )}
                        {status === "completed" && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-500">
                            Passed
                          </span>
                        )}
                      </div>

                      {/* Main Subject & Class Info */}
                      <div className="space-y-1.5">
                        <h3 className="text-base font-bold text-slate-900 tracking-tight">
                          {period.subject}
                        </h3>

                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          {/* Class Pill */}
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            <BookOpen size={13} />
                            Class {period.className} {period.section ? `(${period.section})` : ""}
                          </span>

                          {/* Room Pill */}
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                            <MapPin size={13} className="text-slate-500" />
                            {period.room || "Room 101"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Action Shortcut */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold text-slate-400">
                        {period.type || "Theory Lecture"}
                      </span>

                      {period.classId && (
                        <Link
                          to={`/teacher-portal/attendance?classId=${period.classId}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-200 transition"
                        >
                          <CalendarCheck size={13} /> Take Attendance <ChevronRight size={13} />
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center text-slate-400 space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Clock size={24} />
              </div>
              <h4 className="text-sm font-bold text-slate-700">
                No Lectures Scheduled for {activeDay}
              </h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                You do not have any teaching classes assigned on this day. Use the carousel above to check other school days.
              </p>
            </div>
          )}
        </div>
      ) : (
        /* ── Mode 2: Weekly Matrix Overview ── */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900 flex items-center gap-2">
              <Layers size={15} className="text-indigo-600" /> Full Weekly Master Timetable
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[650px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-bold">
                  <th className="py-3 px-4 w-32">Day</th>
                  <th className="py-3 px-4">Scheduled Periods & Allocations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {DAYS.map((day) => {
                  const periods = schedule[day] || [];
                  const isToday = day === todayName;

                  return (
                    <tr key={day} className={isToday ? "bg-emerald-50/20" : "hover:bg-slate-50/50"}>
                      <td className="py-3.5 px-4 font-bold text-slate-900 align-top">
                        <div className="flex items-center gap-1.5">
                          <span>{day}</span>
                          {isToday && (
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
                          {periods.length} lectures
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {periods.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {periods.map((p, pIdx) => (
                              <div
                                key={pIdx}
                                className="p-2.5 rounded-xl border border-slate-200 bg-white text-xs shadow-2xs space-y-1"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-slate-900 truncate">
                                    {p.subject}
                                  </span>
                                  <span className="text-[10px] font-mono font-bold bg-slate-900 text-white px-1.5 py-0.2 rounded">
                                    P{p.periodNumber}
                                  </span>
                                </div>
                                <div className="text-[11px] font-semibold text-indigo-700">
                                  Class {p.className} ({p.section})
                                </div>
                                <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                                  <span>{p.startTime}–{p.endTime}</span>
                                  <span className="font-medium text-slate-700">{p.room}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">Free Day</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
