import { useState, useEffect } from "react";
import { getPortalTimetable } from "../../Api/Student_Portal_Api.js";
import { useAuth } from "../auth/useAuth.js";
import {
  Clock,
  Printer,
  Calendar,
  AlertCircle,
  BookOpen,
  User,
  MapPin,
} from "lucide-react";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function StudentTimetable() {
  const { schoolName, schoolLogo } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedDay, setSelectedDay] = useState(DAYS[0]);

  useEffect(() => {
    loadTimetable();
  }, []);

  const loadTimetable = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getPortalTimetable();
      setData(res);
    } catch (err) {
      setError(err.message || "Failed to load timetable");
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    if (!data || !data.timetables) return;

    const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";
    const logoUrl = schoolLogo
      ? schoolLogo.startsWith("http")
        ? schoolLogo
        : `${API_BASE}${schoolLogo}`
      : "";

    // Build grid
    const grid = {};
    const slots = new Set();
    data.timetables.forEach((t) => {
      if (!grid[t.day]) grid[t.day] = {};
      (t.periods || []).forEach((p) => {
        const slot = `${p.startTime} - ${p.endTime}`;
        slots.add(slot);
        grid[t.day][slot] = p;
      });
    });
    const sortedSlots = Array.from(slots).sort();

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Class Timetable - ${data.className}</title>
          <style>
            @page { size: landscape; margin: 12mm; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; margin: 0; color: #1e293b; }
            .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #326080; padding-bottom: 12px; margin-bottom: 12px; }
            .school-brand { display: flex; align-items: center; gap: 12px; }
            .school-logo { width: 48px; height: 48px; object-fit: contain; border-radius: 6px; }
            .school-name { font-size: 18px; font-weight: 800; color: #0f172a; margin: 0; }
            .school-sub { font-size: 11px; color: #64748b; margin: 2px 0 0; }
            .meta { text-align: right; font-size: 11px; color: #475569; }
            .class-badge { background: #f1f5f9; padding: 6px 12px; border-radius: 6px; display: inline-flex; gap: 16px; font-size: 12px; margin-bottom: 12px; font-weight: 600; }
            table { width: 100%; border-collapse: collapse; font-size: 11px; }
            th, td { border: 1px solid #cbd5e1; padding: 8px 6px; text-align: left; vertical-align: top; }
            th { background: #326080; color: #ffffff; font-weight: 700; text-align: center; }
            .slot-col { font-weight: bold; background: #f8fafc; text-align: center; color: #326080; }
            .subj { font-weight: bold; color: #0f172a; font-size: 11px; }
            .teacher { font-size: 10px; color: #64748b; margin-top: 2px; }
            .room { font-size: 9px; color: #94a3b8; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="school-brand">
              ${logoUrl ? `<img class="school-logo" src="${logoUrl}" />` : ""}
              <div>
                <h1 class="school-name">${schoolName || "School Timetable"}</h1>
                <p class="school-sub">Official Academic Schedule</p>
              </div>
            </div>
            <div class="meta">
              <strong>Class:</strong> ${data.className} (${data.section})<br/>
              <strong>Date:</strong> ${new Date().toLocaleDateString()}
            </div>
          </div>

          <div class="class-badge">
            <span>Class: ${data.className}</span>
            <span>Section: ${data.section}</span>
            <span>Days: Monday - Saturday</span>
          </div>

          <table>
            <thead>
              <tr>
                <th style="width: 110px;">Time Slot</th>
                ${DAYS.map((d) => `<th>${d}</th>`).join("")}
              </tr>
            </thead>
            <tbody>
              ${sortedSlots.map((slot) => `
                <tr>
                  <td class="slot-col">${slot}</td>
                  ${DAYS.map((d) => {
                    const p = grid[d]?.[slot];
                    if (!p) return `<td style="text-align: center; color: #cbd5e1;">—</td>`;
                    return `
                      <td>
                        <div class="subj">${p.subject}</div>
                        ${p.teacher?.name ? `<div class="teacher">${p.teacher.name}</div>` : ""}
                        ${p.room ? `<div class="room">Room: ${p.room}</div>` : ""}
                      </td>
                    `;
                  }).join("")}
                </tr>
              `).join("")}
            </tbody>
          </table>
        </body>
      </html>
    `;

    const printWin = window.open("", "_blank");
    if (printWin) {
      printWin.document.write(html);
      printWin.document.close();
      printWin.focus();
      setTimeout(() => {
        printWin.print();
        printWin.close();
      }, 300);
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
        <h3 className="font-bold text-base mb-1">Timetable Error</h3>
        <p className="text-xs text-red-600 mb-4">{error}</p>
        <button
          onClick={loadTimetable}
          className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const activeDaySchedule = data.timetables?.find((t) => t.day === selectedDay);
  const periods = activeDaySchedule?.periods || [];

  return (
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
            Class Timetable
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Class: <strong className="text-slate-700">{data.className}</strong> (Section {data.section})
          </p>
        </div>

        <button
          onClick={handlePrint}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#326080] hover:bg-[#254961] text-white shadow-xs transition cursor-pointer"
        >
          <Printer size={15} /> Print Timetable
        </button>
      </div>

      {/* ── Day Selector Tabs ── */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none touch-pan-x">
        {DAYS.map((day) => {
          const isSelected = selectedDay === day;
          return (
            <button
              key={day}
              onClick={() => setSelectedDay(day)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                isSelected
                  ? "bg-[#326080] text-white shadow-xs"
                  : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>

      {/* ── Selected Day Schedule Cards ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#326080]" />
            <h3 className="font-bold text-slate-800 text-sm">
              {selectedDay} Schedule ({periods.length} Periods)
            </h3>
          </div>
        </div>

        {periods.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            No periods scheduled for {selectedDay}.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {periods.map((p, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/60 hover:bg-white hover:border-[#326080]/40 hover:shadow-xs transition space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#326080]/10 text-[#326080]">
                    Period {p.periodNumber || idx + 1}
                  </span>
                  <span className="text-xs font-bold text-slate-600">
                    {p.startTime} - {p.endTime}
                  </span>
                </div>

                <div className="text-base font-extrabold text-slate-800 flex items-center gap-2">
                  <BookOpen size={16} className="text-[#326080]" />
                  <span>{p.subject}</span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <User size={13} className="text-slate-400" />
                    <span>{p.teacher?.name || p.teacher?.fullName || "Assigned Teacher"}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin size={13} className="text-slate-400" />
                    <span>Room: {p.room || "Main Class"}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
