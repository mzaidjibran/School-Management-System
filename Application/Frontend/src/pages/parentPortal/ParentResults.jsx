import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { getParentResults } from "../../Api/Parent_Portal_Api.js";
import ChildSelectorBar, {
  getInitialChildId,
  resolveMediaUrl,
} from "./ChildSelectorBar.jsx";
import {
  FileSpreadsheet,
  Award,
  CheckCircle2,
  XCircle,
  Printer,
  Calendar,
  AlertCircle,
  TrendingUp,
} from "lucide-react";

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export default function ParentResults() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedChildId, setSelectedChildId] = useState(() =>
    getInitialChildId(searchParams, false),
  );
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadResults(selectedChildId);
  }, [selectedChildId]);

  const loadResults = async (cid) => {
    try {
      setLoading(true);
      setError(null);
      const res = await getParentResults(cid);
      setData(res);
      if (!cid && res?.child?.id) {
        setSelectedChildId(res.child.id);
      }
    } catch (err) {
      setError(err.message || "Failed to load exam results");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectChild = (cid) => {
    setSelectedChildId(cid);
    setSearchParams({ child: cid });
  };

  const handlePrintReport = (result) => {
    if (!result || !data) return;
    const { child, branding = {} } = data;
    const exam = result.exam || {};
    const brand = branding.schoolBrandColor || "#1a446c";
    const logoUrl = resolveMediaUrl(branding.schoolLogo);
    const stampUrl = resolveMediaUrl(branding.schoolStamp);
    const photoUrl = resolveMediaUrl(child.profileImage);
    const pct = exam.totalMarks
      ? Math.round((result.obtainedMarks / exam.totalMarks) * 100)
      : 0;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Report Card - ${esc(child.name)}</title>
          <style>
            @page { size: A4 portrait; margin: 14mm; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; margin: 0; }
            .report-card { border: 2px solid ${brand}; padding: 24px; border-radius: 10px; }
            .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid ${brand}; padding-bottom: 14px; margin-bottom: 18px; }
            .school-info { display: flex; align-items: center; gap: 14px; }
            .logo { width: 56px; height: 56px; object-fit: contain; border-radius: 6px; }
            .school-name { font-size: 20px; font-weight: 800; color: ${brand}; margin: 0; }
            .school-sub { font-size: 11px; color: #64748b; margin: 3px 0 0; }
            .student-box { display: flex; align-items: center; justify-content: space-between; background: #f8fafc; border: 1px solid #e2e8f0; padding: 14px; border-radius: 8px; margin-bottom: 20px; }
            .student-details { font-size: 12.5px; line-height: 1.7; }
            .student-photo { width: 70px; height: 82px; object-fit: cover; border: 1px solid #cbd5e1; border-radius: 6px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 22px; font-size: 12.5px; }
            th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
            th { background: ${brand}; color: #fff; font-weight: 700; }
            .center { text-align: center; }
            .badge-pass { background: #dcfce7; color: #166534; font-weight: 700; padding: 3px 8px; border-radius: 4px; display: inline-block; }
            .badge-fail { background: #fee2e2; color: #991b1b; font-weight: 700; padding: 3px 8px; border-radius: 4px; display: inline-block; }
            .footer-sig { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 56px; }
            .sig-line { width: 165px; border-top: 1px dashed #94a3b8; text-align: center; font-size: 11px; font-weight: 600; padding-top: 6px; color: #475569; }
            .stamp { height: 46px; object-fit: contain; display: block; margin: 0 auto 4px; }
          </style>
        </head>
        <body>
          <div class="report-card">
            <div class="header">
              <div class="school-info">
                ${logoUrl ? `<img class="logo" src="${logoUrl}" />` : ""}
                <div>
                  <h1 class="school-name">${esc(branding.schoolName || "EasySMS School")}</h1>
                  <p class="school-sub">${esc(branding.schoolAddress || "Official Student Examination Report Card")}</p>
                </div>
              </div>
              <div style="text-align:right; font-size:11px; color:#64748b;">
                Issued: ${new Date().toLocaleDateString()}
              </div>
            </div>

            <div class="student-box">
              <div class="student-details">
                <div><strong>Student Name:</strong> ${esc(child.name)}</div>
                <div><strong>Roll Number:</strong> ${esc(child.rollNumber)} · <strong>Class:</strong> ${esc(child.className)} (${esc(child.section)})</div>
                <div><strong>Examination:</strong> ${esc(exam.name)}</div>
              </div>
              ${photoUrl ? `<img class="student-photo" src="${photoUrl}" />` : ""}
            </div>

            <table>
              <thead>
                <tr>
                  <th>Subject</th>
                  <th class="center">Total</th>
                  <th class="center">Passing</th>
                  <th class="center">Obtained</th>
                  <th class="center">%</th>
                  <th class="center">Grade</th>
                  <th class="center">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>${esc(exam.subject || "Subject")}</strong></td>
                  <td class="center">${exam.totalMarks || 100}</td>
                  <td class="center">${exam.passingMarks || 40}</td>
                  <td class="center"><strong>${result.obtainedMarks}</strong></td>
                  <td class="center">${pct}%</td>
                  <td class="center"><strong>${esc(result.grade || "—")}</strong></td>
                  <td class="center">
                    <span class="${result.status === "pass" ? "badge-pass" : "badge-fail"}">
                      ${esc((result.status || "").toUpperCase())}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>

            ${
              result.remarks
                ? `<div style="font-size:12px; color:#475569; margin-bottom:16px;"><strong>Remarks:</strong> ${esc(result.remarks)}</div>`
                : ""
            }

            <div class="footer-sig">
              <div class="sig-line">Class Teacher</div>
              <div style="text-align:center;">
                ${stampUrl ? `<img class="stamp" src="${stampUrl}" />` : ""}
                <div class="sig-line">Principal / Stamp</div>
              </div>
            </div>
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
        <h3 className="font-bold text-base mb-1">Results Error</h3>
        <p className="text-xs text-red-600 mb-4">{error}</p>
        <button
          onClick={() => loadResults(selectedChildId)}
          className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const { child, children, summary, results = [] } = data;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
          Exam Results &amp; Report Cards
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Academic grades and printable report cards for{" "}
          <strong className="text-slate-700">{child.name}</strong> (
          {child.className})
        </p>
      </div>

      <ChildSelectorBar
        childrenList={children}
        selectedChildId={child.id}
        onSelectChild={handleSelectChild}
      />

      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <FileSpreadsheet
                size={15}
                className="text-slate-500 stroke-[1.75]"
              />
              <span>Total Exams</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {summary.totalExams}
            </div>
            <div className="text-xs text-slate-500">Published results</div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <CheckCircle2
                size={15}
                className="text-slate-500 stroke-[1.75]"
              />
              <span>Passed</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {summary.passedExams}
            </div>
            <div className="text-xs font-semibold text-emerald-600">
              Cleared papers
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <XCircle size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Failed</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {summary.failedExams}
            </div>
            <div className="text-xs font-semibold text-rose-600">
              Needs attention
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <TrendingUp size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Overall Average</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {summary.averageScore > 0 ? `${summary.averageScore}%` : "—"}
            </div>
            <div className="text-xs font-semibold text-blue-600">
              Cumulative score
            </div>
          </div>
        </div>
      </div>

      {/* ── Results List ── */}
      {results.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center text-xs text-slate-400">
          <Award className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          No exam marks entered for {child.name} yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {results.map((r) => {
            const exam = r.exam || {};
            const total = exam.totalMarks || 100;
            const pct = Math.round((r.obtainedMarks / total) * 100);
            const passed = r.status === "pass";

            return (
              <div
                key={r._id}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-indigo-600 uppercase tracking-wide">
                      {exam.subject || "Exam"}
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {exam.name || "Assessment"}
                    </h3>
                    {exam.examDate && (
                      <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Calendar size={11} />{" "}
                        {new Date(exam.examDate).toLocaleDateString()}
                      </div>
                    )}
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                      passed
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-rose-50 text-rose-700 border-rose-200"
                    }`}
                  >
                    {passed ? "PASS" : "FAIL"} · {r.grade || "—"}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-xl p-3 border border-slate-100 text-center">
                  <div>
                    <div className="text-[10px] text-slate-500">Obtained</div>
                    <div className="text-sm font-bold text-slate-900">
                      {r.obtainedMarks} / {total}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Percentage</div>
                    <div className="text-sm font-bold text-slate-900">
                      {pct}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Passing</div>
                    <div className="text-sm font-bold text-slate-900">
                      {exam.passingMarks || 40}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handlePrintReport(r)}
                  className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
                >
                  <Printer size={13} /> Print Official Report Card
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
