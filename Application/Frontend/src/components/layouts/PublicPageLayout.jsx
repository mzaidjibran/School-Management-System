import { useEffect } from "react";
import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { GraduationCap, ArrowLeft, LayoutDashboard, ShieldCheck, FileText, HelpCircle, Phone } from "lucide-react";
import { useAuth } from "../../pages/auth/useAuth.js";

export default function PublicPageLayout() {
  const { isLoggedIn, isStudent, isTeacher } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [location.pathname]);

  const handleReturn = () => {
    if (isLoggedIn) {
      if (isStudent) navigate("/student-portal");
      else if (isTeacher) navigate("/teacher-portal");
      else navigate("/");
    } else {
      navigate("/login");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between font-sans">
      {/* ── Top Navbar ── */}
      <header className="w-full bg-white border-b border-slate-200/90 sticky top-0 z-30 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link to="/login" className="flex items-center gap-2.5 group">
            <img
              src="/easysms-logo.svg"
              alt="EasySMS Logo"
              className="w-8 h-8 rounded-full shadow-xs group-hover:scale-105 transition-transform"
            />
            <div className="flex flex-col">
              <span className="font-extrabold text-sm text-slate-900 tracking-tight leading-none">
                EasySMS
              </span>
              <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider mt-0.5">
                Smart School ERP
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleReturn}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 hover:border-indigo-300 hover:text-indigo-600 transition-all cursor-pointer shadow-2xs"
          >
            {isLoggedIn ? (
              <>
                <LayoutDashboard size={14} className="text-indigo-600" />
                <span>Return to Dashboard</span>
              </>
            ) : (
              <>
                <ArrowLeft size={14} className="text-indigo-600" />
                <span>Back to Sign In</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* ── Main Content Area ── */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <Outlet />
      </main>

      {/* ── Footer ── */}
      <footer className="w-full bg-slate-900 border-t border-slate-800 text-slate-400 py-6 mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-slate-300 font-medium">
            <Link to="/terms-of-service" className="flex items-center gap-1 hover:text-white transition">
              <FileText size={12} className="text-indigo-400" />
              Terms of Service
            </Link>
            <span className="text-slate-600">•</span>
            <Link to="/privacy-policy" className="flex items-center gap-1 hover:text-white transition">
              <ShieldCheck size={12} className="text-indigo-400" />
              Privacy Policy
            </Link>
            <span className="text-slate-600">•</span>
            <Link to="/support" className="flex items-center gap-1 hover:text-white transition">
              <HelpCircle size={12} className="text-indigo-400" />
              Help &amp; Support
            </Link>
            <span className="text-slate-600">•</span>
            <Link to="/contact-us" className="flex items-center gap-1 hover:text-white transition">
              <Phone size={12} className="text-indigo-400" />
              Contact Us
            </Link>
          </div>
          <div className="text-slate-400 text-[11px]">
            &copy; {new Date().getFullYear()} EasySMS &bull; Powered by Nullstack Solutions
          </div>
        </div>
      </footer>
    </div>
  );
}
