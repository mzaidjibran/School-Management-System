import React from "react";
import { FileText, ClipboardList, AlertOctagon, UserX, ShieldAlert } from "lucide-react";

export default function TermsOfService() {
  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      <div className="bg-white rounded-md border border-slate-100/85 shadow-sm p-6 sm:p-8 space-y-6">
        
        {/* Header */}
        <div className="flex items-center gap-3 pb-6 border-b border-slate-100">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-md">
            <ClipboardList size={26} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">Terms of Service</h1>
            <p className="text-xs text-slate-400 font-semibold mt-0.5">Last Updated: July 2026</p>
          </div>
        </div>

        {/* Intro */}
        <p className="text-sm text-slate-500 leading-relaxed">
          These Terms of Service govern your access to and use of the School ERP software portal provided by <strong className="text-slate-800 font-semibold">Nullstack Solutions</strong>. By logging into, browsing, or utilizing the platform, institutions, administrators, staff, and authorized users agree to comply with these terms.
        </p>

        {/* Core sections */}
        <div className="space-y-6">
          <div className="space-y-2">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <FileText size={16} className="text-indigo-500" /> 1. Acceptance & Authorized Access
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              This system is licensed by Nullstack Solutions exclusively for authorized educational institutions, registered students, teachers, administrators, and staff. Unauthorized access, account sharing, or credential misuse is strictly prohibited and subject to legal action.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <ShieldAlert size={16} className="text-indigo-500" /> 2. Account Security & Credential Protection
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Users are strictly responsible for maintaining password secrecy. Any administrative action performed under a logged-in session is legally attributable to that user account. Report compromised credentials immediately to Nullstack Solutions Developer Support.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <AlertOctagon size={16} className="text-indigo-500" /> 3. System Integrity & Code of Conduct
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              You agree not to bypass software authentication filters, attempt SQL/NoSQL injection, upload malicious scripts, or tamper with database records. Nullstack Solutions actively monitors and audit-logs all operational interactions for system integrity.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <UserX size={16} className="text-indigo-500" /> 4. Service Maintenance & SLA
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Nullstack Solutions reserves the right to perform scheduled server maintenance, security patches, schema updates, or suspend accounts that violate licensing terms to ensure overall system reliability and cloud stability.
            </p>
          </div>
        </div>

        {/* Subtle note */}
        <div className="mt-8 p-4 bg-slate-50 border border-slate-100 rounded-md text-xs text-slate-400 font-semibold italic text-center">
          For software licensing, developer agreements, or technical support, contact Nullstack Solutions at nullsatcksloutions@gmail.com.
        </div>
      </div>
    </div>
  );
}
