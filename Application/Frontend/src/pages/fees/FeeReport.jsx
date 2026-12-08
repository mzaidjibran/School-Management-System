import { useState, useEffect } from "react";
import { FaFileCsv, FaFileExcel, FaFilePdf } from "react-icons/fa";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import { getAllFees, getPendingFees } from "../../Api/Fee_Api.js";
import { useAuth } from "../auth/useAuth.js";
import { exportProfessionalPDF } from "../../utils/pdfHelper.js";

const MONTHS_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const MONTHS_FULL = ["January","February","March","April","May","June","July","August","September","October","November","December"];

// ---------- Stats Card ----------
const StatsCard = ({ label, value, subtext, subtextColor = "text-emerald-600 font-semibold", icon }) => (
  <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
    <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
      {icon && (
        <svg className="w-4 h-4 text-slate-500 stroke-[1.75]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={icon} />
        </svg>
      )}
      <span>{label}</span>
    </div>
    <div className="text-[24px] sm:text-[26px] font-bold text-slate-900 leading-tight tracking-tight my-2">
      {value}
    </div>
    {subtext && (
      <div className={'text-xs flex items-center gap-1 ' + subtextColor}>
        {subtext}
      </div>
    )}
  </div>
);

// ---------- Bar Row ----------
const BarRow = ({ label, value, max, color }) => (
  <div>
    <div className="flex justify-between text-sm mb-1">
      <span className="text-slate-600 font-medium">{label}</span>
      <span className="text-slate-500 text-xs">
        PKR {value >= 1000 ? `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k` : value.toLocaleString()}
      </span>
    </div>
    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
      <div
        className={`h-full ${color} rounded-full transition-all duration-500`}
        style={{ width: max > 0 ? `${(value / max) * 100}%` : "0%" }}
      />
    </div>
  </div>
);

const computeNetFee = (f) =>
  Math.max(0, (Number(f.amount) || 0) + (Number(f.fine) || 0) - (Number(f.discount) || 0));

const computeFeeBalance = (f) =>
  Math.max(0, computeNetFee(f) - (Number(f.paidAmount) || 0));

