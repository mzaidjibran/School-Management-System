import { useState, useEffect } from "react";
import { applyLeave, getMyLeaves } from "../../Api/Leave_Api.js";
import toast from "react-hot-toast";
import {
  CalendarOff,
  Plus,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  MessageSquare,
  X,
} from "lucide-react";

export default function StudentLeaves() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    leaveType: "sick",
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0],
    reason: "",
  });

  const loadLeaves = async () => {
    try {
      setLoading(true);
      const res = await getMyLeaves();
      setLeaves(res || []);
    } catch (err) {
      toast.error("Failed to load leave records: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaves();
  }, []);

  const handleApply = async (e) => {
    e.preventDefault();
    if (!form.startDate || !form.endDate || !form.reason.trim()) {
      toast.error("Please fill all required fields.");
      return;
    }

    try {
      setSubmitting(true);
      await applyLeave(form);
      toast.success("Leave application submitted for school approval!");
      setModalOpen(false);
      setForm({
        leaveType: "sick",
        startDate: new Date().toISOString().split("T")[0],
        endDate: new Date().toISOString().split("T")[0],
        reason: "",
      });
      loadLeaves();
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
            <CheckCircle2 size={12} /> Approved by School
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle size={12} /> Not Approved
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
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
              <CalendarOff size={18} />
            </span>
            <span className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
              Student Attendance
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Leave Applications
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Submit sick or urgent leave applications directly to school administration without paperwork.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs sm:text-sm font-semibold transition shadow-xs"
        >
          <Plus size={16} />
          <span>Apply for Leave</span>
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white p-5 rounded-xl border border-slate-100 animate-pulse space-y-2">
              <div className="h-4 bg-slate-200 rounded w-1/4" />
              <div className="h-4 bg-slate-100 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : leaves.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center shadow-2xs">
          <CalendarOff size={32} className="text-slate-300 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-800">No Leave Requests</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            You haven't applied for any leave. Click "Apply for Leave" if you need to take days off.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {leaves.map((item) => (
            <div
              key={item._id}
              className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full">
                    {item.leaveType} Leave
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    Duration: <strong className="text-slate-800">{item.totalDays} day(s)</strong>
                  </span>
                </div>

                <div>{getStatusBadge(item.status)}</div>
              </div>

              <div className="mt-3 text-xs space-y-2">
                <div className="flex items-center gap-2 text-slate-600">
                  <Calendar size={13} className="text-slate-400" />
                  <span>
                    <strong>From:</strong>{" "}
                    {new Date(item.startDate).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}
                    {"  "}—{"  "}
                    <strong>To:</strong>{" "}
                    {new Date(item.endDate).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}
                  </span>
                </div>

                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100/80 text-slate-700">
                  <span className="font-bold text-slate-900 block mb-0.5">Reason:</span>
                  {item.reason}
                </div>

                {item.reviewerRemarks && (
                  <div className="bg-blue-50/50 p-2.5 rounded-lg border border-blue-100 text-blue-900 flex items-start gap-1.5">
                    <MessageSquare size={13} className="text-blue-500 shrink-0 mt-0.5" />
                    <span><strong>School Feedback:</strong> {item.reviewerRemarks}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* APPLY MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
                  <CalendarOff size={18} />
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  Submit Leave Request
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleApply} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Type of Leave
                </label>
                <select
                  value={form.leaveType}
                  onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white"
                >
                  <option value="sick">Sick / Medical</option>
                  <option value="emergency">Family Urgent Work</option>
                  <option value="casual">Out of City / Travel</option>
                  <option value="other">Other Reason</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Start Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    required
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    End Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    required
                    min={form.startDate}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Reason for Leave <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="State the reason for missing school..."
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  required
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
                  {submitting ? "Submitting..." : "Send to School"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
