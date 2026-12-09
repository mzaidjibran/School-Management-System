import { useState, useRef, useEffect } from "react";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/useAuth.js";
import { logOut } from "../../Api/Auth_Api.js";
import { usePwaInstall } from "../../hooks/usePwaInstall.js";
import toast from "react-hot-toast";
import {
  LayoutDashboard,
  CalendarCheck,
  BookOpen,
  FileSpreadsheet,
  Receipt,
  CalendarOff,
  Megaphone,
  User,
  LogOut as LogOutIcon,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  Users,
  Download,
} from "lucide-react";

const mainNavItems = [
  {
    name: "Overview",
    path: "/parent-portal",
    icon: <LayoutDashboard size={18} />,
  },
  {
    name: "Attendance",
    path: "/parent-portal/attendance",
    icon: <CalendarCheck size={18} />,
  },
  {
    name: "Homework",
    path: "/parent-portal/homework",
    icon: <BookOpen size={18} />,
  },
  {
    name: "Results",
    path: "/parent-portal/results",
    icon: <FileSpreadsheet size={18} />,
  },
  { name: "Fees", path: "/parent-portal/fees", icon: <Receipt size={18} /> },
];

const secondaryNavItems = [
  {
    name: "Leave Requests",
    path: "/parent-portal/leaves",
    icon: <CalendarOff size={18} />,
  },
  {
    name: "Circulars",
    path: "/parent-portal/notices",
    icon: <Megaphone size={18} />,
  },
  {
    name: "Guardian Profile",
    path: "/parent-portal/profile",
    icon: <User size={18} />,
  },
];

