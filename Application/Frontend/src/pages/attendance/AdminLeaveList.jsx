import { useState, useEffect } from "react";
import { getAllLeavesAdmin, reviewLeaveStatus } from "../../Api/Leave_Api.js";
import toast from "react-hot-toast";
import { confirmToast } from "../../utils/toastHelpers.jsx";
import {
  CalendarOff,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  User,
  GraduationCap,
  Briefcase,
  Calendar,
  MessageSquare,
  Check,
  X,
} from "lucide-react";

export default function AdminLeaveList() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [actionType, setActionType] = useState("approved"); // "approved" | "rejected"
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadLeaves = async () => {
    try {
      setLoading(true);
      const res = await getAllLeavesAdmin({
        status: statusFilter,
        type: typeFilter,
      });
      setLeaves(res || []);
    } catch (err) {
      toast.error("Failed to load leave applications: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaves();
  }, [statusFilter, typeFilter]);

  const openReviewModal = (leave, action) => {
    setSelectedLeave(leave);
    setActionType(action);
    setRemarks(action === "approved" ? "Approved by Principal Office." : "Leave cannot be approved due to academic schedule.");
    setReviewModalOpen(true);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedLeave) return;

    try {
      setSubmitting(true);
      await reviewLeaveStatus(selectedLeave._id, {
        status: actionType,
        remarks,
      });
      toast.success(`Leave request ${actionType}!`);
      setReviewModalOpen(false);
      setSelectedLeave(null);
      loadLeaves();
    } catch (err) {
      toast.error(err.message || "Failed to update leave status");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredLeaves = leaves.filter((l) => {
    return (
      l.applicantName?.toLowerCase().includes(search.toLowerCase()) ||
      l.reason?.toLowerCase().includes(search.toLowerCase()) ||
      l.className?.toLowerCase().includes(search.toLowerCase())
    );
  });

  const pendingCount = leaves.filter((l) => l.status === "pending").length;

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100">
              <CalendarOff size={18} />
            </span>
            <span className="text-xs font-semibold tracking-wider text-indigo-700 uppercase">
              Leave Applications
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Student & Teacher Leave Requests
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Review and decide leave applications from teachers, students, and school staff.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-slate-50 px-4 py-2 rounded-xl text-center border border-slate-200">
            <div className="text-xl font-bold text-amber-600">{pendingCount}</div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
              Pending Decisions
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs flex flex-col lg:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search applicant or reason..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white"
          >
            <option value="all">All Roles</option>
            <option value="teacher">Teachers</option>
            <option value="student">Students</option>
          </select>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Total Requests: <strong className="text-slate-900">{filteredLeaves.length}</strong>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white p-5 rounded-xl border border-slate-100 animate-pulse space-y-3">
              <div className="h-4 bg-slate-200 rounded w-1/4" />
              <div className="h-4 bg-slate-100 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : filteredLeaves.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center shadow-2xs">
          <CalendarOff size={32} className="text-slate-300 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-800">No Leave Requests Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            No applications match your selected status or search filter.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredLeaves.map((item) => {
            const isPending = item.status === "pending";

            return (
              <div
                key={item._id}
                className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                        item.applicantType === "teacher"
                          ? "bg-blue-50 text-blue-700 border border-blue-200"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      }`}
                    >
                      {item.applicantType === "teacher" ? <Briefcase size={10} /> : <GraduationCap size={10} />}
                      {item.applicantType}
                    </span>

                    <h3 className="text-sm font-bold text-slate-900">
                      {item.applicantName}
                    </h3>

                    {item.className && (
                      <span className="text-xs text-slate-500 font-medium">
                        ({item.className})
                      </span>
                    )}

                    <span className="text-xs text-slate-400">•</span>
                    <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                      {item.leaveType} leave ({item.totalDays} days)
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="flex items-center gap-1.5">
                      <Calendar size={13} className="text-slate-400" />
                      <span>
                        {new Date(item.startDate).toLocaleDateString("en-PK", { day: "numeric", month: "short" })}
                        {" — "}
                        {new Date(item.endDate).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                    </span>
                    {item.createdAt && (
                      <span className="text-[11px] text-slate-400">
                        Applied: {new Date(item.createdAt).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    <span className="font-semibold text-slate-900">Reason:</span> {item.reason}
                  </div>

                  {item.reviewerRemarks && (
                    <div className="text-[11px] text-slate-500 italic flex items-center gap-1">
                      <MessageSquare size={12} className="text-slate-400" />
                      <span>Decision Note: {item.reviewerRemarks}</span>
                    </div>
                  )}
                </div>

                <div className="flex md:flex-col items-center md:items-end justify-between gap-2 shrink-0">
                  <div>
                    {item.status === "approved" && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 size={13} /> Approved
                      </span>
                    )}
                    {item.status === "rejected" && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                        <XCircle size={13} /> Rejected
                      </span>
                    )}
                    {item.status === "pending" && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                        <Clock size={13} /> Pending
                      </span>
                    )}
                  </div>

                  {isPending && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openReviewModal(item, "approved")}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition shadow-2xs"
                      >
                        <Check size={13} /> Approve
                      </button>
                      <button
                        onClick={() => openReviewModal(item, "rejected")}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition shadow-2xs"
                      >
                        <X size={13} /> Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* REVIEW MODAL */}
      {reviewModalOpen && selectedLeave && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base font-bold text-slate-900">
                Confirm Leave Decision
              </h3>
              <button
                onClick={() => setReviewModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1">
                <div>
                  <span className="text-slate-500">Applicant:</span>{" "}
                  <strong>{selectedLeave.applicantName}</strong> ({selectedLeave.applicantType})
                </div>
                <div>
                  <span className="text-slate-500">Duration:</span>{" "}
                  <strong>{selectedLeave.totalDays} days</strong>
                </div>
                <div>
                  <span className="text-slate-500">Reason:</span>{" "}
                  <span className="text-slate-800">{selectedLeave.reason}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Selected Action
                </label>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-bold px-3 py-1.5 rounded-lg uppercase tracking-wider ${
                      actionType === "approved"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    Mark as {actionType}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Official Decision Remarks / Notes
                </label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`px-5 py-2 text-white text-xs font-bold rounded-lg transition disabled:opacity-50 ${
                    actionType === "approved"
                      ? "bg-emerald-600 hover:bg-emerald-500"
                      : "bg-rose-600 hover:bg-rose-500"
                  }`}
                >
                  {submitting ? "Saving..." : `Confirm ${actionType}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
