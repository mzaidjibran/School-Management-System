import { useState, useEffect } from "react";
import { getPortalResults } from "../../Api/Student_Portal_Api.js";
import {
  FileSpreadsheet,
  Printer,
  Award,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Calendar,
} from "lucide-react";

export default function StudentResults() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadResults();
  }, []);

  const loadResults = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getPortalResults();
      setData(res);
    } catch (err) {
      setError(err.message || "Failed to load exam results");
    } finally {
      setLoading(false);
    }
  };

  const handlePrintReport = (result) => {
    if (!result || !data) return;
    const { student } = data;
    const exam = result.exam || {};
    const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";
    const logoUrl = student.schoolLogo
      ? student.schoolLogo.startsWith("http")
        ? student.schoolLogo
        : `${API_BASE}${student.schoolLogo}`
      : "";
    const photoUrl = student.profileImage
      ? student.profileImage.startsWith("http")
        ? student.profileImage
        : `${API_BASE}${student.profileImage}`
      : "";

    const pct = exam.totalMarks ? Math.round((result.obtainedMarks / exam.totalMarks) * 100) : 0;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Report Card - ${student.name}</title>
          <style>
            @page { size: A4 portrait; margin: 15mm; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; margin: 0; padding: 0; }
            .report-card { border: 2px solid #0f172a; padding: 24px; border-radius: 8px; }
            .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 20px; }
            .school-info { display: flex; align-items: center; gap: 16px; }
            .logo { width: 60px; height: 60px; object-fit: contain; }
            .school-name { font-size: 22px; font-weight: 800; color: #0f172a; margin: 0; }
            .school-sub { font-size: 12px; color: #64748b; margin: 3px 0 0; }
            .student-section { display: flex; align-items: center; justify-content: space-between; background: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 6px; margin-bottom: 24px; }
            .student-details { font-size: 13px; line-height: 1.6; }
            .student-photo { width: 75px; height: 90px; object-fit: cover; border: 1px solid #cbd5e1; border-radius: 4px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 13px; }
            th, td { border: 1px solid #cbd5e1; padding: 10px 12px; text-align: left; }
            th { background: #0f172a; color: #ffffff; font-weight: 700; }
            .center { text-align: center; }
            .badge-pass { background: #dcfce7; color: #166534; font-weight: 700; padding: 3px 8px; border-radius: 4px; display: inline-block; }
            .badge-fail { background: #fee2e2; color: #991b1b; font-weight: 700; padding: 3px 8px; border-radius: 4px; display: inline-block; }
            .footer-sig { display: flex; justify-content: space-between; margin-top: 60px; padding-top: 20px; }
            .sig-line { width: 160px; border-top: 1px dashed #94a3b8; text-align: center; font-size: 12px; font-weight: 600; padding-top: 6px; color: #475569; }
          </style>
        </head>
        <body>
          <div class="report-card">
            <div class="header">
              <div class="school-info">
                ${logoUrl ? `<img class="logo" src="${logoUrl}" />` : ""}
                <div>
                  <h1 class="school-name">${student.schoolName || "School ERP"}</h1>
                  <p class="school-sub">Official Student Examination Report Card</p>
                </div>
              </div>
              <div style="text-align: right; font-size: 12px; color: #64748b;">
                Date: ${new Date().toLocaleDateString()}
              </div>
            </div>

            <div class="student-section">
              <div class="student-details">
                <div><strong>Student Name:</strong> ${student.name}</div>
                <div><strong>Roll Number:</strong> ${student.rollNumber || "N/A"}</div>
                <div><strong>Class:</strong> ${exam.class?.name || "Class"}</div>
                <div><strong>Exam Title:</strong> ${exam.name}</div>
              </div>
              ${photoUrl ? `<img class="student-photo" src="${photoUrl}" />` : ""}
            </div>

            <table>
              <thead>
                <tr>
                  <th>Subject</th>
                  <th class="center">Total Marks</th>
                  <th class="center">Passing Marks</th>
                  <th class="center">Obtained Marks</th>
                  <th class="center">Percentage</th>
                  <th class="center">Grade</th>
                  <th class="center">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>${exam.subject || "All Subjects"}</strong></td>
                  <td class="center">${exam.totalMarks || 100}</td>
                  <td class="center">${exam.passingMarks || 40}</td>
                  <td class="center"><strong>${result.obtainedMarks}</strong></td>
                  <td class="center">${pct}%</td>
                  <td class="center"><strong>${result.grade || "A"}</strong></td>
                  <td class="center">
                    <span class="${result.status === "pass" ? "badge-pass" : "badge-fail"}">
                      ${result.status ? result.status.toUpperCase() : "PASS"}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>

            <div class="footer-sig">
              <div class="sig-line">Class Teacher Signature</div>
              <div class="sig-line">Principal / Controller</div>
            </div>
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
        <h3 className="font-bold text-base mb-1">Results Error</h3>
        <p className="text-xs text-red-600 mb-4">{error}</p>
        <button
          onClick={loadResults}
          className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const results = data.results || [];
  const total = results.length;
  const passed = results.filter((r) => r.status === "pass").length;

  return (
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
          Examination Results
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          View your academic marks, grades, and printable report cards
        </p>
      </div>

      {/* ── Summary Strip ── */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <svg className="w-4 h-4 text-slate-500 stroke-[1.75]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <span>Total Exams</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {total}
            </div>
            <div className="text-xs font-normal text-slate-500">Assessments completed</div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <svg className="w-4 h-4 text-slate-500 stroke-[1.75]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Exams Passed</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {passed}
            </div>
            <div className="text-xs font-semibold text-emerald-600">Cleared subjects</div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <svg className="w-4 h-4 text-slate-500 stroke-[1.75]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <span>Success Rate</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {total > 0 ? `${Math.round((passed / total) * 100)}%` : "—"}
            </div>
            <div className="text-xs font-semibold text-blue-600">Academic pass ratio</div>
          </div>
        </div>
      </div>

      {/* ── Results Table ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-slate-900" />
            <h3 className="font-bold text-slate-800 text-sm">Exam Records</h3>
          </div>
        </div>

        {results.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            No exam results posted for this student yet.
          </div>
        ) : (
          <>
            {/* Desktop Table (Visible on md and larger) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Exam Name</th>
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-4 text-center">Total Marks</th>
                    <th className="py-3 px-4 text-center">Obtained</th>
                    <th className="py-3 px-4 text-center">Grade</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {results.map((r, i) => {
                    const exam = r.exam || {};
                    return (
                      <tr key={i} className="hover:bg-slate-50/60 transition">
                        <td className="py-3.5 px-4 font-bold text-slate-800">
                          {exam.name || "Exam"}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                          {exam.subject || "—"}
                        </td>
                        <td className="py-3.5 px-4 text-center text-slate-500">
                          {exam.totalMarks || 100}
                        </td>
                        <td className="py-3.5 px-4 text-center font-extrabold text-slate-900 text-sm">
                          {r.obtainedMarks}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-block px-2 py-0.5 rounded text-[11px] font-black bg-slate-100 text-slate-800">
                            {r.grade || "A"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {r.status === "pass" ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              <CheckCircle2 size={11} /> PASS
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                              <XCircle size={11} /> FAIL
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => handlePrintReport(r)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-900 text-slate-900 hover:text-white transition cursor-pointer"
                          >
                            <Printer size={13} /> Print
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Feed (Visible on screens smaller than md) */}
            <div className="block md:hidden divide-y divide-slate-100">
              {results.map((r, i) => {
                const exam = r.exam || {};
                const pct = exam.totalMarks
                  ? Math.round((r.obtainedMarks / exam.totalMarks) * 100)
                  : 0;
                const isPass = r.status === "pass";
                return (
                  <div key={i} className="p-4 space-y-3 bg-white">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-800 text-sm truncate">
                          {exam.name || "Exam"}
                        </div>
                        <div className="text-xs font-medium text-slate-900 mt-0.5">
                          {exam.subject || "All Subjects"}
                        </div>
                      </div>
                      <div>
                        {isPass ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 shrink-0">
                            <CheckCircle2 size={11} /> PASS
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 shrink-0">
                            <XCircle size={11} /> FAIL
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-center">
                      <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400">Marks</div>
                        <div className="text-xs font-black text-slate-800 mt-0.5">
                          {r.obtainedMarks} / {exam.totalMarks || 100}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400">Percentage</div>
                        <div className="text-xs font-black text-slate-800 mt-0.5">
                          {pct}%
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400">Grade</div>
                        <div className="text-xs font-black text-slate-900 mt-0.5">
                          {r.grade || "A"}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handlePrintReport(r)}
                      className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-900 text-slate-900 hover:text-white transition cursor-pointer"
                    >
                      <Printer size={13} /> Print Report Card
                    </button>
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
