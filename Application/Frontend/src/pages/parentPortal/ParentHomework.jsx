import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { getParentHomework } from "../../Api/Parent_Portal_Api.js";
import ChildSelectorBar, { getInitialChildId } from "./ChildSelectorBar.jsx";
import {
  BookOpen,
  BookMarked,
  Calendar,
  ExternalLink,
  Search,
  User,
  AlertCircle,
  MessageSquare,
} from "lucide-react";

export default function ParentHomework() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedChildId, setSelectedChildId] = useState(() =>
    getInitialChildId(searchParams, false),
  );
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("homework");
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadData(selectedChildId);
  }, [selectedChildId]);

  const loadData = async (cid) => {
    try {
      setLoading(true);
      setError(null);
      const res = await getParentHomework(cid);
      setData(res);
      if (!cid && res?.child?.id) {
        setSelectedChildId(res.child.id);
      }
    } catch (err) {
      setError(err.message || "Failed to load homework & diary");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectChild = (cid) => {
    setSelectedChildId(cid);
    setSearchParams({ child: cid });
  };

  const getDueBadge = (dueDateStr) => {
    const due = new Date(dueDateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueZero = new Date(due);
    dueZero.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((dueZero - today) / (1000 * 60 * 60 * 24));
    if (diffDays < 0)
      return {
        label: "Past Due",
        cls: "bg-rose-50 text-rose-700 border-rose-200",
      };
    if (diffDays === 0)
      return {
        label: "Due Today",
        cls: "bg-amber-50 text-amber-700 border-amber-200",
      };
    if (diffDays === 1)
      return {
        label: "Due Tomorrow",
        cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
      };
    return {
      label: `Due in ${diffDays} days`,
      cls: "bg-emerald-50/70 text-emerald-800 border-emerald-200",
    };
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
        <h3 className="font-bold text-base mb-1">Homework Error</h3>
        <p className="text-xs text-red-600 mb-4">{error}</p>
        <button
          onClick={() => loadData(selectedChildId)}
          className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const { child, children, homework = [], diary = [] } = data;
  const q = search.toLowerCase().trim();

  const filteredHw = homework.filter(
    (h) =>
      !q ||
      h.title?.toLowerCase().includes(q) ||
      h.subjectName?.toLowerCase().includes(q) ||
      h.description?.toLowerCase().includes(q),
  );

  const filteredDiary = diary.filter(
    (d) =>
      !q ||
      d.topicsCovered?.toLowerCase().includes(q) ||
      d.subjectName?.toLowerCase().includes(q) ||
      d.classWorkNotes?.toLowerCase().includes(q) ||
      d.homeworkAssigned?.toLowerCase().includes(q),
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
          Homework &amp; Daily Class Diary
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Assigned tasks and teacher daily updates for{" "}
          <strong className="text-slate-700">{child.name}</strong> (
          {child.className}
          {child.section ? `-${child.section}` : ""})
        </p>
      </div>

      <ChildSelectorBar
        childrenList={children}
        selectedChildId={child.id}
        onSelectChild={handleSelectChild}
      />

      {/* ── Mode Switcher & Search ── */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-3 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setActiveTab("homework")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer ${
              activeTab === "homework"
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <BookOpen size={14} /> Homework ({homework.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("diary")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer ${
              activeTab === "diary"
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <BookMarked size={14} /> Teacher Diary ({diary.length})
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subject or topic..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs outline-none focus:border-slate-900 bg-slate-50/70"
          />
        </div>
      </div>

      {/* ── Content Area ── */}
      {activeTab === "homework" ? (
        filteredHw.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center text-xs text-slate-400">
            <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            No homework assignments found for {child.name}.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredHw.map((hw) => {
              const due = getDueBadge(hw.dueDate);
              return (
                <div
                  key={hw._id}
                  className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {hw.subjectName ||
                          hw.subject?.subject_name ||
                          "General"}
                      </span>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-1.5">
                        {hw.title}
                      </h3>
                    </div>
                    <span
                      className={`shrink-0 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${due.cls}`}
                    >
                      {due.label}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                    {hw.description}
                  </p>

                  {hw.instructions && (
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-[11px] text-slate-600">
                      <strong className="text-slate-700">Note:</strong>{" "}
                      {hw.instructions}
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <User size={12} />{" "}
                      {hw.teacherName || hw.teacher?.name || "Teacher"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={12} /> Due:{" "}
                      {new Date(hw.dueDate).toLocaleDateString()}
                    </span>
                  </div>

                  {hw.attachmentUrl && (
                    <a
                      href={hw.attachmentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      Open Attachment <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : filteredDiary.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center text-xs text-slate-400">
          <BookMarked className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          No daily diary entries posted yet for {child.className}.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredDiary.map((d) => (
            <div
              key={d._id}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {d.subjectName || d.subject?.subject_name || "Class Diary"}
                  </span>
                  <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                    <User size={12} />{" "}
                    {d.teacherName || d.teacher?.name || "Teacher"}
                  </span>
                </div>
                <span className="text-xs text-slate-400 flex items-center gap-1 font-medium">
                  <Calendar size={12} /> {new Date(d.date).toLocaleDateString()}
                </span>
              </div>

              <div className="text-sm font-bold text-slate-900">
                Topic: {d.topicsCovered}
              </div>

              {d.classWorkNotes && (
                <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <strong className="text-slate-700">Classwork:</strong>{" "}
                  {d.classWorkNotes}
                </p>
              )}

              {d.homeworkAssigned && (
                <p className="text-xs text-emerald-900 bg-emerald-50/60 p-3 rounded-xl border border-emerald-100">
                  <strong>Home Practice:</strong> {d.homeworkAssigned}
                </p>
              )}

              {d.disciplineRemarks && (
                <p className="text-xs text-amber-900 bg-amber-50/70 p-3 rounded-xl border border-amber-100 flex items-start gap-2">
                  <MessageSquare
                    size={14}
                    className="shrink-0 mt-0.5 text-amber-600"
                  />
                  <span>
                    <strong>Teacher Remarks:</strong> {d.disciplineRemarks}
                  </span>
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