export default function ParentPortalLayout() {
  const { userName, schoolName, schoolLogo } = useAuth();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [moreDropdownOpen, setMoreDropdownOpen] = useState(false);
  const moreDropdownRef = useRef(null);
  const { isInstalled, installApp } = usePwaInstall();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        moreDropdownRef.current &&
        !moreDropdownRef.current.contains(e.target)
      ) {
        setMoreDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      sessionStorage.removeItem("parentSelectedChildId");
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
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800 antialiased selection:bg-slate-900 selection:text-white">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs">
        <div className="w-full max-w-7xl mx-auto px-3 sm:px-6">
          <div className="flex items-center justify-between h-14 sm:h-16 gap-3">
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0 overflow-hidden font-bold text-xs border border-slate-800 shadow-2xs">
                {displayLogo ? (
                  <img
                    src={displayLogo}
                    alt="Logo"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src="/easysms-logo.svg"
                    alt="EasySMS"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="shrink-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight">
                    Parent Portal
                  </h1>
                  <span className="inline-flex items-center gap-0.5 text-[9px] sm:text-[10px] font-semibold bg-indigo-50 text-indigo-700 px-1.5 py-0.2 rounded-full border border-indigo-200">
                    <Users size={10} /> Guardian
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 font-medium truncate max-w-[160px] sm:max-w-[220px]">
                  {schoolName || "EasySMS Family Portal"}
                </p>
              </div>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-1">
              {mainNavItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/parent-portal"}
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                      isActive
                        ? "bg-slate-900 text-white shadow-2xs"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
                    }`
                  }
                >
                  <span className="shrink-0">{item.icon}</span>
                  <span>{item.name}</span>
                </NavLink>
              ))}

              {/* Desktop "More" Dropdown */}
              <div className="relative" ref={moreDropdownRef}>
                <button
                  type="button"
                  onClick={() => setMoreDropdownOpen((prev) => !prev)}
                  className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    secondaryNavItems
                      .filter((i) => i.name !== "Guardian Profile")
                      .some((s) => location.pathname.startsWith(s.path))
                      ? "bg-slate-900 text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
                  }`}
                >
                  <span>More</span>
                  <ChevronDown
                    size={14}
                    className={`transition-transform duration-150 ${moreDropdownOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {moreDropdownOpen && (
                  <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                    {secondaryNavItems
                      .filter((item) => item.name !== "Guardian Profile")
                      .map((item) => {
                        const isActive = location.pathname.startsWith(
                          item.path,
                        );
                        return (
                          <NavLink
                            key={item.path}
                            to={item.path}
                            onClick={() => setMoreDropdownOpen(false)}
                            className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold transition-colors ${
                              isActive
                                ? "bg-slate-100 text-slate-900 font-bold"
                                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                            }`}
                          >
                            <span className="text-slate-500 shrink-0">
                              {item.icon}
                            </span>
                            <span>{item.name}</span>
                          </NavLink>
                        );
                      })}
                  </div>
                )}
              </div>
            </nav>

            {/* Guardian Profile & Actions */}
            <div className="flex items-center gap-2">
              {!isInstalled && (
                <button
                  type="button"
                  onClick={installApp}
                  title="Install mobile app"
                  className="sm:hidden inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition shadow-2xs cursor-pointer border border-slate-700"
                >
                  <Download size={12} className="text-indigo-400" />
                  <span>Install</span>
                </button>
              )}

              <NavLink
                to="/parent-portal/profile"
                className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-slate-200 hover:opacity-80 transition"
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700 font-bold text-xs overflow-hidden shrink-0 shadow-2xs">
                  {userName ? userName.charAt(0).toUpperCase() : "P"}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-bold text-slate-800 truncate max-w-[130px]">
                    {userName || "Guardian"}
                  </div>
                  <div className="text-[10px] text-slate-400 font-medium">
                    Parent Account
                  </div>
                </div>
              </NavLink>

              <button
                onClick={handleLogout}
                title="Sign Out"
                className="p-1.5 sm:p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
              >
                <LogOutIcon size={16} />
              </button>

              <button
                onClick={() => setMobileDrawerOpen(true)}
                className="lg:hidden p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                aria-label="Open navigation menu"
              >
                <Menu size={20} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="flex-1 w-full p-3 sm:p-5 md:p-6 max-w-7xl mx-auto pb-8 sm:pb-10">
        <Outlet />
      </main>

      {/* ── Mobile Floating Bottom Dock ── */}
      <nav className="lg:hidden fixed bottom-3 inset-x-2 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-full max-w-lg z-40 bg-white/95 backdrop-blur-lg border border-slate-200/90 shadow-2xl rounded-2xl px-2 py-1.5 transition-all">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none touch-pan-x justify-start sm:justify-center">
          {mainNavItems.map((item) => {
            const isActive =
              item.path === "/parent-portal"
                ? location.pathname === "/parent-portal"
                : location.pathname.startsWith(item.path);

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={`shrink-0 flex flex-col items-center justify-center py-1 px-2.5 min-w-[58px] rounded-xl transition-all ${
                  isActive
                    ? "text-slate-900 font-bold"
                    : "text-slate-400 hover:text-slate-600 font-medium"
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                    isActive
                      ? "bg-slate-900 text-white shadow-xs scale-105"
                      : "hover:bg-slate-100 text-slate-500"
                  }`}
                >
                  {item.icon}
                </div>
                <span className="text-[9.5px] mt-0.5 tracking-tight font-medium whitespace-nowrap">
                  {item.name}
                </span>
              </NavLink>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className={`shrink-0 flex flex-col items-center justify-center py-1 px-2.5 min-w-[58px] rounded-xl transition-all cursor-pointer ${
              secondaryNavItems.some((s) =>
                location.pathname.startsWith(s.path),
              )
                ? "text-slate-900 font-bold"
                : "text-slate-400 hover:text-slate-600 font-medium"
            }`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                secondaryNavItems.some((s) =>
                  location.pathname.startsWith(s.path),
                )
                  ? "bg-slate-900 text-white shadow-xs scale-105"
                  : "hover:bg-slate-100 text-slate-500"
              }`}
            >
              <Menu size={18} />
            </div>
            <span className="text-[9.5px] mt-0.5 tracking-tight font-medium whitespace-nowrap">
              More
            </span>
          </button>
        </div>
      </nav>

      {/* ── Mobile Slide-Over Drawer ── */}
      {mobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
          <div className="w-4/5 max-w-sm bg-white h-full shadow-2xl flex flex-col justify-between p-4 animate-in slide-in-from-right duration-250">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-full border-2 border-indigo-200 overflow-hidden shrink-0 bg-indigo-50 flex items-center justify-center shadow-xs">
                    <span className="font-bold text-sm text-indigo-700">
                      {(userName || "P")[0].toUpperCase()}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold text-slate-900 truncate max-w-[150px]">
                      {userName || "Guardian"}
                    </h3>
                    <p className="text-[10px] text-slate-400 font-medium">
                      Parent Workspace
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setMobileDrawerOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-1">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                  Children &amp; Academics
                </div>
                {mainNavItems.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === "/parent-portal"}
                    onClick={() => setMobileDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
                        isActive
                          ? "bg-slate-900 text-white shadow-2xs"
                          : "text-slate-700 hover:bg-slate-100"
                      }`
                    }
                  >
                    <div className="flex items-center gap-2.5">
                      {item.icon}
                      <span>{item.name}</span>
                    </div>
                    <ChevronRight size={13} className="opacity-40" />
                  </NavLink>
                ))}

                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 pt-3 pb-1">
                  Communication &amp; Account
                </div>
                {secondaryNavItems.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
                        isActive
                          ? "bg-slate-900 text-white shadow-2xs"
                          : "text-slate-700 hover:bg-slate-100"
                      }`
                    }
                  >
                    <div className="flex items-center gap-2.5">
                      {item.icon}
                      <span>{item.name}</span>
                    </div>
                    <ChevronRight size={13} className="opacity-40" />
                  </NavLink>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 space-y-2">
              {!isInstalled && (
                <button
                  type="button"
                  onClick={() => {
                    installApp();
                    setMobileDrawerOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-bold text-slate-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition cursor-pointer"
                >
                  <Download size={15} className="text-indigo-600" />
                  <span>Install Standalone App</span>
                </button>
              )}
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 transition cursor-pointer"
              >
                <LogOutIcon size={15} /> Sign Out of Portal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Footer ── */}
      <footer className="w-full border-t border-slate-200 bg-white py-4 px-4 text-xs text-slate-500 pb-28 lg:pb-4 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5 text-center sm:text-left">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-slate-900 text-white flex items-center justify-center font-bold text-[10px] shrink-0 overflow-hidden border border-slate-800 shadow-2xs">
              {displayLogo ? (
                <img
                  src={displayLogo}
                  alt="Logo"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Users size={13} className="text-white" />
              )}
            </div>
            <span className="font-semibold text-slate-800">
              Parent Workspace
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-[11px] text-slate-400">Family Portal</span>
          </div>
          <div className="flex items-center gap-3 text-slate-400 text-[11px]">
            <span>&copy; {new Date().getFullYear()} All rights reserved</span>
            <span className="text-slate-300">·</span>
            <span>
              Powered by{" "}
              <strong className="text-slate-700 font-semibold">
                Null Stack Solutions
              </strong>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
