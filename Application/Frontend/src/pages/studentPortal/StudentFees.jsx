import { useState, useEffect } from "react";
import { getPortalFees } from "../../Api/Student_Portal_Api.js";
import {
  DollarSign,
  Printer,
  CheckCircle2,
  AlertCircle,
  Clock,
  Calendar,
} from "lucide-react";

export default function StudentFees() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadFees();
  }, []);

  const loadFees = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getPortalFees();
      setData(res);
    } catch (err) {
      setError(err.message || "Failed to load fee vouchers");
    } finally {
      setLoading(false);
    }
  };

  const handlePrintChallan = (fee) => {
    if (!fee || !data) return;
    const { student } = data;
    const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";
    const logoUrl = student.schoolLogo
      ? student.schoolLogo.startsWith("http")
        ? student.schoolLogo
        : `${API_BASE}${student.schoolLogo}`
      : "";

    const months = [
      "", "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
    const monthName = fee.month ? months[fee.month] : "Annual";

    const makeCopyHtml = (copyTitle) => `
      <div class="challan-copy">
        <div class="header">
          <div style="display:flex; align-items:center; gap:8px;">
            ${logoUrl ? `<img src="${logoUrl}" style="width:36px; height:36px; object-fit:contain;" />` : ""}
            <div>
              <div class="school-name">${student.schoolName || "School Management System"}</div>
              <div class="copy-tag">${copyTitle}</div>
            </div>
          </div>
          <div class="challan-no">INV-#${fee._id ? fee._id.substring(fee._id.length - 6).toUpperCase() : "001"}</div>
        </div>

        <table class="info-table">
          <tr>
            <td><strong>Student Name:</strong> ${student.name}</td>
            <td><strong>Roll No:</strong> ${student.rollNumber || "N/A"}</td>
          </tr>
          <tr>
            <td><strong>Class / Sec:</strong> ${student.className} (${student.section || "A"})</td>
            <td><strong>Adm No:</strong> ${student.admissionNumber || "N/A"}</td>
          </tr>
          <tr>
            <td><strong>Billing Month:</strong> ${monthName} ${fee.year}</td>
            <td><strong>Due Date:</strong> ${fee.dueDate ? new Date(fee.dueDate).toLocaleDateString() : "—"}</td>
          </tr>
        </table>

        <table class="fee-table">
          <thead>
            <tr>
              <th>Description</th>
              <th style="text-align:right;">Amount (PKR)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>${fee.feeType ? fee.feeType.toUpperCase() : "TUITION"} FEE</td>
              <td style="text-align:right;">Rs. ${fee.amount || 0}</td>
            </tr>
            <tr>
              <td>Paid Amount</td>
              <td style="text-align:right; color:#16a34a;">- Rs. ${fee.paidAmount || 0}</td>
            </tr>
            <tr class="total-row">
              <td><strong>Net Payable Balance</strong></td>
              <td style="text-align:right;"><strong>Rs. ${Math.max(0, (fee.amount || 0) - (fee.paidAmount || 0))}</strong></td>
            </tr>
          </tbody>
        </table>

        <div class="notes">
          * Fee must be deposited on or before the due date.<br/>
          * Late fee surcharge applicable after the due date.
        </div>

        <div class="sigs">
          <div>Cashier / Bank Stamp</div>
          <div>Authorized Signature</div>
        </div>
      </div>
    `;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Fee Challan - ${student.name}</title>
          <style>
            @page { size: landscape; margin: 10mm; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; margin: 0; color: #0f172a; }
            .challan-container { display: flex; gap: 16px; justify-content: space-between; }
            .challan-copy { flex: 1; border: 1px dashed #326080; border-radius: 6px; padding: 14px; background: #ffffff; }
            .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1.5px solid #326080; padding-bottom: 8px; margin-bottom: 10px; }
            .school-name { font-size: 13px; font-weight: 800; color: #326080; text-transform: uppercase; }
            .copy-tag { font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
            .challan-no { font-size: 11px; font-weight: 700; color: #0f172a; }
            .info-table { width: 100%; font-size: 10px; margin-bottom: 10px; border-collapse: collapse; }
            .info-table td { padding: 3px 0; }
            .fee-table { width: 100%; border-collapse: collapse; font-size: 10px; margin-bottom: 12px; }
            .fee-table th, .fee-table td { border: 1px solid #cbd5e1; padding: 5px 6px; }
            .fee-table th { background: #f1f5f9; font-weight: 700; }
            .total-row td { background: #f8fafc; font-size: 11px; }
            .notes { font-size: 8px; color: #64748b; line-height: 1.3; margin-bottom: 25px; }
            .sigs { display: flex; justify-content: space-between; font-size: 9px; font-weight: 600; color: #475569; border-top: 1px solid #e2e8f0; padding-top: 6px; }
          </style>
        </head>
        <body>
          <div class="challan-container">
            ${makeCopyHtml("Bank / Office Copy")}
            ${makeCopyHtml("Student / Guardian Copy")}
          </div>
        </body>
      </html>
    `;

    const printWin = window.open("", "_blank");
    if (printWin) {
      printWin.document.write(html);
      printWin.document.close();
      printWin.focus();
      setTimeout(() => {
        printWin.print();
        printWin.close();
      }, 300);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-28 bg-slate-200 rounded-2xl w-full"></div>
        <div className="h-64 bg-slate-200 rounded-2xl w-full"></div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-2xl text-center my-6">
        <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-2" />
        <h3 className="font-bold text-base mb-1">Fee Vouchers Error</h3>
        <p className="text-xs text-red-600 mb-4">{error}</p>
        <button
          onClick={loadFees}
          className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const { summary, fees } = data;
  const months = [
    "", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];

  return (
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
          Fee Vouchers & Challans
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Track payments, view billing history, and print official fee challans
        </p>
      </div>

      {/* ── Summary Counters ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Total Billed
          </div>
          <div className="text-2xl font-black text-slate-800 mt-1">
            Rs. {summary.totalFee.toLocaleString()}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">
            Total Paid
          </div>
          <div className="text-2xl font-black text-emerald-700 mt-1">
            Rs. {summary.paidFee.toLocaleString()}
          </div>
        </div>

        <div
          className={`p-4 rounded-xl text-white shadow-xs ${
            summary.pendingBalance === 0
              ? "bg-gradient-to-br from-emerald-600 to-emerald-700"
              : "bg-gradient-to-br from-amber-600 to-amber-700"
          }`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-white/80">
            Remaining Balance
          </div>
          <div className="text-2xl font-black mt-1">
            {summary.pendingBalance === 0 ? "All Clear" : `Rs. ${summary.pendingBalance.toLocaleString()}`}
          </div>
        </div>
      </div>

      {/* ── Vouchers Table ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-[#326080]" />
            <h3 className="font-bold text-slate-800 text-sm">Billing Vouchers</h3>
          </div>
        </div>

        {fees.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            No fee vouchers recorded for this student yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Billing Month</th>
                  <th className="py-3 px-4">Fee Type</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Total Amount</th>
                  <th className="py-3 px-4 text-right">Paid</th>
                  <th className="py-3 px-4 text-right">Balance</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {fees.map((f, i) => {
                  const balance = Math.max(0, (f.amount || 0) - (f.paidAmount || 0));
                  return (
                    <tr key={i} className="hover:bg-slate-50/60 transition">
                      <td className="py-3.5 px-4 font-bold text-slate-800">
                        {f.month ? `${months[f.month]} ${f.year}` : `${f.year}`}
                      </td>
                      <td className="py-3.5 px-4 capitalize font-semibold text-[#326080]">
                        {f.feeType}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">
                        {f.dueDate ? new Date(f.dueDate).toLocaleDateString() : "—"}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-slate-800">
                        Rs. {(f.amount || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-emerald-600">
                        Rs. {(f.paidAmount || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                        Rs. {balance.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {f.status === "paid" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            <CheckCircle2 size={11} /> PAID
                          </span>
                        )}
                        {f.status === "partial" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                            <Clock size={11} /> PARTIAL
                          </span>
                        )}
                        {(f.status === "pending" || !f.status) && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                            PENDING
                          </span>
                        )}
                        {f.status === "overdue" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                            OVERDUE
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handlePrintChallan(f)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#326080]/10 hover:bg-[#326080] text-[#326080] hover:text-white transition"
                        >
                          <Printer size={13} /> Challan
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
