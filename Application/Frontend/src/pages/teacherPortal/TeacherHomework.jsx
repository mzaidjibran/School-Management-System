import { useState, useEffect } from "react";
import {
  getTeacherHomework,
  createHomework,
  deleteHomework,
} from "../../Api/Homework_Api.js";
import { getTeacherClasses } from "../../Api/Teacher_Portal_Api.js";
import { getAllSubjects } from "../../Api/Subject_Api.js";
import toast from "react-hot-toast";
import { confirmToast } from "../../utils/toastHelpers.jsx";
import {
  BookOpen,
  Plus,
  Calendar,
  Clock,
  Trash2,
  ExternalLink,
  Layers,
  Sparkles,
  AlertCircle,
  FileText,
  CheckCircle2,
  X,
  Search,
} from "lucide-react";

export default function TeacherHomework() {
  const [homeworkList, setHomeworkList] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");
  const [filterClass, setFilterClass] = useState("all");

  const [form, setForm] = useState({
    title: "",
    class: "",
    subject: "",
    dueDate: "",
    description: "",
    instructions: "",
    attachmentUrl: "",
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [hwRes, clsRes, subRes] = await Promise.all([
        getTeacherHomework().catch(() => []),
        getTeacherClasses().catch(() => []),
        getAllSubjects().catch(() => []),
      ]);
      setHomeworkList(hwRes || []);
      setClasses(clsRes || []);
      setSubjects(Array.isArray(subRes) ? subRes : subRes.data || []);
    } catch (err) {
      toast.error("Failed to load homework data: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.class || !form.dueDate || !form.description.trim()) {
      toast.error("Please fill all required fields (Title, Class, Due Date, Details).");
      return;
    }

    try {
      setSubmitting(true);
      await createHomework(form);
      toast.success("Homework assigned successfully!");
      setModalOpen(false);
      setForm({
        title: "",
        class: "",
        subject: "",
        dueDate: "",
        description: "",
        instructions: "",
        attachmentUrl: "",
      });
      loadData();
    } catch (err) {
      toast.error(err.message || "Failed to create homework");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id, title) => {
    confirmToast(`Are you sure you want to remove homework "${title}"?`, async () => {
      try {
        await deleteHomework(id);
        toast.success("Homework removed");
        setHomeworkList((prev) => prev.filter((item) => item._id !== id));
      } catch (err) {
        toast.error(err.message || "Failed to delete homework");
      }
    });
  };

  // Helper for due date status
  const getDueStatus = (dueDateStr) => {
    const due = new Date(dueDateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueZero = new Date(due);
    dueZero.setHours(0, 0, 0, 0);

    const diffDays = Math.ceil((dueZero - today) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        label: "Past Due",
        color: "bg-rose-50 text-rose-700 border-rose-200",
      };
    }
    if (diffDays === 0) {
      return {
        label: "Due Today",
        color: "bg-amber-50 text-amber-700 border-amber-200",
      };
    }
    if (diffDays === 1) {
      return {
        label: "Due Tomorrow",
        color: "bg-emerald-50 text-emerald-700 border-emerald-200",
      };
    }
    return {
      label: `Due in ${diffDays} days`,
      color: "bg-slate-50 text-slate-700 border-slate-200",
    };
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

  const filteredHomework = homeworkList.filter((item) => {
    const matchesSearch =
      item.title?.toLowerCase().includes(search.toLowerCase()) ||
      item.subjectName?.toLowerCase().includes(search.toLowerCase()) ||
      item.description?.toLowerCase().includes(search.toLowerCase());
    const matchesClass = filterClass === "all" || item.class?._id === filterClass || item.class === filterClass;
    return matchesSearch && matchesClass;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
              <BookOpen size={18} />
            </span>
            <span className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
              Homework
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Homework & Class Tasks
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Assign tasks, homework, and study material to your students. Real-time sync with Student Portal.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs sm:text-sm font-semibold transition shadow-xs"
        >
          <Plus size={16} />
          <span>Assign Homework</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search homework by title or topic..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={filterClass}
            onChange={(e) => setFilterClass(e.target.value)}
            className="w-full sm:w-auto text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white"
          >
            <option value="all">All Classes</option>
            {classes.map((cls) => (
              <option key={cls._id} value={cls._id}>
                Class: {cls.name} {cls.section ? `(${cls.section})` : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Homework Cards List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white p-5 rounded-xl border border-slate-100 animate-pulse space-y-3">
              <div className="h-4 bg-slate-200 rounded w-1/3" />
              <div className="h-5 bg-slate-200 rounded w-3/4" />
              <div className="h-16 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : filteredHomework.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center mb-3">
            <BookOpen size={24} />
          </div>
          <h3 className="text-sm font-bold text-slate-800">No Homework Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            You haven't assigned any homework yet or no records match your filter. Click "Assign Homework" to post your first task.
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-medium hover:bg-slate-800 transition"
          >
            <Plus size={14} /> Assign Homework
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredHomework.map((item) => {
            const status = getDueStatus(item.dueDate);
            const className = item.class?.name
              ? `${item.class.name}${item.class.section ? ` - ${item.class.section}` : ""}`
              : "Assigned Class";

            return (
              <div
                key={item._id}
                className="bg-white rounded-xl border border-slate-200/90 shadow-2xs hover:shadow-md transition p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <Layers size={11} /> {className}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${status.color}`}
                    >
                      <Clock size={10} /> {status.label}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 line-clamp-2 mb-1">
                    {item.title}
                  </h3>

                  {item.subjectName && (
                    <div className="text-[11px] font-semibold text-slate-500 mb-2.5 flex items-center gap-1">
                      <FileText size={12} className="text-slate-400" />
                      <span>Subject: {item.subjectName}</span>
                    </div>
                  )}

                  <p className="text-xs text-slate-600 line-clamp-3 mb-3 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    {item.description}
                  </p>

                  {item.instructions && (
                    <p className="text-[11px] text-slate-500 mb-3 italic">
                      💡 Note: {item.instructions}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                  <div className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Calendar size={12} />
                    <span>Due: {new Date(item.dueDate).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {item.attachmentUrl && (
                      <a
                        href={item.attachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 text-slate-600 hover:text-emerald-600 hover:bg-slate-100 rounded-lg transition"
                        title="Open Attachment / Link"
                      >
                        <ExternalLink size={15} />
                      </a>
                    )}
                    <button
                      onClick={() => handleDelete(item._id, item.title)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      title="Delete Homework"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE HOMEWORK MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
                  <BookOpen size={18} />
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  Assign Homework to Class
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                    <option value="">Select Class...</option>
                    {classes.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name} {c.section ? `(${c.section})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Select Subject
                  </label>
                  <select
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white"
                  >
                    <option value="">Select Subject...</option>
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
                  Homework Title / Topic <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Chapter 3: Solve Exercises 3.1 & 3.2"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Due Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  required
                  min={new Date().toISOString().split("T")[0]}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Detailed Homework Description <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="Explain questions, page numbers, or topics to prepare..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  required
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Special Instructions (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Bring neat homework notebook on Monday."
                  value={form.instructions}
                  onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Attachment Link / Google Drive URL (Optional)
                </label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/... or worksheet link"
                  value={form.attachmentUrl}
                  onChange={(e) => setForm({ ...form, attachmentUrl: e.target.value })}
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
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition disabled:opacity-50"
                >
                  {submitting ? "Assigning..." : "Assign Homework"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