export default function FeeReports() {
  const { schoolName } = useAuth();
  const [allFees, setAllFees] = useState([]);
  const [pendingFees, setPendingFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [startDate, setStartDate] = useState(`${new Date().getFullYear()}-01-01`);
  const [endDate, setEndDate] = useState(new Date().toISOString().split("T")[0]);
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError("");
      try {
        const [allRes, pendingRes] = await Promise.all([getAllFees(), getPendingFees()]);
        setAllFees(allRes.data || []);
        setPendingFees(pendingRes.data || []);
      } catch (err) {
        setError("An error occurred while loading data: " + err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // ─── Date filter — sirf export ke liye ───────────────────────────
  const filteredFees = allFees.filter((f) => {
    const feeDate = new Date(f.dueDate);
    const start = new Date(startDate);
    const end = new Date(endDate);
    const dateOk = feeDate >= start && feeDate <= end;
    const statusOk = !statusFilter || f.status === statusFilter;
    return dateOk && statusOk;
  });

  // ─── Stats — allFees se (partial, fine, discount & all fee types included) ─
  const totalCollected = allFees.reduce(
    (s, f) => s + (Number(f.paidAmount) || 0),
    0
  );

  const totalPending = allFees
    .filter((f) => f.status === "pending" || f.status === "partial")
    .reduce((s, f) => s + computeFeeBalance(f), 0);

  const totalOverdue = allFees
    .filter((f) => f.status === "overdue")
    .reduce((s, f) => s + computeFeeBalance(f), 0);

  const collectionRate =
    totalCollected + totalPending + totalOverdue > 0
      ? ((totalCollected / (totalCollected + totalPending + totalOverdue)) * 100).toFixed(1)
      : "0.0";

  const currentMonth = new Date().getMonth() + 1;
  const resolveFeeMonth = (f) => {
    if (f.month) return Number(f.month);
    const refDate = f.paidDate || f.dueDate || f.createdAt;
    return refDate ? new Date(refDate).getMonth() + 1 : 0;
  };
  const currentMonthCollection = allFees
    .filter((f) => resolveFeeMonth(f) === currentMonth)
    .reduce((s, f) => s + (Number(f.paidAmount) || 0), 0);

  // ─── Charts — allFees se ─────────────────────────────────────────
  const monthlyData = MONTHS_SHORT.map((m, i) => ({
    month: m,
    amount: allFees
      .filter((f) => resolveFeeMonth(f) === i + 1)
      .reduce((s, f) => s + (Number(f.paidAmount) || 0), 0),
  }));
  const maxMonthly = Math.max(...monthlyData.map((m) => m.amount), 1);

  const feeTypeData = ["tuition", "admission", "exam", "library", "transport", "other"]
    .map((type) => ({
      type,
      amount: allFees
        .filter((f) => f.feeType === type)
        .reduce((s, f) => s + (Number(f.paidAmount) || 0), 0),
    }))
    .filter((d) => d.amount > 0);
  const maxFeeType = Math.max(...feeTypeData.map((d) => d.amount), 1);

  // ─── Overdue students ─────────────────────────────────────────────
  const overdueStudents = pendingFees
    .filter((f) => f.status === "overdue" && computeFeeBalance(f) > 0)
    .map((f) => ({
      name: f.student ? `${f.student.firstName} ${f.student.lastName}` : "—",
      rollNo: f.student?.rollNumber || "—",
      amount: computeFeeBalance(f),
      daysOverdue: f.dueDate
        ? Math.max(0, Math.floor((new Date() - new Date(f.dueDate)) / (1000 * 60 * 60 * 24)))
        : 0,
    }));

  // ─── Exports (filteredFees use karo) ─────────────────────────────
  const exportCSV = () => {
    const headers = ["Student", "Roll No", "Fee Type", "Month", "Year", "Amount", "Paid", "Status"];
    const rows = filteredFees.map((f) => [
      f.student ? `${f.student.firstName} ${f.student.lastName}` : "—",
      f.student?.rollNumber || "—",
      f.feeType,
      f.month ? MONTHS_FULL[f.month - 1] : "—",
      f.year,
      f.amount,
      f.paidAmount,
      f.status,
    ]);
    saveAs(
      new Blob([[headers, ...rows].map((r) => r.join(",")).join("\n")], { type: "text/csv" }),
      "fee_report.csv"
    );
  };

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      filteredFees.map((f) => ({
        Student: f.student ? `${f.student.firstName} ${f.student.lastName}` : "—",
        "Roll No": f.student?.rollNumber || "—",
        "Fee Type": f.feeType,
        Month: f.month ? MONTHS_FULL[f.month - 1] : "—",
        Year: f.year,
        Amount: f.amount,
        Paid: f.paidAmount,
        Status: f.status,
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Fee Report");
    XLSX.writeFile(wb, "fee_report.xlsx");
  };

  const exportPDF = () => {
    const totalAmount = filteredFees.reduce((sum, f) => sum + computeNetFee(f), 0);
    const totalPaid = filteredFees.reduce((sum, f) => sum + (f.paidAmount || 0), 0);

    exportProfessionalPDF({
      title: "Fee Financial Analytics & Audit Report",
      subtitle: `Date Range: ${startDate} to ${endDate}`,
      schoolName,
      columns: ["Student Name", "Roll No", "Fee Type", "Month", "Net Amount (PKR)", "Paid (PKR)", "Status"],
      data: filteredFees.map((f) => [
        f.student ? `${f.student.firstName} ${f.student.lastName}` : "—",
        f.student?.rollNumber || "—",
        (f.feeType || "tuition").toUpperCase(),
        f.month ? MONTHS_FULL[f.month - 1] : "—",
        computeNetFee(f),
        f.paidAmount || 0,
        (f.status || "unpaid").toUpperCase(),
      ]),
      fileName: `Fee_Report_${startDate}_to_${endDate}.pdf`,
      stats: [
        { label: "Total Billed", value: `PKR ${totalAmount.toLocaleString()}` },
        { label: "Total Received", value: `PKR ${totalPaid.toLocaleString()}` },
        { label: "Net Pending", value: `PKR ${(totalAmount - totalPaid).toLocaleString()}` },
      ],
    });
  };

  if (loading)
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-slate-400 text-sm">Loading reports...</p>
      </div>
    );

  return (
    <div className="space-y-3">
      {/* Header */}
      <div>
        <p className="text-xs text-slate-400 mb-1">Dashboard / Fee Reports</p>
        <h1 className="text-2xl font-bold text-slate-800">Fee Reports</h1>
        <p className="text-sm text-slate-500">Analytics and collection insights</p>
      </div>

      {error && (
        <p className="text-rose-500 text-sm bg-rose-50 rounded px-4 py-3">{error}</p>
      )}

      {/* Stats */}
      {/* Stats Strip */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden mb-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          <StatsCard
            label="Total Collected"
            value={'PKR ' + totalCollected.toLocaleString()}
            subtext="Term collections"
            subtextColor="text-emerald-600 font-semibold"
            icon="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
          <StatsCard
            label="Total Pending"
            value={'PKR ' + totalPending.toLocaleString()}
            subtext="Unpaid dues"
            subtextColor="text-amber-600 font-semibold"
            icon="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
          />
          <StatsCard
            label="Total Overdue"
            value={'PKR ' + totalOverdue.toLocaleString()}
            subtext="Overdue invoices"
            subtextColor="text-rose-600 font-semibold"
            icon="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
          <StatsCard
            label="Collection Rate"
            value={collectionRate + '%'}
            subtext="Overall efficiency"
            subtextColor="text-blue-600 font-semibold"
            icon="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          />
          <StatsCard
            label="Current Month"
            value={'PKR ' + currentMonthCollection.toLocaleString()}
            subtext="Received this month"
            subtextColor="text-emerald-600 font-semibold"
            icon="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </div>
      </div>

      {/* Filters + Exports */}
      <div className="bg-white rounded shadow-sm border border-slate-100 p-4">
        <div className="flex flex-wrap gap-3 items-center">
          <input
            type="date" value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-md outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <input
            type="date" value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-md outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Status</option>
            {["paid", "pending", "partial", "overdue"].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <div className="flex gap-2 ml-auto">
            <button onClick={exportCSV} title="CSV" className="p-2 bg-slate-100 hover:bg-slate-200 rounded-md transition">
              <FaFileCsv className="text-slate-600 w-4 h-4" />
            </button>
            <button onClick={exportExcel} title="Excel" className="p-2 bg-emerald-50 hover:bg-emerald-100 rounded-md transition">
              <FaFileExcel className="text-emerald-600 w-4 h-4" />
            </button>
            <button onClick={exportPDF} title="PDF" className="p-2 bg-rose-50 hover:bg-rose-100 rounded-md transition">
              <FaFilePdf className="text-rose-600 w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded shadow-sm border border-slate-100 p-5">
          <p className="text-sm font-semibold text-slate-700 mb-4">Monthly Collection Trend</p>
          <div className="space-y-3">
            {monthlyData.map((m) => (
              <BarRow key={m.month} label={m.month} value={m.amount} max={maxMonthly} color="bg-indigo-500" />
            ))}
          </div>
        </div>
        <div className="bg-white rounded shadow-sm border border-slate-100 p-5">
          <p className="text-sm font-semibold text-slate-700 mb-4">Fee Type Wise Collection</p>
          {feeTypeData.length === 0 ? (
            <p className="text-slate-400 text-sm">No paid fee records found.</p>
          ) : (
            <div className="space-y-3">
              {feeTypeData.map((d) => (
                <BarRow
                  key={d.type}
                  label={d.type.charAt(0).toUpperCase() + d.type.slice(1)}
                  value={d.amount}
                  max={maxFeeType}
                  color="bg-emerald-500"
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Overdue Students */}
      <div className="bg-white rounded shadow-sm border border-slate-100 p-5">
        <p className="text-sm font-semibold text-rose-600 mb-4 flex items-center gap-2">
          <span className="w-2 h-2 bg-rose-500 rounded-full inline-block"></span>
          Students With Overdue Dues
        </p>
        {overdueStudents.length === 0 ? (
          <p className="text-slate-400 text-sm">No overdue students found.</p>
        ) : (
          <>
            {/* Desktop View Table */}
            <div className="hidden md:block border border-slate-100 rounded overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    {["Name", "Roll No", "Amount Due", "Days Overdue"].map((h) => (
                      <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {overdueStudents.map((s, i) => (
                    <tr key={i} className="border-b border-slate-50 hover:bg-slate-50 transition">
                      <td className="px-4 py-3 font-medium text-slate-700">{s.name}</td>
                      <td className="px-4 py-3">
                        <code className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md text-xs">{s.rollNo}</code>
                      </td>
                      <td className="px-4 py-3 font-semibold text-rose-600">PKR {s.amount.toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full text-xs font-medium">{s.daysOverdue} days</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile View Cards */}
            <div className="block md:hidden space-y-3">
              {overdueStudents.map((s, i) => {
                const avatarColor = i % 2 === 0 ? "bg-indigo-100 text-indigo-700" : "bg-purple-100 text-purple-700";
                return (
                  <div key={i} className="bg-white p-4 rounded-md border border-slate-100 shadow-sm flex flex-col gap-2.5 transition duration-200 hover:shadow-md hover:border-indigo-100">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full ${avatarColor} font-bold text-xs flex items-center justify-center`}>
                          {s.name?.charAt(0) || "—"}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800 text-sm">{s.name}</p>
                          <span className="text-[9px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-md font-mono font-bold border border-slate-200/40">
                            Roll: {s.rollNo}
                          </span>
                        </div>
                      </div>
                      <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full text-[10px] font-bold text-center">
                        {s.daysOverdue} days
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs border-t border-slate-50 pt-2 mt-0.5">
                      <span className="text-slate-400 font-medium">Amount Due:</span>
                      <strong className="text-rose-600 font-bold">PKR {s.amount.toLocaleString()}</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}