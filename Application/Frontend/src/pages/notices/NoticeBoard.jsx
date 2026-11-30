import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaSearch,
  FaEye,
  FaEdit,
  FaTrash,
  FaPrint,
  FaFilePdf,
  FaPlus,
  FaTimes,
  FaBullhorn,
  FaCheckCircle,
  FaClock,
  FaExclamationTriangle,
  FaCalendarAlt,
  FaUser,
} from "react-icons/fa";
import { getAllNotices, deleteNotice, updateNotice } from "../../Api/Notice_Api.js";
import toast from "react-hot-toast";
import { confirmToast } from "../../utils/toastHelpers.jsx";
import { useAuth } from "../auth/useAuth.js";
import { exportProfessionalPDF } from "../../utils/pdfHelper.js";

// ─── Helpers ──────────────────────────────────────────────────────
const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");

const formatDate = (d) =>
  d ? new Date(d).toISOString().split("T")[0] : "—";

// Backend uses lowercase enums — map to display labels
const PRIORITY_MAP = { urgent: "Urgent", important: "Important", normal: "Normal" };
const STATUS_MAP   = { draft: "Draft", published: "Active", expired: "Expired", archived: "Archived" };
const AUDIENCE_MAP = {
  all: "All Portals",
  students: "Student Portal",
  parents: "Parent Portal",
  teachers: "Teacher Portal",
  staff: "Staff & Teachers",
};

// ─── Badges ───────────────────────────────────────────────────────
const PriorityBadge = ({ priority }) => {
  const s = {
    Urgent:    "bg-rose-100 text-rose-700",
    Important: "bg-amber-100 text-amber-700",
    Normal:    "bg-blue-100 text-blue-700",
  };
  const label = PRIORITY_MAP[priority] || capitalize(priority);
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${s[label] || "bg-slate-100 text-slate-600"}`}>
      {label}
    </span>
  );
};

const StatusBadge = ({ status }) => {
  const label = STATUS_MAP[status] || capitalize(status);
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
      label === "Active" ? "bg-emerald-100 text-emerald-700" :
      label === "Draft"  ? "bg-slate-100 text-slate-500" :
      label === "Expired"? "bg-red-100 text-red-500" :
                           "bg-slate-100 text-slate-500"
    }`}>
      {label}
    </span>
  );
};

