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
} from "lucide-react";

const studentNavItems = [
  { name: "Dashboard", path: "/student-portal", icon: <LayoutDashboard size={17} /> },
  { name: "Attendance", path: "/student-portal/attendance", icon: <CalendarCheck size={17} /> },
  { name: "Timetable", path: "/student-portal/timetable", icon: <Clock size={17} /> },
  { name: "Results", path: "/student-portal/results", icon: <FileSpreadsheet size={17} /> },
  { name: "Fee Challans", path: "/student-portal/fees", icon: <DollarSign size={17} /> },
  { name: "Notices", path: "/student-portal/notices", icon: <Megaphone size={17} /> },
  { name: "My Profile", path: "/student-portal/profile", icon: <User size={17} /> },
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
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6">
          <div className="flex items-center justify-between h-16 gap-3">
            {/* School Branding */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#326080]/10 border border-[#326080]/20 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                {displayLogo ? (
                  <img src={displayLogo} alt="Logo" className="w-full h-full object-cover" />
                ) : (
                  <School className="w-5 h-5 text-[#326080]" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate tracking-tight">
                    {schoolName || "Student Portal"}
                  </h1>
                  <span className="hidden sm:inline-flex items-center gap-0.5 text-[10px] font-semibold bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded-full border border-emerald-200">
                    <ShieldCheck size={11} /> Student
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium truncate">
                  Official Academic Portal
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
                    `flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-all ${
                      isActive
                        ? "bg-[#326080] text-white shadow-xs"
                        : "text-slate-600 hover:text-[#326080] hover:bg-slate-100/80"
                    }`
                  }
                >
                  {item.icon}
                  <span>{item.name}</span>
                </NavLink>
              ))}
            </nav>

            {/* Student Profile & Logout */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2.5 pl-2 sm:pl-3 border-l border-slate-200">
                <div className="w-9 h-9 rounded-full bg-[#326080]/10 border border-[#326080]/30 flex items-center justify-center text-[#326080] font-bold text-xs overflow-hidden shrink-0">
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
                  <div className="text-xs font-bold text-slate-800 truncate max-w-[120px]">
                    {userName || "Student"}
                  </div>
                  <div className="text-[10px] text-slate-400">Portal Access</div>
                </div>
              </div>

              <button
                onClick={handleLogout}
                title="Sign Out"
                className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              >
                <LogOutIcon size={18} />
              </button>

              {/* Mobile Menu Toggle Button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1 animate-in fade-in slide-in-from-top-2 duration-150">
            {studentNavItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/student-portal"}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 text-xs font-semibold rounded-lg transition-all ${
                    isActive
                      ? "bg-[#326080] text-white"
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
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6">
        <Outlet />
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-slate-200 bg-white py-4 px-4 text-center text-xs text-slate-500">
        <p>
          &copy; {new Date().getFullYear()} {schoolName || "School ERP"}. Powered by{" "}
          <span className="font-semibold text-slate-700">Nullstack Solutions</span>
        </p>
      </footer>
    </div>
  );
}
