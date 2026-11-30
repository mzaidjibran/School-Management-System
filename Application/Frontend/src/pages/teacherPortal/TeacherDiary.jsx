import { useState, useEffect } from "react";
import {
  getTeacherDiary,
  createDiaryEntry,
  deleteDiaryEntry,
} from "../../Api/Homework_Api.js";
import { getTeacherClasses } from "../../Api/Teacher_Portal_Api.js";
import { getAllSubjects } from "../../Api/Subject_Api.js";
import toast from "react-hot-toast";
import { confirmToast } from "../../utils/toastHelpers.jsx";
import {
  BookMarked,
  Plus,
  Calendar,
  Layers,
  FileText,
  Trash2,
  X,
  Search,
  CheckCircle,
  AlertCircle,
  HelpCircle,
  ChevronDown,
} from "lucide-react";

export default function TeacherDiary() {
  const [diaryList, setDiaryList] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [filterClass, setFilterClass] = useState("all");
  const [filterDate, setFilterDate] = useState("");

  const [form, setForm] = useState({
    date: new Date().toISOString().split("T")[0],
    class: "",
    subject: "",
    topicsCovered: "",
    classWorkNotes: "",
    homeworkAssigned: "",
    disciplineRemarks: "",
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filterDate) params.date = filterDate;
      if (filterClass !== "all") params.classId = filterClass;

      const [diaryRes, clsRes, subRes] = await Promise.all([
        getTeacherDiary(params).catch(() => []),
        getTeacherClasses().catch(() => []),
        getAllSubjects().catch(() => []),
      ]);

      setDiaryList(diaryRes || []);
      setClasses(clsRes || []);
      setSubjects(Array.isArray(subRes) ? subRes : subRes.data || []);
    } catch (err) {
      toast.error("Failed to load diary entries: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterDate, filterClass]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.class || !form.topicsCovered.trim()) {
      toast.error("Please select a class and write the topics covered today.");
      return;
    }

    try {
      setSubmitting(true);
      await createDiaryEntry(form);
      toast.success("Diary entry saved successfully!");
      setModalOpen(false);
      setForm({
        date: new Date().toISOString().split("T")[0],
        class: "",
        subject: "",
        topicsCovered: "",
        classWorkNotes: "",
        homeworkAssigned: "",
        disciplineRemarks: "",
      });
      loadData();
    } catch (err) {
      toast.error(err.message || "Failed to record diary");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id, topic) => {
    confirmToast(`Delete diary entry for "${topic}"?`, async () => {
      try {
        await deleteDiaryEntry(id);
        toast.success("Entry removed");
        setDiaryList((prev) => prev.filter((item) => item._id !== id));
      } catch (err) {
        toast.error(err.message || "Failed to delete entry");
      }
    });
  };

  const filteredSubjects = form.class
    ? subjects.filter((s) => {
        if (!s.class || (Array.isArray(s.class) && s.class.length === 0)) return true;
        if (Array.isArray(s.class)) {
          return s.class.some((c) => (c?._id || c)?.toString() === form.class.toString());
        }
        return (s.class?._id || s.class)?.toString() === form.class.toString();
      })
    : subjects;

  const displaySubjects = filteredSubjects.length > 0 ? filteredSubjects : subjects;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100">
              <BookMarked size={18} />
            </span>
            <span className="text-xs font-semibold tracking-wider text-indigo-700 uppercase">
              Teacher Diary
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Daily Teacher Diary
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Record daily classroom activities, syllabus progress, topics taught, and class remarks.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs sm:text-sm font-semibold transition shadow-xs"
        >
          <Plus size={16} />
          <span>New Diary Entry</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              Filter by Date
            </label>
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              Filter by Class
            </label>
            <select
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
              className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white"
            >
              <option value="all">All Classes</option>
              {classes.map((cls) => (
                <option key={cls._id} value={cls._id}>
                  {cls.name} {cls.section ? `(${cls.section})` : ""}
                </option>
              ))}
            </select>
          </div>

          {filterDate && (
            <button
              onClick={() => setFilterDate("")}
              className="self-end text-xs text-indigo-600 hover:underline pb-1.5"
            >
              Clear Date
            </button>
          )}
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Total Logs: <span className="font-bold text-slate-900">{diaryList.length}</span>
        </div>
      </div>

      {/* Diary Entries Feed */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white p-5 rounded-xl border border-slate-100 animate-pulse space-y-3">
              <div className="h-4 bg-slate-200 rounded w-1/4" />
              <div className="h-5 bg-slate-200 rounded w-1/2" />
              <div className="h-12 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : diaryList.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center mb-3">
            <BookMarked size={24} />
          </div>
          <h3 className="text-sm font-bold text-slate-800">No Diary Entries Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            You haven't recorded any classroom diary notes for the selected date or class.
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-medium hover:bg-slate-800 transition"
          >
            <Plus size={14} /> Write Today's Diary
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {diaryList.map((entry) => {
            const className = entry.class?.name
              ? `${entry.class.name}${entry.class.section ? ` - ${entry.class.section}` : ""}`
              : "Assigned Class";

            return (
              <div
                key={entry._id}
                className="bg-white rounded-xl border border-slate-200/90 shadow-2xs hover:shadow-sm transition p-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                      <Layers size={11} /> {className}
                    </span>
                    {entry.subjectName && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        <FileText size={11} /> {entry.subjectName}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                      <Calendar size={13} className="text-slate-400" />
                      {new Date(entry.date).toLocaleDateString("en-PK", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                    <button
                      onClick={() => handleDelete(entry._id, entry.topicsCovered)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      title="Delete Diary Entry"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-3 text-xs">
                  <div>
                    <h4 className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
                      <CheckCircle size={14} className="text-emerald-600" />
                      Topics Covered / Lesson Taught:
                    </h4>
                    <p className="text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-100/80 whitespace-pre-line">
                      {entry.topicsCovered}
                    </p>
                  </div>

                  {entry.classWorkNotes && (
                    <div>
                      <h4 className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
                        <FileText size={14} className="text-blue-600" />
                        Classwork Notes & Practice:
                      </h4>
                      <p className="text-slate-600 bg-blue-50/40 p-2.5 rounded-lg border border-blue-100/60 whitespace-pre-line">
                        {entry.classWorkNotes}
                      </p>
                    </div>
                  )}

                  {entry.homeworkAssigned && (
                    <div>
                      <h4 className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
                        <BookMarked size={14} className="text-amber-600" />
                        Homework Assigned:
                      </h4>
                      <p className="text-slate-600 bg-amber-50/40 p-2.5 rounded-lg border border-amber-100/60 whitespace-pre-line">
                        {entry.homeworkAssigned}
                      </p>
                    </div>
                  )}

                  {entry.disciplineRemarks && (
                    <div className="text-[11px] text-slate-500 italic flex items-start gap-1.5 pt-1">
                      <AlertCircle size={13} className="text-slate-400 shrink-0 mt-0.5" />
                      <span>Class Observation: {entry.disciplineRemarks}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* NEW DIARY ENTRY MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700">
                  <BookMarked size={18} />
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  Record Daily Classroom Diary
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    required
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Select Class <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={form.class}
                    onChange={(e) => setForm({ ...form, class: e.target.value })}
                    required
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white"
                  >
                    <option value="">Select...</option>
                    {classes.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name} {c.section ? `(${c.section})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Subject
                  </label>
                  <select
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white"
                  >
                    <option value="">Select...</option>
                    {displaySubjects.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.subject_name || s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Topics Covered Today <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Chapter 4: Quadratic Equations - Theorem 4.1 explained and solved example 2."
                  value={form.topicsCovered}
                  onChange={(e) => setForm({ ...form, topicsCovered: e.target.value })}
                  required
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Classwork & Exercises Done
                </label>
                <textarea
                  rows={2}
                  placeholder="Exercises solved on whiteboard, student oral tests, etc."
                  value={form.classWorkNotes}
                  onChange={(e) => setForm({ ...form, classWorkNotes: e.target.value })}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Homework Assigned
                </label>
                <input
                  type="text"
                  placeholder="e.g. Question 3 to 7 on notebook."
                  value={form.homeworkAssigned}
                  onChange={(e) => setForm({ ...form, homeworkAssigned: e.target.value })}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Classroom & Discipline Remarks
                </label>
                <input
                  type="text"
                  placeholder="e.g. Students were attentive, notebook check completed."
                  value={form.disciplineRemarks}
                  onChange={(e) => setForm({ ...form, disciplineRemarks: e.target.value })}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition disabled:opacity-50"
                >
                  {submitting ? "Saving..." : "Save Entry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
