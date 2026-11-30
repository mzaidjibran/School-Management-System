import { useState, useEffect } from "react";
import {
  FaCheckCircle,
  FaUserCheck,
  FaUserTimes,
  FaBed,
  FaSave,
} from "react-icons/fa";
import { getAllClasses } from "../../Api/Class_Api.js";
import { markAttendance } from "../../Api/Attendance_Api.js";
import toast from "react-hot-toast";

import { getAllStudents } from "../../Api/Student_Api.js";

const StatusRadio = ({ value, current, onChange }) => {
  const styles = {
    Present: "border-emerald-500 bg-emerald-50 text-emerald-700",
    Absent: "border-rose-500    bg-rose-50    text-rose-700",
    Leave: "border-amber-500   bg-amber-50   text-amber-700",
    Late: "border-blue-500    bg-blue-50    text-blue-700",
  };
  return (
    <label
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer transition border text-xs font-medium
        ${current === value ? styles[value] : "border-slate-200 bg-white text-slate-500 hover:border-indigo-300"}`}
    >
      <input
        type="radio"
        value={value}
        checked={current === value}
        onChange={() => onChange(value)}
        className="hidden"
      />
      {value}
    </label>
  );
};

const STATUS_OPTIONS = ["Present", "Absent", "Leave", "Late"];

export default function MarkAttendance() {
  const getLocalDateString = () => {
    const tzoffset = new Date().getTimezoneOffset() * 60000;
    return new Date(Date.now() - tzoffset).toISOString().split("T")[0];
  };

  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedDate, setSelectedDate] = useState(getLocalDateString());
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [apiError, setApiError] = useState("");
  const [selectedSection, setSelectedSection] = useState(
    localStorage.getItem("activeSection") || "girls",
  );

  useEffect(() => {
    setSelectedClass("");
  }, [selectedSection]);

  // ── Classes fetch ──────────────────────────────────────────────
  useEffect(() => {
    const fetch = async () => {
      try {
        const result = await getAllClasses({ section: "all" });
        setClasses(result.data || []);
      } catch (e) {
        console.error(e);
        toast.error("Failed to load classes: " + e.message);
      } finally {
        setLoadingClasses(false);
      }
    };
    fetch();
  }, []);

  useEffect(() => {
    if (!selectedClass || !selectedSection) {
      setStudents([]);
      setAttendance({});
      return;
    }
    const fetch = async () => {
      setLoadingStudents(true);
      try {
        const result = await getAllStudents({
          currentClass: selectedClass,
          section: selectedSection,
        });
        const list = result.data || [];
        setStudents(list);

        const init = {};
        list.forEach((s) => (init[s._id] = "Present"));
        setAttendance(init);
      } catch (e) {
        console.error(e);
        toast.error("Failed to load students: " + e.message);
        setStudents([]);
      } finally {
        setLoadingStudents(false);
      }
    };
    fetch();
  }, [selectedClass, selectedSection]);

  const handleStatusChange = (studentId, status) =>
    setAttendance((prev) => ({ ...prev, [studentId]: status }));

  const markAll = (status) => {
    const updated = {};
    students.forEach((s) => (updated[s._id] = status));
    setAttendance(updated);
  };

  const counts = STATUS_OPTIONS.reduce((acc, s) => {
    acc[s] = Object.values(attendance).filter((v) => v === s).length;
    return acc;
  }, {});

  const handleSave = async () => {
    if (!selectedClass) {
      toast.error("Please select a class first");
      return;
    }
    if (students.length === 0) {
      toast.error("There are no students in this class");
      return;
    }
    setSaving(true);
    try {
      const records = students.map((s) => ({
        student: s._id,
        class: selectedClass,
        date: selectedDate,
        section: selectedSection,

        status: attendance[s._id]?.toLowerCase() || "present",
        lateMinutes: 0,
        remarks: "",
      }));
      await markAttendance(records);
      toast.success("Attendance saved successfully!");
    } catch (e) {
      toast.error(e.message || "Failed to save attendance");
    } finally {
      setSaving(false);
    }
  };

  const selectedClassObj = classes.find((c) => c._id === selectedClass);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <nav className="flex mb-6 text-sm text-slate-500">
          <span className="hover:text-indigo-600 cursor-pointer">
            Dashboard
          </span>
          <span className="mx-2">/</span>
          <span className="text-indigo-600">Mark Attendance</span>
        </nav>

        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-indigo-100 rounded-md">
            <FaCheckCircle className="w-6 h-6 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Mark Attendance
            </h1>
            <p className="text-slate-500 text-sm">
              Record daily attendance for students
            </p>
          </div>
        </div>

        <div className="bg-white rounded-md shadow-sm border border-slate-100 p-5 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">
                Select Section <span className="text-rose-500">*</span>
              </label>
              <select
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                className="w-full px-4 py-2.5 border border-slate-200 rounded bg-white text-sm outline-none focus:ring-2 focus:ring-indigo-400 cursor-pointer"
              >
                <option value="girls">Girls</option>
                <option value="boys">Boys</option>
                <option value="all">All Sections / Combined</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">
                Select Class <span className="text-rose-500">*</span>
              </label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                disabled={loadingClasses}
                className="w-full px-4 py-2.5 border border-slate-200 rounded bg-white text-sm outline-none focus:ring-2 focus:ring-indigo-400 cursor-pointer"
              >
                <option value="">
                  {loadingClasses ? "Loading classes..." : "-- Select Class --"}
                </option>
                {classes
                  .filter((c) => !c.schoolSection || c.schoolSection === "all" || selectedSection === "all" || c.schoolSection === selectedSection)
                  .map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name} — Section {c.section} {c.schoolSection && c.schoolSection !== "all" ? `(${c.schoolSection})` : ""}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">
                Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-4 py-2.5 border border-slate-200 rounded bg-white text-sm outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>
          </div>
        </div>

        {selectedClass && students.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden mb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
              {[
                {
                  label: "Total Students",
                  value: students.length,
                  subtext: "Registered in class",
                  subtextColor: "text-slate-500 font-normal",
                  icon: "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z",
                },
                {
                  label: "Present",
                  value: counts.Present,
                  subtext: "Marked present",
                  subtextColor: "text-emerald-600 font-semibold",
                  icon: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
                },
                {
                  label: "Absent",
                  value: counts.Absent,
                  subtext: counts.Absent > 0 ? "Absent today" : "No absentees",
                  subtextColor: counts.Absent > 0 ? "text-rose-600 font-semibold" : "text-emerald-600 font-semibold",
                  icon: "M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z",
                },
                {
                  label: "Leave",
                  value: counts.Leave,
                  subtext: "Approved leave",
                  subtextColor: "text-amber-600 font-semibold",
                  icon: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
                },
                {
                  label: "Late",
                  value: counts.Late,
                  subtext: "Delayed arrival",
                  subtextColor: "text-blue-600 font-semibold",
                  icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
                },
              ].map((card) => (
                <div key={card.label} className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
                  <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
                    <svg className="w-4 h-4 text-slate-500 stroke-[1.75]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={card.icon} />
                    </svg>
                    <span>{card.label}</span>
                  </div>
                  <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
                    {card.value}
                  </div>
                  <div className={'text-xs flex items-center gap-1 ' + card.subtextColor}>
                    {card.subtext}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {selectedClass && (
          <div className="bg-white rounded-md shadow-sm border border-slate-100 overflow-hidden">
            {loadingStudents ? (
              <div className="p-10 text-center text-slate-500">
                <div className="animate-spin w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full mx-auto mb-3" />
                Loading students...
              </div>
            ) : students.length === 0 ? (
              <div className="p-10 text-center text-slate-400">
                <p className="text-base font-medium">
                  No students found in this class
                </p>
                <p className="text-sm mt-1">
                  Please assign students to this class first
                </p>
              </div>
            ) : (
              <>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="text-left py-4 px-5 text-xs font-semibold text-slate-600 uppercase">
                          #
                        </th>
                        <th className="text-left py-4 px-5 text-xs font-semibold text-slate-600 uppercase">
                          Roll No
                        </th>
                        <th className="text-left py-4 px-5 text-xs font-semibold text-slate-600 uppercase">
                          Student Name
                        </th>
                        <th className="text-left py-4 px-5 text-xs font-semibold text-slate-600 uppercase">
                          Attendance
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((student, idx) => (
                        <tr
                          key={student._id}
                          className="border-b border-slate-100 hover:bg-slate-50 transition"
                        >
                          <td className="py-3 px-5 text-slate-400 text-sm">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-5 text-slate-600 text-sm">
                            {student.rollNumber || "—"}
                          </td>
                          <td className="py-3 px-5 font-medium text-slate-800 text-sm">
                            {student.firstName} {student.lastName}
                          </td>
                          <td className="py-3 px-5">
                            <div className="flex flex-wrap gap-2">
                              {STATUS_OPTIONS.map((status) => (
                                <StatusRadio
                                  key={status}
                                  value={status}
                                  current={attendance[student._id]}
                                  onChange={(val) =>
                                    handleStatusChange(student._id, val)
                                  }
                                />
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="block md:hidden p-4 space-y-3 bg-slate-50/50">
                  {students.map((student, idx) => {
                    const avatarColor =
                      idx % 2 === 0
                        ? "bg-indigo-100 text-indigo-700"
                        : "bg-purple-100 text-purple-700";
                    return (
                      <div
                        key={student._id}
                        className="bg-white p-4 rounded-md border border-slate-100 shadow-sm flex flex-col gap-3.5 transition duration-200 hover:shadow-md hover:border-indigo-100"
                      >
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-8 h-8 rounded-full ${avatarColor} font-bold text-xs flex items-center justify-center`}
                            >
                              {student.firstName?.charAt(0)}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-800 text-sm">
                                {student.firstName} {student.lastName}
                              </p>
                              <span className="text-[9px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-md font-mono font-bold border border-slate-200/40">
                                Roll No: {student.rollNumber || "—"}
                              </span>
                            </div>
                          </div>
                          <span className="text-[10px] text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full font-semibold border border-slate-200/20">
                            #{idx + 1}
                          </span>
                        </div>

                        <div className="grid grid-cols-4 gap-1.5">
                          {STATUS_OPTIONS.map((status) => {
                            const isSelected =
                              attendance[student._id] === status;
                            const activeStyles = {
                              Present:
                                "bg-emerald-600 text-white border-emerald-600 shadow-sm ring-2 ring-emerald-100",
                              Absent:
                                "bg-rose-600 text-white border-rose-600 shadow-sm ring-2 ring-rose-100",
                              Leave:
                                "bg-amber-600 text-white border-amber-600 shadow-sm ring-2 ring-amber-100",
                              Late: "bg-blue-600 text-white border-blue-600 shadow-sm ring-2 ring-blue-100",
                            };
                            return (
                              <button
                                key={status}
                                onClick={() =>
                                  handleStatusChange(student._id, status)
                                }
                                className={`py-2 px-1 rounded text-[10px] font-bold border transition duration-150 text-center min-w-0 truncate ${
                                  isSelected
                                    ? activeStyles[status]
                                    : "bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100"
                                }`}
                              >
                                {status}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center px-5 py-4 border-t border-slate-100">
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => markAll("Present")}
                      className="flex-1 sm:flex-none px-4 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 transition text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <FaUserCheck /> Present All
                    </button>
                    <button
                      onClick={() => markAll("Absent")}
                      className="flex-1 sm:flex-none px-4 py-2 bg-rose-600 text-white rounded hover:bg-rose-700 transition text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <FaUserTimes /> Absent All
                    </button>
                    <button
                      onClick={() => markAll("Present")}
                      className="flex-1 sm:flex-none px-4 py-2 border border-slate-200 rounded hover:bg-slate-50 transition text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <FaBed /> Reset
                    </button>
                  </div>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition flex items-center justify-center gap-2 disabled:opacity-50 text-xs font-bold shadow-md shadow-indigo-100"
                  >
                    {saving ? (
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                    ) : (
                      <FaSave />
                    )}
                    {saving ? "Saving..." : "Save Attendance"}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
