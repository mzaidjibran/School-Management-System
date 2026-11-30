import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getTeacherClasses, getClassStudents } from "../../Api/Teacher_Portal_Api.js";
import {
  BookOpen,
  Users,
  Search,
  CalendarCheck,
  FileSpreadsheet,
  Phone,
  UserCheck,
  ChevronRight,
  ArrowLeft,
  X,
  MapPin,
} from "lucide-react";

export default function TeacherClasses() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [search, setSearch] = useState("");

  const loadClasses = async () => {
    try {
      setLoading(true);
      const res = await getTeacherClasses();
      setClasses(res || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  const openClassStudents = async (cls) => {
    setSelectedClass(cls);
    try {
      setStudentsLoading(true);
      const res = await getClassStudents(cls._id);
      setStudents(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setStudentsLoading(false);
    }
  };

  const filteredStudents = students.filter(
    (s) =>
      s.name?.toLowerCase().includes(search.toLowerCase()) ||
      s.rollNumber?.toLowerCase().includes(search.toLowerCase()) ||
      s.fatherName?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold shadow-xs">
            <BookOpen size={19} />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              My Assigned Classes & Students
            </h1>
            <p className="text-xs text-slate-500">
              View assigned classes, students list, and class sections
            </p>
          </div>
        </div>

        {selectedClass && (
          <button
            onClick={() => {
              setSelectedClass(null);
              setStudents([]);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition self-start sm:self-auto"
          >
            <ArrowLeft size={14} /> Back to Classes List
          </button>
        )}
      </div>

      {!selectedClass ? (
        /* ── Class Cards Grid ── */
        loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 bg-slate-200 rounded-2xl" />
            ))}
          </div>
        ) : classes.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            {classes.map((cls) => (
              <div
                key={cls._id}
                className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
                        {cls.academicYear || "2026-2027"}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 mt-1.5">
                        Class {cls.name}
                      </h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <span>Section {cls.section}</span> •
                        <span className="flex items-center gap-0.5">
                          <MapPin size={11} className="text-slate-400" /> {cls.room || "Room 101"}
                        </span>
                      </p>
                    </div>

                    {cls.isClassTeacher && (
                      <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <UserCheck size={11} /> Incharge
                      </span>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Users size={14} className="text-slate-400" /> Total Students:
                    </span>
                    <span className="font-black text-slate-900 text-sm">
                      {cls.studentCount || 0}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    onClick={() => openClassStudents(cls)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs transition"
                  >
                    View Students <ChevronRight size={13} />
                  </button>
                  <Link
                    to={`/teacher-portal/attendance?classId=${cls._id}`}
                    title="Take Attendance"
                    className="p-2.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-600 rounded-xl transition"
                  >
                    <CalendarCheck size={16} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-400">
            <BookOpen size={40} className="mx-auto mb-2 opacity-40" />
            <h4 className="text-sm font-bold text-slate-700">No classes assigned</h4>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              Please contact the school office to assign classes to your teaching profile.
            </p>
          </div>
        )
      ) : (
        /* ── Students List View ── */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  Class {selectedClass.name} — Section {selectedClass.section}
                </h2>
                <span className="text-xs bg-slate-100 text-slate-700 font-bold px-2.5 py-0.5 rounded-full">
                  {students.length} Students
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Room: {selectedClass.room || "Room 101"} • Shift: {selectedClass.shift || "Morning"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-none">
                <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search name or roll no..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full sm:w-56 pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <Link
                to={`/teacher-portal/attendance?classId=${selectedClass._id}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition"
              >
                <CalendarCheck size={14} /> Attendance
              </Link>
            </div>
          </div>

          {/* Mobile Student Cards (< 768px) */}
          <div className="md:hidden space-y-2.5">
            {studentsLoading ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading students...</div>
            ) : filteredStudents.length > 0 ? (
              filteredStudents.map((st) => (
                <div
                  key={st._id}
                  className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {st.rollNumber}
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 leading-tight">{st.name}</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        S/D/O {st.fatherName || "—"}
                      </p>
                    </div>
                  </div>

                  {st.guardianPhone || st.phone ? (
                    <a
                      href={`tel:${st.guardianPhone || st.phone}`}
                      className="inline-flex items-center gap-1 p-2 bg-white text-emerald-700 rounded-lg border border-slate-200 text-xs font-bold shadow-2xs hover:bg-emerald-50"
                      title="Call Guardian"
                    >
                      <Phone size={13} />
                    </a>
                  ) : null}
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-slate-400 text-xs">No matching students</div>
            )}
          </div>

          {/* Desktop Table View (>= 768px) */}
          <div className="hidden md:block overflow-x-auto">
            {studentsLoading ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading students...</div>
            ) : filteredStudents.length > 0 ? (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-bold">
                    <th className="py-2.5 px-3">Roll #</th>
                    <th className="py-2.5 px-3">Student Name</th>
                    <th className="py-2.5 px-3">Father Name</th>
                    <th className="py-2.5 px-3">Gender</th>
                    <th className="py-2.5 px-3">Blood Group</th>
                    <th className="py-2.5 px-3">Guardian Phone</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((st) => (
                    <tr key={st._id} className="hover:bg-slate-50/50 transition">
                      <td className="py-2.5 px-3 font-bold text-slate-900 font-mono">
                        {st.rollNumber}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800">{st.name}</td>
                      <td className="py-2.5 px-3 text-slate-600">{st.fatherName || "—"}</td>
                      <td className="py-2.5 px-3 capitalize text-slate-600">{st.gender || "—"}</td>
                      <td className="py-2.5 px-3 text-slate-600">{st.bloodGroup || "—"}</td>
                      <td className="py-2.5 px-3">
                        {st.guardianPhone || st.phone ? (
                          <a
                            href={`tel:${st.guardianPhone || st.phone}`}
                            className="inline-flex items-center gap-1 font-mono text-indigo-700 hover:underline"
                          >
                            <Phone size={11} /> {st.guardianPhone || st.phone}
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="inline-block px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Active
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="py-8 text-center text-slate-400 text-xs">No matching students</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