// ─── View Modal ───────────────────────────────────────────────────
const NoticeModal = ({ notice, onClose, onPrint }) => {
  if (!notice) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
      <div className="bg-white rounded-md shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-start px-6 py-4 border-b shrink-0">
          <div className="flex items-start gap-3 pr-4">
            <div className="w-8 h-8 bg-indigo-100 rounded-md flex items-center justify-center shrink-0 mt-0.5">
              <FaBullhorn className="text-indigo-600 text-sm" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800 leading-tight">{notice.title}</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {capitalize(notice.targetAudience)} · {formatDate(notice.publishDate)}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors shrink-0"
          >
            <FaTimes />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 mb-5">
            {[
              ["Priority", <PriorityBadge priority={notice.priority} />],
              ["Status",   <StatusBadge status={notice.status} />],
              ["Publish Date", formatDate(notice.publishDate)],
              ["Expiry Date",  formatDate(notice.expiryDate)],
              ["Author", notice.createdBy?.Name || notice.createdBy?.name || "—"],
              ["Views",  notice.views ?? 0],
            ].map(([label, val]) => (
              <div key={label}>
                <p className="text-xs text-slate-400 mb-0.5">{label}</p>
                <div className="text-sm font-medium text-slate-800">{val}</div>
              </div>
            ))}
          </div>
          <div className="border-t pt-4">
            <p className="text-xs text-slate-400 mb-1.5">Content</p>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {notice.content}
            </p>
          </div>
        </div>

        <div className="border-t px-6 py-3 flex justify-end gap-2 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm border border-slate-200 text-slate-600 rounded-md hover:bg-slate-50 transition-colors"
          >
            Close
          </button>
          <button
            onClick={() => { onPrint(notice); onClose(); }}
            className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors flex items-center gap-1.5"
          >
            <FaPrint className="text-xs" /> Print
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Main ─────────────────────────────────────────────────────────
export default function NoticeBoard() {
  const { schoolName } = useAuth();
  const navigate = useNavigate();
  const [notices, setNotices]             = useState([]);
  const [filtered, setFiltered]           = useState([]);
  const [loading, setLoading]             = useState(true);
  const [search, setSearch]               = useState("");
  const [audienceFilter, setAudienceFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [statusFilter, setStatusFilter]   = useState("");
  const [currentPage, setCurrentPage]     = useState(1);
  const [selectedNotice, setSelectedNotice] = useState(null);
  const itemsPerPage = 9;

  // ── Fetch ──────────────────────────────────────────────────────
  const fetchNotices = useCallback(async () => {
    const token = localStorage.getItem("accessToken") || localStorage.getItem("token");
    if (!token) return;

    setLoading(true);
    try {
      const res = await getAllNotices();
      const data = res.notices || [];
      setNotices(data);
      setFiltered(data);
    } catch (err) {
      toast.error("Notices load error: " + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchNotices(); }, [fetchNotices]);

  // ── Filters ────────────────────────────────────────────────────
  useEffect(() => {
    let r = notices;
    if (search)
      r = r.filter(
        (n) =>
          n.title.toLowerCase().includes(search.toLowerCase()) ||
          (n.content || "").toLowerCase().includes(search.toLowerCase())
      );
    if (audienceFilter) r = r.filter((n) => n.targetAudience === audienceFilter);
    if (priorityFilter) r = r.filter((n) => n.priority === priorityFilter);
    if (statusFilter)   r = r.filter((n) => n.status === statusFilter);
    setFiltered(r);
    setCurrentPage(1);
  }, [search, audienceFilter, priorityFilter, statusFilter, notices]);

  // ── Pagination ─────────────────────────────────────────────────
  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginatedNotices = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // ── Delete ─────────────────────────────────────────────────────
  const handleDelete = (notice) => {
    confirmToast(
      `Delete "${notice.title}"? This action cannot be undone.`,
      async () => {
        try {
          await deleteNotice(notice._id);
          toast.success("Notice deleted.");
          fetchNotices();
        } catch (err) {
          toast.error("Delete error: " + err.message);
        }
      },
      { confirmText: "Delete", confirmClass: "bg-rose-600 hover:bg-rose-700 shadow-rose-600/10 text-white" }
    );
  };

  // ── Quick Publish Draft ────────────────────────────────────────
  const handlePublish = async (notice) => {
    try {
      await updateNotice(notice._id, { status: "published" });
      toast.success(`"${notice.title}" is now live!`);
      fetchNotices();
    } catch (err) {
      toast.error("Publish error: " + err.message);
    }
  };

  // ── Print ──────────────────────────────────────────────────────
  const handlePrint = (notice) => {
    const w = window.open("", "_blank");
    w.document.write(`<html><head><title>${notice.title}</title>
      <style>body{font-family:Arial;padding:40px;line-height:1.6;max-width:700px;margin:auto}</style>
      </head><body>
      <h1 style="color:#1e293b">${notice.title}</h1>
      <p><strong>Priority:</strong> ${capitalize(notice.priority)} &nbsp;|&nbsp;
         <strong>Status:</strong> ${capitalize(notice.status)}</p>
      <p><strong>Publish Date:</strong> ${formatDate(notice.publishDate)} &nbsp;|&nbsp;
         <strong>Expiry:</strong> ${formatDate(notice.expiryDate)} &nbsp;|&nbsp;
         <strong>Author:</strong> ${notice.createdBy?.Name || notice.createdBy?.name || "—"}</p>
      <div style="margin:24px 0;border-top:1px solid #e2e8f0;padding-top:20px">${notice.content}</div>
      <p style="margin-top:24px;font-size:11px;text-align:center;color:#94a3b8">
        Generated: ${new Date().toLocaleDateString()}</p>
      </body></html>`);
    w.document.close();
    w.print();
  };

  // ── Export PDF ─────────────────────────────────────────────────
  const exportPDF = () => {
    exportProfessionalPDF({
      title: "Official Announcements & Circular Notice Directory",
      schoolName,
      columns: ["#", "Notice Title", "Priority", "Status", "Publish Date", "Author / Issuer"],
      data: filtered.map((n, i) => [
        i + 1,
        n.title,
        capitalize(n.priority),
        capitalize(n.status),
        formatDate(n.publishDate),
        n.createdBy?.Name || n.createdBy?.name || "Administration",
      ]),
      fileName: "Notice_Board_Circulars.pdf",
      stats: [
        { label: "Total Circulars", value: filtered.length },
        { label: "Active", value: filtered.filter((n) => n.status === "published" || n.status === "active").length },
        { label: "Urgent", value: filtered.filter((n) => n.priority === "urgent").length },
      ],
    });
  };

  const inputCls =
    "h-8 text-xs border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300 w-full";

  const priorityBorder = {
    normal:    "border-l-blue-400",
    important: "border-l-amber-400",
    urgent:    "border-l-rose-500",
  };

  const statCards = [
    {
      label: "Total Notices",
      value: notices.length,
      icon: <FaBullhorn className="text-indigo-600" />,
      bg: "bg-indigo-50", text: "text-indigo-700",
    },
    {
      label: "Active Notices",
      value: notices.filter((n) => n.status === "published").length,
      icon: <FaCheckCircle className="text-emerald-600" />,
      bg: "bg-emerald-50", text: "text-emerald-700",
    },
    {
      label: "Draft / Expired",
      value: notices.filter((n) => n.status === "draft" || n.status === "expired").length,
      icon: <FaClock className="text-slate-500" />,
      bg: "bg-slate-100", text: "text-slate-700",
    },
    {
      label: "Important / Urgent",
      value: notices.filter((n) => n.priority === "important" || n.priority === "urgent").length,
      icon: <FaExclamationTriangle className="text-amber-500" />,
      bg: "bg-amber-50", text: "text-amber-700",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-3">
        {/* Breadcrumb */}
        <nav className="flex mb-5 text-sm text-slate-500">
          <span className="hover:text-indigo-600 cursor-pointer" onClick={() => navigate("/")}>
            Dashboard
          </span>
          <span className="mx-2">/</span>
          <span className="text-indigo-600 font-medium">Notice Board</span>
        </nav>

        {/* Header */}
        <div className="flex flex-wrap justify-between items-start gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Notice Board</h1>
            <p className="text-slate-500 text-sm mt-0.5">School announcements and notices</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={exportPDF}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors"
            >
              <FaFilePdf className="text-rose-500" /> Export PDF
            </button>
            <button
              onClick={() => navigate("/notices/create")}
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
            >
              <FaPlus className="text-xs" /> Create Notice
            </button>
          </div>
        </div>

        {/* Stats Strip */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden mb-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
            <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
              <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
                <svg className="w-4 h-4 text-slate-500 stroke-[1.75]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
                </svg>
                <span>Total Notices</span>
              </div>
              <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
                {notices.length}
              </div>
              <div className="text-xs font-normal text-slate-500">
                School bulletins
              </div>
            </div>

            <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
              <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
                <svg className="w-4 h-4 text-slate-500 stroke-[1.75]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Active Notices</span>
              </div>
              <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
                {notices.filter((n) => n.status === "published").length}
              </div>
              <div className="text-xs font-semibold text-emerald-600">
                Live on notice board
              </div>
            </div>

            <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
              <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
                <svg className="w-4 h-4 text-slate-500 stroke-[1.75]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Draft / Expired</span>
              </div>
              <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
                {notices.filter((n) => n.status === "draft" || n.status === "expired").length}
              </div>
              <div className="text-xs font-normal text-slate-500">
                Inactive or archived
              </div>
            </div>

            <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
              <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
                <svg className="w-4 h-4 text-slate-500 stroke-[1.75]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span>High Priority</span>
              </div>
              <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
                {notices.filter((n) => n.priority === "important" || n.priority === "urgent").length}
              </div>
              <div className="text-xs font-semibold text-amber-600">
                Urgent attention
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-md shadow-sm border border-slate-100 px-4 py-3">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center">
            <div className="relative col-span-2 sm:col-span-1">
              <FaSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
              <input
                type="text"
                placeholder="Search notices…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`${inputCls} pl-7 pr-2.5`}
              />
            </div>
            <select
              value={audienceFilter}
              onChange={(e) => setAudienceFilter(e.target.value)}
              className={`${inputCls} px-2.5`}
            >
              <option value="">All Audiences</option>
              <option value="all">All Portals</option>
              <option value="students">Student Portal</option>
              <option value="parents">Parent Portal</option>
              <option value="teachers">Teacher Portal</option>
              <option value="staff">Staff &amp; Teachers</option>
            </select>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className={`${inputCls} px-2.5`}
            >
              <option value="">All Priorities</option>
              <option value="normal">Normal</option>
              <option value="important">Important</option>
              <option value="urgent">Urgent</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={`${inputCls} px-2.5`}
            >
              <option value="">All Status</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="expired">Expired</option>
              <option value="archived">Archived</option>
            </select>
            <button
              onClick={() => { setSearch(""); setAudienceFilter(""); setPriorityFilter(""); setStatusFilter(""); }}
              className="h-8 px-3 text-xs border border-slate-200 rounded-md text-slate-500 hover:bg-slate-50 transition-colors col-span-2 sm:col-span-1"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array(6).fill(0).map((_, i) => (
              <div key={i} className="bg-white rounded-md h-44 animate-pulse border border-slate-100" />
            ))}
          </div>
        ) : paginatedNotices.length === 0 ? (
          <div className="bg-white rounded-md border border-slate-100 py-16 text-center">
            <FaBullhorn className="text-slate-300 text-4xl mx-auto mb-3" />
            <p className="text-slate-400 text-sm">No notices found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginatedNotices.map((notice) => (
              <div
                key={notice._id}
                className={`bg-white rounded-md shadow-sm border border-slate-100 border-l-4 ${
                  priorityBorder[notice.priority] || "border-l-slate-300"
                } p-4 hover:shadow-md transition-shadow flex flex-col`}
              >
                <div className="flex justify-between items-start gap-2 mb-2">
                  <h3 className="font-semibold text-slate-800 text-sm leading-snug flex-1">
                    {notice.title}
                  </h3>
                  <PriorityBadge priority={notice.priority} />
                </div>

                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-medium text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                    {AUDIENCE_MAP[notice.targetAudience] || capitalize(notice.targetAudience)}
                  </span>
                  <StatusBadge status={notice.status} />
                </div>

                <p className="text-xs text-slate-500 leading-relaxed mb-3 flex-1 line-clamp-2">
                  {notice.content}
                </p>

                <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                  <span className="flex items-center gap-1"><FaCalendarAlt className="text-slate-400 text-[11px]" /> {formatDate(notice.publishDate)}</span>
                  <span className="flex items-center gap-1"><FaUser className="text-slate-400 text-[11px]" /> {notice.createdBy?.Name || notice.createdBy?.name || "—"}</span>
                </div>

                <div className="flex items-center gap-1 pt-2.5 border-t border-slate-100">
                  <button
                    onClick={() => setSelectedNotice(notice)}
                    title="View"
                    className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
                  >
                    <FaEye className="text-sm" />
                  </button>
                  <button
                    onClick={() => navigate(`/notices/edit/${notice._id}`)}
                    title="Edit"
                    className="p-1.5 text-amber-500 hover:bg-amber-50 rounded-md transition-colors"
                  >
                    <FaEdit className="text-sm" />
                  </button>
                  <button
                    onClick={() => handleDelete(notice)}
                    title="Delete"
                    className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-md transition-colors"
                  >
                    <FaTrash className="text-sm" />
                  </button>
                  <button
                    onClick={() => handlePrint(notice)}
                    title="Print"
                    className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-md transition-colors"
                  >
                    <FaPrint className="text-sm" />
                  </button>
                  {notice.status === "draft" && (
                    <button
                      onClick={() => handlePublish(notice)}
                      title="Publish Notice Now"
                      className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-emerald-600 text-white rounded-md hover:bg-emerald-700 transition-colors"
                    >
                      <FaCheckCircle className="text-[11px]" /> Publish
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="flex justify-center items-center gap-1.5 mt-7">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="px-3 py-1 text-xs border border-slate-200 rounded-md disabled:opacity-40 hover:bg-slate-50 transition-colors"
            >
              Prev
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setCurrentPage(p)}
                className={`w-7 h-7 text-xs rounded-md transition-colors ${
                  p === currentPage
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-200 hover:bg-slate-50"
                }`}
              >
                {p}
              </button>
            ))}
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="px-3 py-1 text-xs border border-slate-200 rounded-md disabled:opacity-40 hover:bg-slate-50 transition-colors"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* View Modal */}
      <NoticeModal
        notice={selectedNotice}
        onClose={() => setSelectedNotice(null)}
        onPrint={handlePrint}
      />

    </div>
  );
}