import React from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import { FaPrint, FaClock, FaCheckCircle, FaCalendarCheck, FaTimesCircle } from "react-icons/fa";

const EXAM_TYPE_LABELS = {
  mid_term: "Mid Term Examination",
  final_term: "Final Term Examination",
  unit_test: "Monthly Unit Test",
  practical: "Practical Examination",
  quiz: "Classroom Quiz",
  Theory: "Theory Examination",
  Practical: "Practical Examination",
  Both: "Theory & Practical",
};

const STATUS_MAP = {
  scheduled: {
    label: "Scheduled",
    style: "bg-blue-50 text-blue-700 border border-blue-200",
    icon: <FaClock className="w-2.5 h-2.5" />,
  },
  ongoing: {
    label: "Ongoing",
    style: "bg-amber-50 text-amber-700 border border-amber-200",
    icon: <FaCalendarCheck className="w-2.5 h-2.5" />,
  },
  completed: {
    label: "Completed",
    style: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    icon: <FaCheckCircle className="w-2.5 h-2.5" />,
  },
  cancelled: {
    label: "Cancelled",
    style: "bg-rose-50 text-rose-700 border border-rose-200",
    icon: <FaTimesCircle className="w-2.5 h-2.5" />,
  },
};

export default function ExamNoticeModal({ exam, schoolName, schoolLogo, onClose }) {
  if (!exam) return null;

  const API_BASE = import.meta.env.VITE_API_BASE || "";
  const logoUrl = schoolLogo
    ? schoolLogo.startsWith("http")
      ? schoolLogo
      : `${API_BASE}${schoolLogo}`
    : null;

  const examTypeName = EXAM_TYPE_LABELS[exam.examType] || exam.examType || "Examination";
  const classNameStr = exam.class?.name
    ? `${exam.class.name}${exam.class.section ? ` (${exam.class.section})` : ""}`
    : "All Classes";

  const formattedDate = exam.examDate
    ? new Date(exam.examDate).toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "Date Pending";

  const examRefNo = `EXAM/SCH-${exam._id ? String(exam._id).slice(-6).toUpperCase() : "2026"}`;
  const issueDateStr = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const defaultInstructions = [
    "1. All candidates must report to their designated examination hall at least 15 minutes prior to paper commencement.",
    "2. Entry into the examination hall requires an official Student ID Card and Roll Number Slip.",
    "3. Mobile phones, smart wristwatches, unauthorized notes, and electronic devices are strictly prohibited inside the hall.",
    "4. Candidates must bring their own complete stationery (pens, geometry kits, calculators if permitted); borrowing is strictly forbidden.",
    "5. Any attempt to use unfair means (malpractice) will result in immediate disqualification and cancellation of the paper.",
  ];

  const customInstructions = exam.instructions
    ? exam.instructions
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const instructionsToRender = customInstructions.length > 0 ? customInstructions : defaultInstructions;

  const handlePrint = () => {
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${exam.name} - Official Examination Notice</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 12mm 15mm;
            }
            * {
              box-sizing: border-box;
            }
            body {
              font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
              color: #0f172a;
              margin: 0;
              padding: 0;
              background: #ffffff;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            .notice-sheet {
              border: 2px solid #0f172a;
              border-radius: 8px;
              padding: 28px 32px;
              position: relative;
              background: #ffffff;
            }
            .watermark {
              position: absolute;
              top: 50%;
              left: 50%;
              transform: translate(-50%, -50%) rotate(-30deg);
              font-size: 64px;
              font-weight: 900;
              color: rgba(15, 23, 42, 0.03);
              text-transform: uppercase;
              pointer-events: none;
              white-space: nowrap;
              z-index: 0;
            }
            /* Header */
            .header {
              display: flex;
              align-items: center;
              justify-content: space-between;
              border-bottom: 2px solid #0f172a;
              padding-bottom: 16px;
              margin-bottom: 18px;
              position: relative;
              z-index: 1;
            }
            .header-left {
              display: flex;
              align-items: center;
              gap: 16px;
            }
            .school-logo {
              width: 64px;
              height: 64px;
              object-fit: cover;
              border-radius: 50%;
              border: 2px solid #0f172a;
            }
            .logo-placeholder {
              width: 64px;
              height: 64px;
              border-radius: 50%;
              background: #0f172a;
              color: #ffffff;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 26px;
              font-weight: 800;
            }
            .school-meta h1 {
              font-size: 20px;
              font-weight: 900;
              color: #0f172a;
              margin: 0;
              text-transform: uppercase;
              letter-spacing: -0.5px;
            }
            .school-meta p {
              margin: 3px 0 0 0;
              font-size: 11px;
              font-weight: 700;
              color: #475569;
              text-transform: uppercase;
              letter-spacing: 1.5px;
            }
            .header-right {
              text-align: right;
              font-size: 11px;
              color: #334155;
              line-height: 1.5;
            }
            .header-right strong {
              color: #0f172a;
            }

            /* Title Banner */
            .title-banner {
              background: #f8fafc;
              border: 1px solid #cbd5e1;
              border-left: 5px solid #0f172a;
              padding: 12px 18px;
              border-radius: 6px;
              margin-bottom: 20px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              position: relative;
              z-index: 1;
            }
            .exam-headline {
              font-size: 17px;
              font-weight: 800;
              color: #0f172a;
              margin: 0 0 3px 0;
            }
            .exam-category {
              font-size: 11px;
              font-weight: 600;
              color: #64748b;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .exam-badge {
              display: inline-block;
              padding: 4px 10px;
              border-radius: 4px;
              font-size: 10px;
              font-weight: 800;
              text-transform: uppercase;
              letter-spacing: 1px;
              background: #0f172a;
              color: #ffffff;
            }

            /* Table */
            .spec-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 22px;
              position: relative;
              z-index: 1;
            }
            .spec-table td {
              padding: 10px 14px;
              border: 1px solid #cbd5e1;
              font-size: 12px;
            }
            .spec-table .col-lbl {
              width: 23%;
              background: #f8fafc;
              font-weight: 700;
              color: #475569;
              text-transform: uppercase;
              font-size: 10px;
              letter-spacing: 0.5px;
            }
            .spec-table .col-val {
              width: 27%;
              font-weight: 700;
              color: #0f172a;
            }

            /* Instructions */
            .instructions-box {
              border: 1px solid #cbd5e1;
              border-radius: 6px;
              padding: 14px 18px;
              background: #ffffff;
              margin-bottom: 25px;
              position: relative;
              z-index: 1;
            }
            .instructions-title {
              margin: 0 0 8px 0;
              font-size: 11px;
              font-weight: 800;
              color: #0f172a;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            .instructions-list {
              margin: 0;
              padding-left: 0;
              list-style-type: none;
              font-size: 11px;
              color: #334155;
              line-height: 1.7;
            }
            .instructions-list li {
              margin-bottom: 4px;
            }

            /* Signatures */
            .signatures-row {
              display: flex;
              justify-content: space-between;
              align-items: flex-end;
              margin-top: 40px;
              padding-top: 15px;
              position: relative;
              z-index: 1;
            }
            .sig-block {
              text-align: center;
              width: 175px;
            }
            .sig-line {
              border-bottom: 1.5px solid #0f172a;
              height: 35px;
              margin-bottom: 6px;
            }
            .sig-title {
              font-size: 10px;
              font-weight: 800;
              color: #0f172a;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .sig-sub {
              font-size: 9px;
              color: #64748b;
              margin-top: 2px;
            }

            /* Footer Note */
            .footer-note {
              text-align: center;
              font-size: 9px;
              color: #94a3b8;
              margin-top: 25px;
              padding-top: 8px;
              border-top: 1px dashed #cbd5e1;
              position: relative;
              z-index: 1;
            }
          </style>
        </head>
        <body>
          <div class="notice-sheet">
            <div class="watermark">${schoolName || "EXAMINATION"}</div>

            <!-- Header -->
            <div class="header">
              <div class="header-left">
                ${
                  logoUrl
                    ? `<img src="${logoUrl}" class="school-logo" alt="Logo" />`
                    : `<div class="logo-placeholder">${(schoolName || "S")[0]?.toUpperCase()}</div>`
                }
                <div class="school-meta">
                  <h1>${schoolName || "School Examination Board"}</h1>
                  <p>Official Examination Notification & Date Sheet</p>
                </div>
              </div>
              <div class="header-right">
                <div>Ref: <strong>${examRefNo}</strong></div>
                <div>Date: <strong>${issueDateStr}</strong></div>
                <div>Session: <strong>${exam.session || "2026-2027"}</strong></div>
              </div>
            </div>

            <!-- Title Banner -->
            <div class="title-banner">
              <div>
                <div class="exam-headline">${exam.name}</div>
                <div class="exam-category">${examTypeName} • Class ${classNameStr}</div>
              </div>
              <div>
                <span class="exam-badge">${exam.status || "Scheduled"}</span>
              </div>
            </div>

            <!-- Specification Table -->
            <table class="spec-table">
              <tr>
                <td class="col-lbl">Subject</td>
                <td class="col-val">${exam.subject}</td>
                <td class="col-lbl">Class & Section</td>
                <td class="col-val">${classNameStr}</td>
              </tr>
              <tr>
                <td class="col-lbl">Examination Date</td>
                <td class="col-val">${formattedDate}</td>
                <td class="col-lbl">Timing / Duration</td>
                <td class="col-val">${exam.startTime || "Morning Session"} ${exam.duration ? `(${exam.duration} Mins)` : ""}</td>
              </tr>
              <tr>
                <td class="col-lbl">Maximum Marks</td>
                <td class="col-val">${exam.totalMarks} Marks</td>
                <td class="col-lbl">Passing Marks</td>
                <td class="col-val">${exam.passingMarks} Marks (${Math.round((exam.passingMarks / exam.totalMarks) * 100)}%)</td>
              </tr>
              <tr>
                <td class="col-lbl">Examination Venue</td>
                <td class="col-val" colspan="3">${exam.venue || "Main Examination Hall / Allocated Classroom"}</td>
              </tr>
            </table>

            <!-- Candidate Guidelines -->
            <div class="instructions-box">
              <div class="instructions-title">Mandatory Rules & Instructions for Candidates:</div>
              <ul class="instructions-list">
                ${instructionsToRender.map((ins) => `<li>${ins}</li>`).join("")}
              </ul>
            </div>

            <!-- Signatures -->
            <div class="signatures-row">
              <div class="sig-block">
                <div class="sig-line"></div>
                <div class="sig-title">Controller of Exams</div>
                <div class="sig-sub">Examination Department</div>
              </div>
              <div class="sig-block">
                <div class="sig-line"></div>
                <div class="sig-title">Class Incharge</div>
                <div class="sig-sub">Subject / Faculty</div>
              </div>
              <div class="sig-block">
                <div class="sig-line"></div>
                <div class="sig-title">Principal & Seal</div>
                <div class="sig-sub">Authorized Signatory</div>
              </div>
            </div>

            <!-- Footer -->
            <div class="footer-note">
              This document is an official examination schedule issued by ${schoolName || "the School Administration"}. Valid without alteration.
            </div>
          </div>
        </body>
      </html>
    `;

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Please allow popups to print notice");
      return;
    }
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 350);
  };

  const statusStyle = STATUS_MAP[exam.status] || {
    label: exam.status,
    style: "bg-slate-100 text-slate-700",
    icon: null,
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden my-auto border border-slate-200 animate-in fade-in duration-200">
        {/* Notice Header - Clean Executive White */}
        <div className="bg-white border-b border-slate-200 px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-slate-50 border-2 border-slate-200 p-0.5 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt="School Logo"
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <span className="text-xl font-bold font-serif text-slate-800">
                  {(schoolName || "S")[0]?.toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 leading-tight tracking-tight uppercase">
                {schoolName || "Punjab Public High School"}
              </h2>
              <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mt-0.5">
                Official Examination Notice & Schedule
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 flex items-center justify-center transition cursor-pointer"
            title="Close"
          >
            ✕
          </button>
        </div>

        {/* Notice Body */}
        <div className="p-6 space-y-5 bg-white">
          {/* Main Title & Status */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  {examTypeName}
                </span>
                <span className="text-xs text-slate-400 font-mono">Ref: {examRefNo}</span>
              </div>
              <h3 className="text-xl font-black text-slate-900 mt-1.5">
                {exam.name}
              </h3>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${statusStyle.style}`}
            >
              {statusStyle.icon} {statusStyle.label}
            </span>
          </div>

          {/* Grid Information (Clean White Cards) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-50/70 p-3.5 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">
                Class & Section
              </span>
              <span className="font-bold text-slate-900 text-sm mt-1 block">
                {classNameStr}
              </span>
            </div>

            <div className="bg-slate-50/70 p-3.5 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">
                Subject
              </span>
              <span className="font-bold text-slate-900 text-sm mt-1 block">
                {exam.subject}
              </span>
            </div>

            <div className="bg-slate-50/70 p-3.5 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">
                Exam Date
              </span>
              <span className="font-bold text-slate-900 text-sm mt-1 block">
                {exam.examDate
                  ? new Date(exam.examDate).toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "—"}
              </span>
            </div>

            <div className="bg-slate-50/70 p-3.5 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">
                Time / Duration
              </span>
              <span className="font-bold text-slate-900 text-sm mt-1 block">
                {exam.startTime || "Morning Session"}{" "}
                {exam.duration ? `(${exam.duration}m)` : ""}
              </span>
            </div>

            <div className="bg-slate-50/70 p-3.5 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">
                Total Marks
              </span>
              <span className="font-bold text-slate-900 text-sm mt-1 block">
                {exam.totalMarks} Marks
              </span>
            </div>

            <div className="bg-slate-50/70 p-3.5 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">
                Passing Marks
              </span>
              <span className="font-bold text-emerald-700 text-sm mt-1 block">
                {exam.passingMarks} Marks ({Math.round((exam.passingMarks / exam.totalMarks) * 100)}%)
              </span>
            </div>

            <div className="bg-slate-50/70 p-3.5 rounded-xl border border-slate-200 shadow-2xs col-span-2 sm:col-span-3">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">
                Exam Venue / Hall
              </span>
              <span className="font-medium text-slate-800 text-xs mt-1 block">
                {exam.venue || "Main Examination Hall / Allocated Classroom"}
              </span>
            </div>
          </div>

          {/* Instructions Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
            <span className="font-bold text-slate-900 text-xs uppercase tracking-wider block mb-2">
              Rules & Candidate Guidelines:
            </span>
            <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4 font-normal leading-relaxed">
              {instructionsToRender.map((ins, i) => (
                <li key={i}>{ins}</li>
              ))}
            </ul>
          </div>

          {/* Signatures Preview Block */}
          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-200 text-center text-xs">
            <div>
              <div className="h-6 border-b border-slate-300 w-24 mx-auto mb-1"></div>
              <p className="text-[10px] font-bold text-slate-700 uppercase">Exam Incharge</p>
            </div>
            <div>
              <div className="h-6 border-b border-slate-300 w-24 mx-auto mb-1"></div>
              <p className="text-[10px] font-bold text-slate-700 uppercase">Class Teacher</p>
            </div>
            <div>
              <div className="h-6 border-b border-slate-300 w-24 mx-auto mb-1"></div>
              <p className="text-[10px] font-bold text-slate-700 uppercase">Principal & Seal</p>
            </div>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-semibold text-slate-700 transition cursor-pointer shadow-2xs"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-2 cursor-pointer active:scale-98"
          >
            <FaPrint className="w-3.5 h-3.5" /> Print Official Notice
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
