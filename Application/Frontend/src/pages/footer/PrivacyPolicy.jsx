import React from "react";
import { Shield, Eye, Lock, FileText, CheckCircle2 } from "lucide-react";

export default function PrivacyPolicy() {
  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      <div className="bg-white rounded-md border border-slate-100/85 shadow-sm p-6 sm:p-8 space-y-6">
        
        {/* Header */}
        <div className="flex items-center gap-3 pb-6 border-b border-slate-100">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-md">
            <Shield size={26} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">Privacy Policy</h1>
            <p className="text-xs text-slate-400 font-semibold mt-0.5">Last Updated: July 2026</p>
          </div>
        </div>

        {/* Intro */}
        <p className="text-sm text-slate-500 leading-relaxed">
          Welcome to the School ERP platform powered by <strong className="text-slate-800 font-semibold">Nullstack Solutions</strong>. We value your privacy and are committed to safeguarding the digital infrastructure and confidential records of our client institutions, students, teachers, parents, and administrative staff. This policy outlines how Nullstack Solutions processes, protects, and maintains institutional data.
        </p>

        {/* Core sections */}
        <div className="space-y-6">
          <div className="space-y-2">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Eye size={16} className="text-indigo-500" /> 1. Data Collection
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Nullstack Solutions provides cloud infrastructure that processes data submitted by authorized school administrators, including academic profiles (names, identification numbers, birth dates), contact details, attendance records, exam results, and fee ledger summaries.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Lock size={16} className="text-indigo-500" /> 2. Data Security & Storage
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              All institutional databases and file attachments are stored securely on hardened, encrypted cloud infrastructure. Sensitive credentials and user passwords are protected using industry-standard hashing algorithms (bcrypt) with strict role-based access control.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <FileText size={16} className="text-indigo-500" /> 3. Data Usage & Confidentiality
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              School data is strictly utilized to operate and power ERP modules: student attendance tracking, fee challan generation, exam gazettes, timetable management, and circular broadcasts. Nullstack Solutions never sells or distributes client institution records to third-party advertisers.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <CheckCircle2 size={16} className="text-indigo-500" /> 4. User Rights & Data Integrity
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Authorized users maintain the right to view, correct, and audit their records via administrative permissions. All major administrative data modifications are audit-logged for security and accountability.
            </p>
          </div>
        </div>

        {/* Subtle note */}
        <div className="mt-8 p-4 bg-slate-50 border border-slate-100 rounded-md text-xs text-slate-400 font-semibold italic text-center">
          For any privacy inquiries or data protection concerns, please contact Nullstack Solutions Developer Support at nullsatcksloutions@gmail.com.
        </div>
      </div>
    </div>
  );
}
