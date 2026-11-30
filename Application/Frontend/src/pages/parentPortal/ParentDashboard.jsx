import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getParentOverview } from "../../Api/Parent_Portal_Api.js";
import { resolveMediaUrl } from "./ChildSelectorBar.jsx";
import {
  Users,
  CalendarCheck,
  BookOpen,
  FileSpreadsheet,
  Receipt,
  Megaphone,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock,
  CalendarOff,
  ArrowRight,
  Phone,
  ShieldCheck,
  User,
  TrendingUp,
} from "lucide-react";

const TODAY_BADGES = {
  present: {
    label: "Present Today",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
  absent: {
    label: "Absent Today",
    classes: "bg-rose-50 text-rose-700 border-rose-200",
    icon: XCircle,
  },
  late: {
    label: "Late Today",
    classes: "bg-amber-50 text-amber-700 border-amber-200",
    icon: Clock,
  },
  leave: {
    label: "On Leave Today",
    classes: "bg-sky-50 text-sky-700 border-sky-200",
    icon: CalendarOff,
  },
  unmarked: {
    label: "Not Marked Yet",
    classes: "bg-slate-100 text-slate-600 border-slate-200",
    icon: Clock,
  },
};

export default function ParentDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadOverview();
  }, []);

  const loadOverview = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getParentOverview();
      setData(res);
    } catch (err) {
      setError(err.message || "Failed to load family dashboard");
    } finally {
      setLoading(false);
    }
  };

  const openChildSection = (childId, path) => {
    sessionStorage.setItem("parentSelectedChildId", String(childId));
    navigate(`${path}?child=${encodeURIComponent(childId)}`);
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-36 bg-slate-200 rounded-2xl w-full" />
        <div className="h-24 bg-slate-200 rounded-xl w-full" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-52 bg-slate-200 rounded-2xl" />
          <div className="h-52 bg-slate-200 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-2xl text-center my-6">
        <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-2" />
        <h3 className="font-bold text-base mb-1">
          Could Not Load Parent Dashboard
        </h3>
        <p className="text-xs text-red-600 mb-4">{error}</p>
        <button
          onClick={loadOverview}
          className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 transition cursor-pointer"
        >
          Try Again
        </button>
      </div>
    );
  }

  const { parent, children, aggregateStats, recentFees, notices } = data;
  const schoolLogoUrl = resolveMediaUrl(parent.schoolLogo);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl text-slate-900 p-5 sm:p-6 shadow-2xs border border-slate-200/90">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-slate-50 border-2 border-indigo-200 overflow-hidden shrink-0 flex items-center justify-center shadow-xs">
              {schoolLogoUrl ? (
                <img
                  src={schoolLogoUrl}
                  alt={parent.schoolName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-extrabold text-xl text-indigo-700">
                  {(parent.name || "P").charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  <ShieldCheck size={11} /> Verified Guardian
                </span>
                {parent.familyCodes?.length > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                    Family: {parent.familyCodes.join(", ")}
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 truncate">
                {parent.name}
              </h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-1 font-medium">
                <span>{parent.schoolName}</span>
                {parent.phone && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Phone size={11} /> {parent.phone}
                    </span>
                  </>
                )}
                {parent.cnic && (
                  <>
                    <span>·</span>
                    <span>CNIC: {parent.cnic}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/parent-portal/leaves"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition"
            >
              <CalendarOff size={13} /> Apply Leave
            </Link>
            <Link
              to="/parent-portal/profile"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition shadow-xs"
            >
              <User size={13} /> Account
            </Link>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <Users size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Enrolled Children</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {aggregateStats.totalChildren}
            </div>
            <div className="text-xs font-semibold text-indigo-600">
              Active in {parent.schoolName}
            </div>
          </div>

          <Link
            to="/parent-portal/fees"
            className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors block"
          >
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <Receipt size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Combined Pending Dues</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {aggregateStats.combinedPendingFee === 0
                ? "All Clear"
                : `Rs. ${aggregateStats.combinedPendingFee.toLocaleString()}`}
            </div>
            <div
              className={`text-xs font-semibold ${
                aggregateStats.combinedPendingFee === 0
                  ? "text-emerald-600"
                  : "text-amber-600"
              }`}
            >
              {aggregateStats.combinedPendingFee === 0
                ? "All family dues paid"
                : `${aggregateStats.pendingInvoicesCount} pending challan(s)`}
            </div>
          </Link>

          <Link
            to="/parent-portal/attendance"
            className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors block"
          >
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <CalendarCheck
                size={15}
                className="text-slate-500 stroke-[1.75]"
              />
              <span>Family Attendance Avg</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {aggregateStats.combinedAttendanceRate}%
            </div>
            <div className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
              <TrendingUp size={12} /> Overall school presence
            </div>
          </Link>

          <Link
            to="/parent-portal/homework"
            className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors block"
          >
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <BookOpen size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Active Homework</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {aggregateStats.activeHomeworkCount}
            </div>
            <div className="text-xs font-normal text-slate-500">
              Upcoming tasks across classes
            </div>
          </Link>
        </div>
      </div>

      {/* ── Multi-Child Cards Grid ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              My Children ({children.length})
            </h3>
            <p className="text-xs text-slate-500">
              Tap any child module below to inspect attendance, diary, exams, or
              fee challans
            </p>
          </div>
        </div>

        <div
          className={`grid grid-cols-1 ${
            children.length === 1 ? "lg:grid-cols-1" : "md:grid-cols-2"
          } gap-4`}
        >
          {children.map((child) => {
            const photo = resolveMediaUrl(child.profileImage);
            const badge =
              TODAY_BADGES[child.attendance?.todayStatus] ||
              TODAY_BADGES.unmarked;
            const BadgeIcon = badge.icon;

            return (
              <div
                key={child.id}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:shadow-sm transition-shadow flex flex-col justify-between gap-4"
              >
                {/* Child Identity Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-14 h-14 rounded-full bg-slate-100 border-2 border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                      {photo ? (
                        <img
                          src={photo}
                          alt={child.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="font-bold text-lg text-slate-700">
                          {(child.firstName || child.name || "S")
                            .charAt(0)
                            .toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-base font-extrabold text-slate-900 truncate">
                        {child.name}
                      </h4>
                      <div className="text-xs text-slate-500 font-medium flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                        <span>
                          Class{" "}
                          <strong className="text-slate-800">
                            {child.className}
                            {child.section ? ` (${child.section})` : ""}
                          </strong>
                        </span>
                        <span>·</span>
                        <span>Roll #{child.rollNumber}</span>
                        {child.branchName && (
                          <>
                            <span>·</span>
                            <span>{child.branchName}</span>
                          </>
                        )}
                      </div>
                      {child.siblingDiscountPercent > 0 && (
                        <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {child.siblingDiscountPercent}% Sibling Discount
                        </span>
                      )}
                    </div>
                  </div>

                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${badge.classes}`}
                  >
                    <BadgeIcon size={12} />
                    <span>{badge.label}</span>
                  </span>
                </div>

                {/* Child Mini Metrics */}
                <div className="grid grid-cols-3 gap-2.5 bg-slate-50/80 rounded-xl p-3 border border-slate-100">
                  <div>
                    <div className="text-[11px] font-medium text-slate-500">
                      Attendance
                    </div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">
                      {child.attendance?.percentage ?? 100}%
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {child.attendance?.presentDays || 0}/
                      {child.attendance?.totalDays || 0} days
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-slate-500">
                      Exam Avg
                    </div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">
                      {child.exams?.averageScore > 0
                        ? `${child.exams.averageScore}%`
                        : "—"}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {child.exams?.totalExams || 0} exam(s)
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-slate-500">
                      Pending Fee
                    </div>
                    <div
                      className={`text-base font-bold mt-0.5 ${
                        child.fees?.pendingBalance > 0
                          ? "text-amber-600"
                          : "text-emerald-600"
                      }`}
                    >
                      {child.fees?.pendingBalance > 0
                        ? `Rs. ${child.fees.pendingBalance.toLocaleString()}`
                        : "Paid"}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {child.fees?.pendingCount || 0} due
                    </div>
                  </div>
                </div>

                {/* Quick Module Buttons for This Child */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      openChildSection(child.id, "/parent-portal/attendance")
                    }
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-slate-50 hover:bg-slate-900 hover:text-white text-slate-700 border border-slate-200 text-xs font-semibold transition cursor-pointer"
                  >
                    <CalendarCheck size={13} /> Attendance
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openChildSection(child.id, "/parent-portal/homework")
                    }
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-slate-50 hover:bg-slate-900 hover:text-white text-slate-700 border border-slate-200 text-xs font-semibold transition cursor-pointer"
                  >
                    <BookOpen size={13} /> Homework
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openChildSection(child.id, "/parent-portal/results")
                    }
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-slate-50 hover:bg-slate-900 hover:text-white text-slate-700 border border-slate-200 text-xs font-semibold transition cursor-pointer"
                  >
                    <FileSpreadsheet size={13} /> Results
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openChildSection(child.id, "/parent-portal/fees")
                    }
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-slate-50 hover:bg-slate-900 hover:text-white text-slate-700 border border-slate-200 text-xs font-semibold transition cursor-pointer"
                  >
                    <Receipt size={13} /> Fees
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Bottom Two Columns: Combined Fee Invoices & School Circulars ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left (2 cols): Recent Combined Fee Vouchers */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-slate-600" />
              <h3 className="font-bold text-slate-800 text-sm">
                Recent Family Fee Vouchers
              </h3>
            </div>
            <Link
              to="/parent-portal/fees"
              className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1"
            >
              Fee Center <ArrowRight size={12} />
            </Link>
          </div>

          {!recentFees || recentFees.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">
              No fee vouchers recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentFees.slice(0, 5).map((f) => {
                const isPaid = f.status === "paid" || f.balance === 0;
                return (
                  <div
                    key={f._id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-800">
                          {f.childName}
                        </span>
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          {f.childClass} · #{f.childRoll}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 capitalize">
                        {f.feeType} Fee · Due:{" "}
                        {f.dueDate
                          ? new Date(f.dueDate).toLocaleDateString()
                          : "—"}
                        {f.discount > 0 && (
                          <span className="text-emerald-600 font-semibold ml-2">
                            (-Rs. {f.discount} Sibling Disc.)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="text-sm font-bold text-slate-900">
                          Rs.{" "}
                          {Number(
                            isPaid ? f.netAmount : f.balance,
                          ).toLocaleString()}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {isPaid
                            ? "Paid in full"
                            : `of Rs. ${f.netAmount.toLocaleString()}`}
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          isPaid
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {isPaid ? "Paid" : "Pending"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right (1 col): School Notices */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-slate-600" />
              <h3 className="font-bold text-slate-800 text-sm">
                School Circulars
              </h3>
            </div>
            <Link
              to="/parent-portal/notices"
              className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1"
            >
              View All <ArrowRight size={12} />
            </Link>
          </div>

          {!notices || notices.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">
              No active school notices at the moment.
            </div>
          ) : (
            <div className="space-y-3">
              {notices.slice(0, 4).map((n) => (
                <div
                  key={n._id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs text-slate-800 line-clamp-1">
                      {n.title}
                    </span>
                    {n.priority === "urgent" && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 shrink-0">
                        Urgent
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 line-clamp-2">
                    {n.content}
                  </p>
                  <div className="text-[10px] text-slate-400">
                    {new Date(
                      n.publishDate || n.createdAt,
                    ).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
