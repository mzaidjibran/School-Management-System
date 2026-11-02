import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth.js";
import { logOut } from "../../Api/Auth_Api.js";
import toast from "react-hot-toast";
import {
  LayoutDashboard,
  CalendarCheck,
  Clock,
  FileSpreadsheet,
  DollarSign,
  Megaphone,
  User,
  LogOut as LogOutIcon,
  Menu,
  X,
  School,
  ShieldCheck,
  ClipboardCheck,
} from "lucide-react";

const studentNavItems = [
  { name: "Dashboard", path: "/student-portal", icon: <LayoutDashboard size={15} /> },
  { name: "Bio-Data Form", path: "/student-portal/biodata", icon: <ClipboardCheck size={15} /> },
  { name: "Attendance", path: "/student-portal/attendance", icon: <CalendarCheck size={15} /> },
  { name: "Timetable", path: "/student-portal/timetable", icon: <Clock size={15} /> },
  { name: "Results", path: "/student-portal/results", icon: <FileSpreadsheet size={15} /> },
  { name: "Fee Challans", path: "/student-portal/fees", icon: <DollarSign size={15} /> },
  { name: "Notices", path: "/student-portal/notices", icon: <Megaphone size={15} /> },
  { name: "My Profile", path: "/student-portal/profile", icon: <User size={15} /> },
];

export default function StudentPortalLayout() {
  const { userName, userImage, schoolName, schoolLogo } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logOut();
      toast.success("Logged out successfully");
      navigate("/login");
    } catch {
      navigate("/login");
    }
  };

  const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";
  const displayLogo = schoolLogo
    ? schoolLogo.startsWith("http")
      ? schoolLogo
      : `${API_BASE}${schoolLogo}`
    : null;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* ── Top Header ── */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-2xs">
        <div className="w-full px-3 sm:px-6">
          <div className="flex items-center justify-between h-14 gap-3">
            {/* School Branding */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded bg-slate-900 text-white flex items-center justify-center shrink-0 overflow-hidden font-semibold text-xs border border-slate-800">
                {displayLogo ? (
                  <img src={displayLogo} alt="Logo" className="w-full h-full object-cover" />
                ) : (
                  <span>{(schoolName || "S")[0].toUpperCase()}</span>
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-xs sm:text-sm font-semibold text-slate-900 truncate tracking-tight">
                    {schoolName || "Student Portal"}
                  </h1>
                  <span className="hidden sm:inline-flex items-center gap-0.5 text-[10px] font-medium bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded border border-slate-200">
                    <ShieldCheck size={11} /> Student
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 font-normal truncate">
                  Academic Portal
                </p>
              </div>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-1">
              {studentNavItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/student-portal"}
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      isActive
                        ? "bg-slate-900 text-white shadow-2xs"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70"
                    }`
                  }
                >
                  <span className="shrink-0">{item.icon}</span>
                  <span>{item.name}</span>
                </NavLink>
              ))}
            </nav>

            {/* Student Profile & Logout */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-slate-200">
                <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 font-medium text-xs overflow-hidden shrink-0">
                  {userImage ? (
                    <img
                      src={userImage.startsWith("http") ? userImage : `${API_BASE}${userImage}`}
                      alt="Student"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    userName ? userName.charAt(0).toUpperCase() : "S"
                  )}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-medium text-slate-800 truncate max-w-[120px]">
                    {userName || "Student"}
                  </div>
                </div>
              </div>

              <button
                onClick={handleLogout}
                title="Sign Out"
                className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
              >
                <LogOutIcon size={16} />
              </button>

              {/* Mobile Menu Toggle Button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-1.5 text-slate-600 hover:bg-slate-100 rounded"
              >
                {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-3 py-2 space-y-0.5">
            {studentNavItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/student-portal"}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded transition-colors ${
                    isActive
                      ? "bg-slate-900 text-white"
                      : "text-slate-700 hover:bg-slate-100"
                  }`
                }
              >
                {item.icon}
                <span>{item.name}</span>
              </NavLink>
            ))}
          </div>
        )}
      </header>

      {/* ── Main Body Content ── */}
      <main className="flex-1 w-full p-2.5 sm:p-4">
        <Outlet />
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-slate-200 bg-white py-3 px-4 text-center text-xs text-slate-500">
        <p>
          &copy; {new Date().getFullYear()} {schoolName || "School ERP"}. Powered by{" "}
          <span className="font-medium text-slate-800">Null Stack Solutions</span>
        </p>
      </footer>
    </div>
  );
}
