import { Link } from "react-router-dom";
import { useAuth } from "../../pages/auth/useAuth.js";

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const { schoolName, schoolLogo } = useAuth();
  const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

  return (
    <footer className="w-full border-t border-slate-200 bg-white mt-auto">
      <div className="w-full px-4 sm:px-6 py-3.5">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-500">
          {/* Left: School branding */}
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center font-semibold text-xs overflow-hidden shrink-0">
              {schoolLogo ? (
                <img
                  src={schoolLogo.startsWith("http") ? schoolLogo : `${API_BASE}${schoolLogo}`}
                  alt="School Logo"
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src="/easysms-logo.svg"
                  alt="EasySMS Logo"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <span className="font-medium text-slate-800">
              {schoolName || "Punjab Public High School"}
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-[11px] text-slate-400">
              © {currentYear} All rights reserved
            </span>
          </div>

          {/* Center: Quick links */}
          <div className="flex items-center gap-4 text-xs">
            <Link
              to="/privacy-policy"
              className="text-slate-500 hover:text-slate-900 transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              to="/terms-of-service"
              className="text-slate-500 hover:text-slate-900 transition-colors"
            >
              Terms
            </Link>
            <Link
              to="/support"
              className="text-slate-500 hover:text-slate-900 transition-colors"
            >
              Support
            </Link>
            <Link
              to="/contact-us"
              className="text-slate-500 hover:text-slate-900 transition-colors"
            >
              Contact
            </Link>
          </div>

          {/* Right: Credits */}
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <span className="font-mono px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600 font-medium">
              v1.0.0
            </span>
            <span>
              Powered by{" "}
              <span className="text-slate-700 font-medium">
                Null Stack Solutions
              </span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
