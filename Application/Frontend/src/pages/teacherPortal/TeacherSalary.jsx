import { useState, useEffect } from "react";
import { getTeacherSalarySlips } from "../../Api/Teacher_Portal_Api.js";
import {
  Receipt,
  CheckCircle2,
  Clock,
  Printer,
  X,
  Building,
  CreditCard,
  Sparkles,
} from "lucide-react";

export default function TeacherSalary() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSlip, setSelectedSlip] = useState(null);

  useEffect(() => {
    const fetchSlips = async () => {
      try {
        setLoading(true);
        const res = await getTeacherSalarySlips();
        setData(res);
      } catch (err) {
        console.error("Salary slips fetch error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchSlips();
  }, []);

  const { teacher, school, data: slips = [] } = data || {};

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-xs">
            <Receipt size={19} />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              My Salary Slips & Remuneration
            </h1>
            <p className="text-xs text-slate-500">
              Personal salary package, allowances, deductions, and official payslips
            </p>
          </div>
        </div>
      </div>

      {/* ── Salary Package Strip ── */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <svg className="w-4 h-4 text-slate-500 stroke-[1.75]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
              <span>Monthly Basic Package</span>
            </div>
            <div className="text-[24px] sm:text-[26px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              PKR {teacher?.baseSalary?.toLocaleString() || "—"}
            </div>
            <div className="text-xs font-semibold text-emerald-600 capitalize">
              Basis: {teacher?.salaryBasis || "Monthly"}
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <svg className="w-4 h-4 text-slate-500 stroke-[1.75]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>Faculty Designation</span>
            </div>
            <div className="text-[20px] sm:text-[22px] font-bold text-slate-900 leading-tight tracking-tight my-2 truncate">
              {teacher?.designation || "Subject Specialist"}
            </div>
            <div className="text-xs font-normal text-slate-500">
              Emp ID: {teacher?.employeeId || "—"}
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <svg className="w-4 h-4 text-slate-500 stroke-[1.75]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              <span>School Campus / Branch</span>
            </div>
            <div className="text-[20px] sm:text-[22px] font-bold text-slate-900 leading-tight tracking-tight my-2 truncate">
              {teacher?.branch || "Main Campus"}
            </div>
            <div className="text-xs font-normal text-slate-500">
              Direct School Disbursal
            </div>
          </div>
        </div>
      </div>

      {/* ── MOBILE PAYSLIP CARDS (< 768px) ── */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="space-y-2.5 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-slate-200 rounded-2xl" />
            ))}
          </div>
        ) : slips.length > 0 ? (
          slips.map((slip) => {
            const isPaid = slip.status === "paid";
            return (
              <div
                key={slip._id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-900">{slip.month}</h4>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      isPaid
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-amber-50 text-amber-700 border border-amber-200"
                    }`}
                  >
                    {isPaid ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                    {slip.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Basic Rate</span>
                    <span className="font-semibold text-slate-800">
                      PKR {slip.rate?.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Net Disbursed</span>
                    <span className="font-bold text-slate-900">
                      PKR {slip.netSalary?.toLocaleString()}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedSlip(slip)}
                  className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition"
                >
                  View Payslip Voucher
                </button>
              </div>
            );
          })
        ) : (
          <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-400 text-xs">
            No salary records created yet.
          </div>
        )}
      </div>

      {/* ── DESKTOP PAYSLIP TABLE (>= 768px) ── */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <h3 className="text-xs font-bold text-slate-900">
            Monthly Remuneration Ledger
          </h3>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading salary records...</div>
        ) : slips.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-bold">
                  <th className="py-3 px-4">Pay Month</th>
                  <th className="py-3 px-4">Basic Rate</th>
                  <th className="py-3 px-4">Allowance</th>
                  <th className="py-3 px-4">Deduction</th>
                  <th className="py-3 px-4 font-bold">Net Salary</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Disbursed On</th>
                  <th className="py-3 px-4 text-right">Voucher</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {slips.map((slip) => {
                  const isPaid = slip.status === "paid";
                  return (
                    <tr key={slip._id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3.5 px-4 font-bold text-slate-900">{slip.month}</td>
                      <td className="py-3.5 px-4 text-slate-600">PKR {slip.rate?.toLocaleString()}</td>
                      <td className="py-3.5 px-4 text-emerald-600 font-medium">
                        +PKR {slip.allowance?.toLocaleString() || 0}
                      </td>
                      <td className="py-3.5 px-4 text-rose-600 font-medium">
                        -PKR {slip.deduction?.toLocaleString() || 0}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        PKR {slip.netSalary?.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            isPaid
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {isPaid ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                          {slip.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 font-mono text-[11px]">
                        {slip.paymentDate
                          ? new Date(slip.paymentDate).toLocaleDateString("en-GB")
                          : "Pending Disbursal"}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => setSelectedSlip(slip)}
                          className="px-3 py-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl transition"
                        >
                          View Voucher
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>

      {/* ── Print Isolation Style ── */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-salary-voucher,
          #printable-salary-voucher * {
            visibility: visible !important;
          }
          #printable-salary-voucher {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 24px 32px !important;
            background: #ffffff !important;
            color: #0f172a !important;
            border: 2px solid #334155 !important;
            border-radius: 8px !important;
            box-shadow: none !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print,
          .no-print * {
            display: none !important;
            visibility: hidden !important;
          }
          @page {
            size: A4 portrait;
            margin: 12mm 15mm;
          }
        }
      `}</style>

      {/* ── Payslip Voucher Modal (Responsive & Printable) ── */}
      {selectedSlip && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 print:p-0 print:bg-transparent print:static">
          <div
            id="printable-salary-voucher"
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg p-6 space-y-4 animate-in fade-in duration-200 print:shadow-none print:border-2 print:border-slate-800"
          >
            {/* Header */}
            <div className="flex items-start justify-between pb-3 border-b-2 border-slate-800">
              <div className="flex-1">
                <h3 className="text-base font-black text-slate-900 tracking-tight uppercase">
                  {school?.name || "School Management System"}
                </h3>
                <p className="text-xs font-bold text-slate-600 mt-0.5 uppercase tracking-wide">
                  Faculty Monthly Salary Voucher & Receipt
                </p>
                {teacher?.branch?.name && (
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Branch: <span className="font-semibold text-slate-700">{teacher.branch.name}</span>
                  </p>
                )}
              </div>
              <button
                onClick={() => setSelectedSlip(null)}
                className="no-print p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            {/* Voucher Details */}
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 print:bg-slate-50">
                <div>
                  <span className="text-[10px] text-slate-500 block font-bold uppercase tracking-wider">
                    Faculty Member
                  </span>
                  <span className="font-bold text-slate-900 text-sm">{teacher?.name}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block font-bold uppercase tracking-wider">
                    Employee ID
                  </span>
                  <span className="font-mono font-bold text-slate-900 text-sm">{teacher?.employeeId}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block font-bold uppercase tracking-wider">
                    Designation / Subject
                  </span>
                  <span className="font-medium text-slate-800">
                    {teacher?.qualification ? `${teacher.qualification} • ` : ""}{teacher?.subject || "Faculty"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block font-bold uppercase tracking-wider">
                    Pay Period / Month
                  </span>
                  <span className="font-bold text-slate-900">{selectedSlip.month}</span>
                </div>
              </div>

              {/* Breakdown */}
              <div className="border border-slate-300 rounded-xl overflow-hidden print:border-slate-800">
                <div className="flex justify-between py-2.5 px-3.5 bg-slate-100 border-b border-slate-200 font-bold text-slate-700 uppercase text-[10px] tracking-wider">
                  <span>Description</span>
                  <span>Amount (PKR)</span>
                </div>
                <div className="flex justify-between py-2.5 px-3.5 bg-white border-b border-slate-100">
                  <span className="text-slate-700 font-medium">Basic Monthly Salary</span>
                  <span className="font-semibold text-slate-900">
                    PKR {Number(selectedSlip.rate || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-2.5 px-3.5 bg-white border-b border-slate-100">
                  <span className="text-emerald-700 font-medium">Allowances / Bonus</span>
                  <span className="font-semibold text-emerald-700">
                    +PKR {Number(selectedSlip.allowance || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-2.5 px-3.5 bg-white border-b border-slate-200">
                  <span className="text-rose-700 font-medium">Deductions (Leaves / Advances)</span>
                  <span className="font-semibold text-rose-700">
                    -PKR {Number(selectedSlip.deduction || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-3 px-3.5 bg-slate-900 text-white font-black text-sm print:bg-slate-900 print:text-white">
                  <span>Net Disbursed Amount</span>
                  <span>PKR {Number(selectedSlip.netSalary || 0).toLocaleString()}</span>
                </div>
              </div>

              {/* Disbursal Meta */}
              <div className="flex items-center justify-between text-[11px] text-slate-500 px-1 pt-1">
                <span>
                  Disbursal Status:{" "}
                  <strong className={`capitalize ${selectedSlip.status === "paid" ? "text-emerald-700" : "text-amber-700"}`}>
                    {selectedSlip.status}
                  </strong>
                </span>
                <span>
                  Date: {selectedSlip.paymentDate ? new Date(selectedSlip.paymentDate).toLocaleDateString("en-GB") : "Pending"}
                </span>
              </div>

              {/* Signatures Block */}
              <div className="pt-8 pb-2 grid grid-cols-3 gap-4 text-center">
                <div className="border-t border-slate-400 pt-1.5">
                  <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">
                    Prepared By
                  </span>
                  <span className="text-[9px] text-slate-400">Accounts Department</span>
                </div>
                <div className="border-t border-slate-400 pt-1.5">
                  <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">
                    Principal / Admin
                  </span>
                  <span className="text-[9px] text-slate-400">Authorized Signature</span>
                </div>
                <div className="border-t border-slate-400 pt-1.5">
                  <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">
                    Teacher Signature
                  </span>
                  <span className="text-[9px] text-slate-400">Receiver / Faculty</span>
                </div>
              </div>

              <div className="text-[10px] text-slate-400 text-center font-sans pt-1 border-t border-dashed border-slate-200">
                This is an official computer-generated salary slip.
              </div>
            </div>

            {/* Footer Buttons (Hidden in Print) */}
            <div className="no-print flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition cursor-pointer shadow-xs"
              >
                <Printer size={13} /> Print Slip
              </button>
              <button
                onClick={() => setSelectedSlip(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-200 transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
