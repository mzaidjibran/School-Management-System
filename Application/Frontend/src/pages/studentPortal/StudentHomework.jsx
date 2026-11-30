import { useState, useEffect } from "react";
import { getStudentHomework } from "../../Api/Homework_Api.js";
import toast from "react-hot-toast";
import {
  BookOpen,
  Calendar,
  Clock,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  FileText,
  User,
  Sparkles,
  Layers,
  Search,
} from "lucide-react";

export default function StudentHomework() {
  const [homeworkList, setHomeworkList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState("all"); // "all" | "active" | "dueToday" | "past"
  const [search, setSearch] = useState("");

  const loadHomework = async () => {
    try {
      setLoading(true);
      const res = await getStudentHomework();
      setHomeworkList(res || []);
    } catch (err) {
      toast.error("Failed to load homework: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHomework();
  }, []);

  // Helper for due date calculation
  const getDueStatus = (dueDateStr) => {
    const due = new Date(dueDateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueZero = new Date(due);
    dueZero.setHours(0, 0, 0, 0);

    const diffDays = Math.ceil((dueZero - today) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        key: "past",
        label: "Past Due",
        color: "bg-rose-50 text-rose-700 border-rose-200",
      };
    }
    if (diffDays === 0) {
      return {
        key: "dueToday",
        label: "Due Today",
        color: "bg-amber-50 text-amber-700 border-amber-200",
      };
    }
    if (diffDays === 1) {
      return {
        key: "active",
        label: "Due Tomorrow",
        color: "bg-emerald-50 text-emerald-700 border-emerald-200",
      };
    }
    return {
      key: "active",
      label: `Due in ${diffDays} days`,
      color: "bg-emerald-50/70 text-emerald-800 border-emerald-200",
    };
  };

  const filteredHomework = homeworkList.filter((item) => {
    const status = getDueStatus(item.dueDate);
    const matchesTab =
      filterTab === "all" ||
      (filterTab === "active" && status.key === "active") ||
      (filterTab === "dueToday" && status.key === "dueToday") ||
      (filterTab === "past" && status.key === "past");

    const matchesSearch =
      item.title?.toLowerCase().includes(search.toLowerCase()) ||
      item.subjectName?.toLowerCase().includes(search.toLowerCase()) ||
      item.description?.toLowerCase().includes(search.toLowerCase());

    return matchesTab && matchesSearch;
  });

  const dueTodayCount = homeworkList.filter((h) => getDueStatus(h.dueDate).key === "dueToday").length;
  const activeCount = homeworkList.filter((h) => getDueStatus(h.dueDate).key === "active").length;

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
              Student Portal
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            My Homework & Tasks
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Check daily assignments, homework due dates, and study materials posted by your teachers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-slate-50 px-3.5 py-2 rounded-xl text-center border border-slate-200">
            <div className="text-lg font-bold text-amber-600">{dueTodayCount}</div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Due Today</div>
          </div>
          <div className="bg-slate-50 px-3.5 py-2 rounded-xl text-center border border-slate-200">
            <div className="text-lg font-bold text-emerald-600">{activeCount}</div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Upcoming</div>
          </div>
        </div>
      </div>

      {/* Tabs & Search Filter */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto scrollbar-none pb-1 sm:pb-0">
          {[
            { id: "all", label: "All Tasks", count: homeworkList.length },
            { id: "active", label: "Upcoming", count: activeCount },
            { id: "dueToday", label: "Due Today", count: dueTodayCount },
            { id: "past", label: "Past Due", count: homeworkList.filter((h) => getDueStatus(h.dueDate).key === "past").length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                filterTab === tab.id
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${filterTab === tab.id ? "bg-slate-700 text-white" : "bg-slate-100 text-slate-600"}`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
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
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center mb-3">
            <CheckCircle2 size={24} />
          </div>
          <h3 className="text-sm font-bold text-slate-800">You're All Caught Up!</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            No homework matches your selected filter. Enjoy your study time!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredHomework.map((item) => {
            const status = getDueStatus(item.dueDate);

            return (
              <div
                key={item._id}
                className="bg-white rounded-xl border border-slate-200/90 shadow-2xs hover:shadow-md transition p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    {item.subjectName ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                        <FileText size={11} /> {item.subjectName}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        <BookOpen size={11} /> General
                      </span>
                    )}

                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${status.color}`}
                    >
                      <Clock size={10} /> {status.label}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 line-clamp-2 mb-2">
                    {item.title}
                  </h3>

                  <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100 mb-3 whitespace-pre-line leading-relaxed">
                    {item.description}
                  </div>

                  {item.instructions && (
                    <div className="text-[11px] text-amber-800 bg-amber-50/70 p-2 rounded-md border border-amber-200/60 mb-3 flex items-start gap-1.5">
                      <Sparkles size={12} className="text-amber-600 shrink-0 mt-0.5" />
                      <span>{item.instructions}</span>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="text-[10px] text-slate-400">Assigned by:</div>
                    <div className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
                      <User size={11} className="text-slate-400" />
                      <span>{item.teacherName || "Teacher"}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="text-right">
                      <div className="text-[10px] text-slate-400">Submission Due:</div>
                      <div className="text-[11px] font-bold text-slate-800">
                        {new Date(item.dueDate).toLocaleDateString("en-PK", {
                          day: "numeric",
                          month: "short",
                        })}
                      </div>
                    </div>

                    {item.attachmentUrl && (
                      <a
                        href={item.attachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[11px] font-semibold transition"
                      >
                        <ExternalLink size={11} /> Open
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
