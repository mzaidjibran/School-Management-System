import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  getParentLeaves,
  applyParentLeave,
} from "../../Api/Parent_Portal_Api.js";
import ChildSelectorBar, { getInitialChildId } from "./ChildSelectorBar.jsx";
import toast from "react-hot-toast";
import {
  CalendarOff,
  Plus,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  MessageSquare,
  X,
} from "lucide-react";

export default function ParentLeaves() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedChildId, setSelectedChildId] = useState(() =>
    getInitialChildId(searchParams, true),
  );
  const [children, setChildren] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    studentId: "",
    leaveType: "sick",
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0],
    reason: "",
  });

  useEffect(() => {
    loadLeaves(selectedChildId);
  }, [selectedChildId]);

  const loadLeaves = async (cid) => {
    try {
      setLoading(true);
      const res = await getParentLeaves(cid || "all");
      const childList = res?.children || [];
      setChildren(childList);
      setLeaves(res?.leaves || []);
      if (childList.length > 0 && !form.studentId) {
        const initialTarget = cid && cid !== "all" ? cid : childList[0].id;
        setForm((prev) => ({ ...prev, studentId: initialTarget }));
      }
    } catch (err) {
      toast.error(err.message || "Failed to load leave applications");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectChild = (cid) => {
    setSelectedChildId(cid);
    setSearchParams({ child: cid });
    if (cid !== "all") {
      setForm((prev) => ({ ...prev, studentId: cid }));
    }
  };

  const handleOpenModal = () => {
    const defaultChild =
      selectedChildId && selectedChildId !== "all"
        ? selectedChildId
        : children[0]?.id || "";
    setForm((prev) => ({ ...prev, studentId: prev.studentId || defaultChild }));
    setModalOpen(true);
  };

  const handleApply = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!form.studentId) {
      return toast.error("Please select a child.");
    }
    if (!form.startDate || !form.endDate || !form.reason.trim()) {
      return toast.error("Please fill all required fields.");
    }
    try {
      setSubmitting(true);
      const res = await applyParentLeave(form);
      toast.success(res.message || "Leave application submitted!");
      setModalOpen(false);
      setForm((prev) => ({
        ...prev,
        leaveType: "sick",
        startDate: new Date().toISOString().split("T")[0],
        endDate: new Date().toISOString().split("T")[0],
        reason: "",
      }));
      loadLeaves(selectedChildId);
    } catch (err) {
      toast.error(err.message || "Failed to submit leave");
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "approved":
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 size={12} /> Approved
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle size={12} /> Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
            <Clock size={12} /> Under Review
          </span>
        );
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
            Child Leave Requests
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Submit sick or urgent leave requests for your children directly to
            school administration
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs sm:text-sm font-semibold transition shadow-xs cursor-pointer shrink-0"
        >
          <Plus size={16} /> Apply Leave for Child
        </button>
      </div>

      <ChildSelectorBar
        childrenList={children}
        selectedChildId={selectedChildId}
        onSelectChild={handleSelectChild}
        allowAll
        allLabel="All Children"
      />

      {loading ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-24 bg-slate-200 rounded-2xl w-full" />
          <div className="h-24 bg-slate-200 rounded-2xl w-full" />
        </div>
      ) : leaves.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center text-xs text-slate-400">
          <CalendarOff className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          No leave requests submitted yet.
        </div>
      ) : (
        <div className="space-y-3">
          {leaves.map((l) => (
            <div
              key={l._id}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-sm text-slate-900">
                    {l.applicantName}
                  </span>
                  {l.className && (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {l.className}
                    </span>
                  )}
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 capitalize">
                    {l.leaveType} Leave
                  </span>
                </div>
                {getStatusBadge(l.status)}
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
                <span className="inline-flex items-center gap-1">
                  <Calendar size={13} />
                  {new Date(l.startDate).toLocaleDateString()} —{" "}
                  {new Date(l.endDate).toLocaleDateString()}
                </span>
                <span>·</span>
                <span>
                  {l.totalDays} Day{l.totalDays > 1 ? "s" : ""}
                </span>
              </div>

              <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                {l.reason}
              </p>

              {l.reviewerRemarks && (
                <div className="text-xs text-slate-700 bg-amber-50/70 border border-amber-100 p-2.5 rounded-xl flex items-start gap-2">
                  <MessageSquare
                    size={14}
                    className="text-amber-600 shrink-0 mt-0.5"
                  />
                  <span>
                    <strong>School Remarks:</strong> {l.reviewerRemarks}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Apply Leave Modal ── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="font-bold text-slate-900 text-base">
                Submit Child Leave Application
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleApply} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Select Child
                </label>
                <select
                  value={form.studentId}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, studentId: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-slate-900 bg-white"
                  required
                >
                  {children.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.className} - #{c.rollNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Leave Type
                </label>
                <select
                  value={form.leaveType}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, leaveType: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-slate-900 bg-white"
                >
                  <option value="sick">Sick / Medical Leave</option>
                  <option value="casual">Casual Leave</option>
                  <option value="emergency">Family Emergency</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    From Date
                  </label>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        startDate: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    To Date
                  </label>
                  <input
                    type="date"
                    value={form.endDate}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, endDate: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-slate-900"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Reason / Explanation
                </label>
                <textarea
                  rows={3}
                  value={form.reason}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, reason: e.target.value }))
                  }
                  placeholder="Write reason for absence..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-800 outline-none focus:border-slate-900 resize-none"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {submitting ? "Submitting..." : "Submit Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
