import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { getParentFees } from "../../Api/Parent_Portal_Api.js";
import ChildSelectorBar, {
  getInitialChildId,
  resolveMediaUrl,
} from "./ChildSelectorBar.jsx";
import toast from "react-hot-toast";
import {
  Receipt,
  Printer,
  CheckCircle2,
  Clock,
  AlertCircle,
  DollarSign,
} from "lucide-react";

const MONTHS = [
  "",
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export default function ParentFees() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedChildId, setSelectedChildId] = useState(() =>
    getInitialChildId(searchParams, true),
  );
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadFees(selectedChildId);
  }, [selectedChildId]);

  const loadFees = async (cid) => {
    try {
      setLoading(true);
      setError(null);
      const res = await getParentFees(cid || "all");
      setData(res);
    } catch (err) {
      setError(err.message || "Failed to load family fee vouchers");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectChild = (cid) => {
    setSelectedChildId(cid);
    setSearchParams({ child: cid });
  };

  const printCombinedChallan = () => {
    if (!data?.combinedPendingChallan?.items?.length) {
      toast.error("No pending dues to print in combined challan.");
      return;
    }
    const {
      branding = {},
      guardian = {},
      familyCode,
      combinedPendingChallan,
    } = data;
    const brand = branding.schoolBrandColor || "#1a446c";
    const logoUrl = resolveMediaUrl(branding.schoolLogo);
    const stampUrl = resolveMediaUrl(branding.schoolStamp);
    const issueDate = new Date().toLocaleDateString("en-PK", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    const rowsHtml = combinedPendingChallan.items
      .map((item) => {
        const mLabel = item.month ? MONTHS[item.month]?.slice(0, 3) : "";
        const period = mLabel ? `${mLabel} ${item.year}` : `${item.year}`;
        return `
          <tr>
            <td>
              <strong>${esc(item.studentName)}</strong>
              <div class="sub">${esc(item.className)} · #${esc(item.studentRoll)}</div>
            </td>
            <td style="text-transform:capitalize;">${esc(item.feeType)} <div class="sub">${esc(period)}</div></td>
            <td class="num">Rs ${Number(item.amount || 0).toLocaleString()}</td>
            <td class="num disc">${item.discount > 0 ? `-Rs ${Number(item.discount).toLocaleString()}` : "—"}</td>
            <td class="num"><strong>Rs ${Number(item.balance || 0).toLocaleString()}</strong></td>
          </tr>
        `;
      })
      .join("");

    const copies = ["Bank Copy", "School Copy", "Parent Copy"];
    const sum = combinedPendingChallan.summary;

    const copyCard = (copyLabel) => `
      <div class="challan-copy">
        <div class="copy-banner" style="background:${brand};">
          <div class="header-left">
            ${
              logoUrl
                ? `<img src="${logoUrl}" class="logo" alt="Logo" />`
                : `<div class="logo-fallback">${esc((branding.schoolName || "S")[0].toUpperCase())}</div>`
            }
            <div>
              <div class="school-name">${esc(branding.schoolName || "EasySMS School")}</div>
              ${branding.schoolAddress ? `<div class="school-meta">${esc(branding.schoolAddress)}</div>` : ""}
              ${branding.schoolPhone ? `<div class="school-meta">${esc(branding.schoolPhone)}</div>` : ""}
            </div>
          </div>
          <div class="copy-tag">${copyLabel}</div>
        </div>

        <div class="meta-grid">
          <div><span>Family Code:</span> <strong>${esc(familyCode)}</strong></div>
          <div><span>Issue Date:</span> <strong>${issueDate}</strong></div>
          <div><span>Guardian:</span> <strong>${esc(guardian.name || "—")}</strong></div>
          <div><span>Phone:</span> <strong>${esc(guardian.phone || "—")}</strong></div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Fee / Period</th>
              <th class="num">Fee</th>
              <th class="num">Sibling Disc.</th>
              <th class="num">Payable</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        <div class="totals">
          <div class="t-row"><span>Gross Fee:</span><span>Rs ${Number(sum.grossAmount).toLocaleString()}</span></div>
          ${sum.totalDiscount > 0 ? `<div class="t-row disc"><span>Total Sibling Discount:</span><span>-Rs ${Number(sum.totalDiscount).toLocaleString()}</span></div>` : ""}
          ${sum.totalFine > 0 ? `<div class="t-row"><span>Fine:</span><span>Rs ${Number(sum.totalFine).toLocaleString()}</span></div>` : ""}
          ${sum.totalPaid > 0 ? `<div class="t-row"><span>Already Paid:</span><span>Rs ${Number(sum.totalPaid).toLocaleString()}</span></div>` : ""}
          <div class="t-row grand" style="color:${brand};">
            <span>Net Combined Payable:</span>
            <span>Rs ${Number(sum.netPayable).toLocaleString()}</span>
          </div>
        </div>

        <div class="sig-row">
          <div>
            <div class="sig-line"></div>
            <div class="sig-label">Cashier / Bank Stamp</div>
          </div>
          <div style="text-align:center;">
            ${stampUrl ? `<img src="${stampUrl}" class="stamp" />` : `<div class="sig-line"></div>`}
            <div class="sig-label">Principal / Accounts</div>
          </div>
        </div>
      </div>
    `;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Combined Family Challan - ${esc(familyCode)}</title>
          <style>
            @page { size: A4 landscape; margin: 8mm; }
            * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
            body { margin: 0; color: #0f172a; background: #fff; }
            .sheet { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
            .challan-copy { border: 1.5px solid #cbd5e1; border-radius: 8px; overflow: hidden; display: flex; flex-direction: column; justify-content: space-between; min-height: 185mm; }
            .copy-banner { color: #fff; padding: 10px; display: flex; justify-content: space-between; align-items: flex-start; gap: 6px; }
            .header-left { display: flex; align-items: center; gap: 8px; }
            .logo { width: 32px; height: 32px; object-fit: contain; background: #fff; border-radius: 6px; padding: 2px; }
            .logo-fallback { width: 32px; height: 32px; border-radius: 6px; background: rgba(255,255,255,0.2); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 14px; }
            .school-name { font-weight: 700; font-size: 11px; line-height: 1.2; }
            .school-meta { font-size: 8.5px; opacity: 0.85; margin-top: 1px; }
            .copy-tag { background: rgba(255,255,255,0.2); border: 1px solid rgba(255,255,255,0.35); padding: 2px 6px; border-radius: 4px; font-size: 8.5px; font-weight: 700; white-space: nowrap; }
            .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 8px; padding: 8px 10px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; font-size: 9.5px; }
            .meta-grid span { color: #64748b; }
            table { width: 100%; border-collapse: collapse; font-size: 9.5px; }
            th { text-align: left; background: #f1f5f9; padding: 5px 6px; font-size: 8.5px; text-transform: uppercase; color: #475569; border-bottom: 1px solid #cbd5e1; }
            td { padding: 5px 6px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
            .sub { font-size: 8px; color: #64748b; }
            .num { text-align: right; white-space: nowrap; }
            .disc { color: #059669; }
            .totals { padding: 8px 10px; background: #f8fafc; border-top: 1px solid #cbd5e1; margin-top: auto; }
            .t-row { display: flex; justify-content: space-between; font-size: 9.5px; padding: 2px 0; }
            .t-row.grand { font-size: 11.5px; font-weight: 800; border-top: 1px dashed #94a3b8; margin-top: 4px; padding-top: 5px; }
            .sig-row { display: flex; justify-content: space-between; align-items: flex-end; padding: 14px 10px 10px; }
            .sig-line { width: 95px; border-bottom: 1px solid #64748b; margin-bottom: 3px; }
            .stamp { height: 34px; object-fit: contain; display: block; margin: 0 auto 2px; }
            .sig-label { font-size: 8px; color: #64748b; font-weight: 600; text-transform: uppercase; }
          </style>
        </head>
        <body>
          <div class="sheet">${copies.map(copyCard).join("")}</div>
        </body>
      </html>
    `;

    const w = window.open("", "_blank");
    if (!w) {
      toast.error("Please allow popups to print the combined challan");
      return;
    }
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 350);
  };

  const printSingleChallan = (fee) => {
    if (!fee || !data) return;
    const { branding = {} } = data;
    const brand = branding.schoolBrandColor || "#1a446c";
    const logoUrl = resolveMediaUrl(branding.schoolLogo);
    const stampUrl = resolveMediaUrl(branding.schoolStamp);
    const monthName = fee.month ? MONTHS[fee.month] : "Annual";

    const makeCopy = (copyTitle) => `
      <div class="challan-copy">
        <div class="header" style="border-bottom: 2px solid ${brand};">
          <div style="display:flex; align-items:center; gap:8px;">
            ${logoUrl ? `<img src="${logoUrl}" style="width:34px; height:34px; object-fit:contain;" />` : ""}
            <div>
              <div class="school-name" style="color:${brand};">${esc(branding.schoolName || "EasySMS School")}</div>
              <div class="copy-tag">${copyTitle}</div>
            </div>
          </div>
          <div class="challan-no">INV-#${esc(fee._id ? fee._id.slice(-6).toUpperCase() : "001")}</div>
        </div>
        <table class="info-table">
          <tr><td><strong>Student:</strong> ${esc(fee.studentName)}</td><td><strong>Roll No:</strong> ${esc(fee.studentRoll)}</td></tr>
          <tr><td><strong>Class:</strong> ${esc(fee.className)} (${esc(fee.section)})</td><td><strong>Adm No:</strong> ${esc(fee.studentAdmission)}</td></tr>
          <tr><td><strong>Period:</strong> ${esc(monthName)} ${fee.year}</td><td><strong>Due Date:</strong> ${fee.dueDate ? new Date(fee.dueDate).toLocaleDateString() : "—"}</td></tr>
        </table>
        <table class="fee-table">
          <thead><tr><th>Description</th><th style="text-align:right;">Amount (PKR)</th></tr></thead>
          <tbody>
            <tr><td>${esc((fee.feeType || "TUITION").toUpperCase())} FEE</td><td style="text-align:right;">Rs. ${fee.amount || 0}</td></tr>
            ${fee.discount > 0 ? `<tr><td>Sibling / Fee Discount</td><td style="text-align:right; color:#059669;">- Rs. ${fee.discount}</td></tr>` : ""}
            ${fee.fine > 0 ? `<tr><td>Late Fine</td><td style="text-align:right; color:#dc2626;">+ Rs. ${fee.fine}</td></tr>` : ""}
            <tr><td>Paid Amount</td><td style="text-align:right; color:#16a34a;">- Rs. ${fee.paidAmount || 0}</td></tr>
            <tr class="total-row"><td><strong>Net Payable Balance</strong></td><td style="text-align:right;"><strong>Rs. ${fee.balance}</strong></td></tr>
          </tbody>
        </table>
        <div class="sigs">
          <div>Cashier / Bank Stamp</div>
          <div style="text-align:center;">
            ${stampUrl ? `<img src="${stampUrl}" style="height:28px; display:block; margin:0 auto 2px;" />` : ""}
            <div>Authorized Signature</div>
          </div>
        </div>
      </div>
    `;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Fee Challan - ${esc(fee.studentName)}</title>
          <style>
            @page { size: landscape; margin: 10mm; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; margin: 0; color: #0f172a; }
            .challan-container { display: flex; gap: 16px; }
            .challan-copy { flex: 1; border: 1px dashed #0f172a; border-radius: 6px; padding: 14px; }
            .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 8px; margin-bottom: 10px; }
            .school-name { font-size: 13px; font-weight: 800; text-transform: uppercase; }
            .copy-tag { font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; }
            .challan-no { font-size: 11px; font-weight: 700; }
            .info-table { width: 100%; font-size: 10px; margin-bottom: 10px; border-collapse: collapse; }
            .info-table td { padding: 3px 0; }
            .fee-table { width: 100%; border-collapse: collapse; font-size: 10px; margin-bottom: 20px; }
            .fee-table th, .fee-table td { border: 1px solid #cbd5e1; padding: 5px 6px; }
            .fee-table th { background: #f1f5f9; text-align: left; }
            .total-row td { background: #f8fafc; font-size: 11px; }
            .sigs { display: flex; justify-content: space-between; align-items: flex-end; font-size: 9px; font-weight: 600; color: #475569; border-top: 1px solid #e2e8f0; padding-top: 8px; }
          </style>
        </head>
        <body>
          <div class="challan-container">
            ${makeCopy("Bank / Office Copy")}
            ${makeCopy("Parent / Guardian Copy")}
          </div>
        </body>
      </html>
    `;

    const w = window.open("", "_blank");
    if (w) {
      w.document.write(html);
      w.document.close();
      w.focus();
      setTimeout(() => {
        w.print();
        w.close();
      }, 300);
    }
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
        <h3 className="font-bold text-base mb-1">Fee Vouchers Error</h3>
        <p className="text-xs text-red-600 mb-4">{error}</p>
        <button
          onClick={() => loadFees(selectedChildId)}
          className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const { children, summary, fees = [], combinedPendingChallan } = data;
  const hasCombinedPending = combinedPendingChallan?.items?.length > 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
            Family Fees &amp; Challans
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Combined billing, sibling discounts, payment history, and printable
            bank vouchers
          </p>
        </div>

        {hasCombinedPending && (
          <button
            type="button"
            onClick={printCombinedChallan}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-xs transition cursor-pointer shrink-0"
          >
            <Printer size={14} />
            <span>
              Print 3-Copy Combined Challan (Rs.{" "}
              {combinedPendingChallan.summary.netPayable.toLocaleString()})
            </span>
          </button>
        )}
      </div>

      <ChildSelectorBar
        childrenList={children}
        selectedChildId={selectedChildId}
        onSelectChild={handleSelectChild}
        allowAll
        allLabel="All Children"
      />

      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <Receipt size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Total Billed</span>
            </div>
            <div className="text-[24px] sm:text-[26px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              Rs. {summary.grossAmount.toLocaleString()}
            </div>
            <div className="text-xs text-slate-500">Gross fee vouchers</div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <DollarSign size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Sibling Discounts</span>
            </div>
            <div className="text-[24px] sm:text-[26px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              Rs. {summary.totalDiscount.toLocaleString()}
            </div>
            <div className="text-xs font-semibold text-emerald-600">
              Total savings applied
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <CheckCircle2
                size={15}
                className="text-slate-500 stroke-[1.75]"
              />
              <span>Paid Amount</span>
            </div>
            <div className="text-[24px] sm:text-[26px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              Rs. {summary.totalPaid.toLocaleString()}
            </div>
            <div className="text-xs font-semibold text-emerald-600">
              Cleared payments
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <Clock size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Pending Balance</span>
            </div>
            <div className="text-[24px] sm:text-[26px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {summary.netPayable === 0
                ? "All Clear"
                : `Rs. ${summary.netPayable.toLocaleString()}`}
            </div>
            <div
              className={`text-xs font-semibold ${
                summary.netPayable === 0 ? "text-emerald-600" : "text-amber-600"
              }`}
            >
              {summary.netPayable === 0
                ? "No dues remaining"
                : "Payable before due date"}
            </div>
          </div>
        </div>
      </div>

      {/* ── Fee Invoices List ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-sm">
            Fee Vouchers ({fees.length})
          </h3>
        </div>

        {fees.length === 0 ? (
          <div className="text-center py-12 text-xs text-slate-400">
            No fee invoices generated yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {fees.map((f) => {
              const isPaid = f.status === "paid" || f.balance === 0;
              const monthLabel = f.month ? MONTHS[f.month] : "Annual";

              return (
                <div
                  key={f._id}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-slate-900">
                        {f.studentName}
                      </span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {f.className} · #{f.studentRoll}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          isPaid
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : f.status === "overdue"
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {isPaid
                          ? "Paid"
                          : f.status === "overdue"
                            ? "Overdue"
                            : f.status === "partial"
                              ? "Partial"
                              : "Pending"}
                      </span>
                    </div>

                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-0.5 capitalize">
                      <span>
                        {f.feeType} Fee · {monthLabel} {f.year}
                      </span>
                      <span>
                        Due:{" "}
                        {f.dueDate
                          ? new Date(f.dueDate).toLocaleDateString()
                          : "—"}
                      </span>
                      {f.discount > 0 && (
                        <span className="text-emerald-600 font-semibold">
                          Discount: -Rs. {f.discount.toLocaleString()}
                        </span>
                      )}
                      {f.fine > 0 && (
                        <span className="text-amber-600 font-semibold">
                          Fine: +Rs. {f.fine.toLocaleString()}
                        </span>
                      )}
                      {f.receiptNumber && (
                        <span className="font-mono text-[11px] text-slate-500">
                          Receipt: {f.receiptNumber}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="sm:text-right">
                      <div className="text-sm font-bold text-slate-900">
                        Rs.{" "}
                        {Number(
                          isPaid ? f.netAmount : f.balance,
                        ).toLocaleString()}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Net: Rs. {f.netAmount.toLocaleString()}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => printSingleChallan(f)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-900 hover:text-white text-slate-700 text-xs font-semibold transition cursor-pointer"
                    >
                      <Printer size={13} /> Print
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
