import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../pages/auth/useAuth.js";
import {
  logOut,
  updateMyProfile,
  updateSchoolSettings,
} from "../../Api/Auth_Api.js";
import {
  LogOut as LogOutIcon,
  LayoutDashboard,
  GraduationCap,
  Users,
  School,
  CalendarCheck,
  FileSpreadsheet,
  DollarSign,
  BookOpen,
  Clock,
  Megaphone,
  User,
  Lock,
  MessageSquare,
  Download,
  TrendingDown,
  Search,
  ChevronDown,
} from "lucide-react";
import GlobalSearchModal from "../common/GlobalSearchModal.jsx";
import { usePwaInstall } from "../../hooks/usePwaInstall.js";

const navItems = [
  { name: "Dashboard", path: "/", icon: <LayoutDashboard size={15} /> },
  { name: "Students", path: "/students", icon: <GraduationCap size={15} /> },
  { name: "Teachers", path: "/teachers", icon: <Users size={15} /> },
  { name: "Classes", path: "/classes", icon: <School size={15} /> },
  {
    name: "Attendance",
    path: "/attendance",
    icon: <CalendarCheck size={15} />,
  },
  { name: "Exams", path: "/exams", icon: <FileSpreadsheet size={15} /> },
  { name: "Fees", path: "/fees", icon: <DollarSign size={15} /> },
  { name: "Subjects", path: "/subjects", icon: <BookOpen size={15} /> },
  { name: "Timetable", path: "/timetable", icon: <Clock size={15} /> },
  { name: "Notices", path: "/notices", icon: <Megaphone size={15} /> },
];

export default function ProHeader() {
  const { isInstalled, installApp } = usePwaInstall();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [moreDropdownOpen, setMoreDropdownOpen] = useState(false);
  const moreDropdownRef = useRef(null);
  const location = useLocation();

  const getDesktopMaxItems = () => {
    if (typeof window === "undefined") return 7;
    if (window.innerWidth >= 1600) return 10;
    if (window.innerWidth >= 1440) return 7;
    return 6;
  };
  const [maxDesktopNav, setMaxDesktopNav] = useState(getDesktopMaxItems);

  useEffect(() => {
    const onResize = () => setMaxDesktopNav(getDesktopMaxItems());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
  const userDropdownRef = useRef(null);
  const notifDropdownRef = useRef(null);
  const navigate = useNavigate();
  const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

  // Notification states
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/notifications`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        const list = data.data || [];
        setNotifications(list);
        setUnreadCount(list.filter((n) => !n.read).length);
      }
    } catch (err) {
      console.error("Error loading notifications:", err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/notifications/read-all`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
        },
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
        setUnreadCount(0);
        toast.success("All notifications marked as read!");
      }
    } catch (err) {
      console.error("Error marking read:", err);
    }
  };

  const formatTimeAgo = (dateStr) => {
    const date = new Date(dateStr);
    const seconds = Math.floor((new Date() - date) / 1000);
    if (seconds < 60) return "Just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const getNotifIcon = (type) => {
    switch (type) {
      case "student":
        return <GraduationCap size={14} className="text-emerald-600" />;
      case "teacher":
        return <Users size={14} className="text-indigo-600" />;
      case "class":
        return <School size={14} className="text-sky-600" />;
      case "attendance":
        return <CalendarCheck size={14} className="text-teal-600" />;
      case "fee":
        return <DollarSign size={14} className="text-amber-600" />;
      case "exam":
        return <FileSpreadsheet size={14} className="text-rose-600" />;
      case "notice":
        return <Megaphone size={14} className="text-blue-600" />;
      case "whatsapp":
        return <MessageSquare size={14} className="text-emerald-600" />;
      default:
        return <Clock size={14} className="text-slate-500" />;
    }
  };

  const getNotifBadgeColor = (type) => {
    switch (type) {
      case "student":
        return "bg-emerald-50 text-emerald-600 border border-emerald-100";
      case "teacher":
        return "bg-indigo-50 text-indigo-600 border border-indigo-100";
      case "class":
        return "bg-sky-50 text-sky-600 border border-sky-100";
      case "attendance":
        return "bg-teal-50 text-teal-600 border border-teal-100";
      case "fee":
        return "bg-amber-50 text-amber-600 border border-amber-100";
      case "exam":
        return "bg-rose-50 text-rose-600 border border-rose-100";
      case "notice":
        return "bg-red-50 text-red-600 border border-red-100";
      case "whatsapp":
        return "bg-emerald-50 text-emerald-600 border border-emerald-100";
      default:
        return "bg-slate-50 text-slate-600 border border-slate-100";
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (token) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 15000);
      return () => clearInterval(interval);
    }
  }, []);

  // Real auth data
  const {
    userName,
    userEmail,
    userRole,
    userImage,
    isAdmin,
    isTeacher,
    assignedPages,
    schoolName,
    schoolLogo,
  } = useAuth();

  const visibleNavItems = navItems.filter((item) => {
    if (isAdmin) return true;
    if (item.path === "/") return true;
    const pageKey = item.path.replace("/", "");
    return assignedPages.includes(pageKey);
  });

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [newName, setNewName] = useState(userName || "");
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewImage, setPreviewImage] = useState("");
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  // School settings states
  const [schoolSettingsModalOpen, setSchoolSettingsModalOpen] = useState(false);
  const [newSchoolName, setNewSchoolName] = useState(schoolName || "");
  const [selectedLogoFile, setSelectedLogoFile] = useState(null);
  const [previewLogo, setPreviewLogo] = useState("");
  const [savingSchoolSettings, setSavingSchoolSettings] = useState(false);
  const logoInputRef = useRef(null);

  // Sync school settings state when modal opens
  useEffect(() => {
    if (schoolSettingsModalOpen) {
      setNewSchoolName(schoolName || "");
      setPreviewLogo(schoolLogo ? (schoolLogo.startsWith("http") ? schoolLogo : `${API_BASE}${schoolLogo}`) : "");
      setSelectedLogoFile(null);
    }
  }, [schoolSettingsModalOpen, schoolName, schoolLogo]);

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedLogoFile(file);
      setPreviewLogo(URL.createObjectURL(file));
    }
  };

  const handleSaveSchoolSettings = async (e) => {
    e.preventDefault();
    if (!newSchoolName.trim()) return toast.error("School name is required");

    setSavingSchoolSettings(true);
    try {
      const formData = new FormData();
      formData.append("schoolName", newSchoolName.trim());
      if (selectedLogoFile) {
        formData.append("schoolLogo", selectedLogoFile);
      }

      const res = await updateSchoolSettings(formData);
      if (res.success && res.data) {
        localStorage.setItem("user", JSON.stringify(res.data));
        window.dispatchEvent(new Event("auth-changed"));
        toast.success("School settings updated successfully!");
        setSchoolSettingsModalOpen(false);
      } else {
        toast.error(res.message || "Failed to update school settings");
      }
    } catch (err) {
      console.error(err);
      toast.error(
        err.message || "An error occurred while updating school settings",
      );
    } finally {
      setSavingSchoolSettings(false);
    }
  };

  const [activeBranchName, setActiveBranchName] = useState(
    localStorage.getItem("activeBranchName") || "",
  );
  const [activeSection, setActiveSection] = useState(
    localStorage.getItem("activeSection") || "",
  );

  useEffect(() => {
    const handleUpdate = () => {
      setActiveBranchName(localStorage.getItem("activeBranchName") || "");
      setActiveSection(localStorage.getItem("activeSection") || "");
    };
    window.addEventListener("branch-changed", handleUpdate);
    return () => window.removeEventListener("branch-changed", handleUpdate);
  }, []);

  // Sync state when modal opens
  useEffect(() => {
    if (editModalOpen) {
      setNewName(userName || "");
      setPreviewImage(avatarUrl);
      setSelectedFile(null);
    }
  }, [editModalOpen, userName]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        userDropdownRef.current &&
        !userDropdownRef.current.contains(event.target)
      )
        setUserDropdownOpen(false);
      if (
        notifDropdownRef.current &&
        !notifDropdownRef.current.contains(event.target)
      )
        setNotifDropdownOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreviewImage(URL.createObjectURL(file));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return alert("Name is required");

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("Name", newName.trim());
      if (selectedFile) {
        formData.append("profileImage", selectedFile);
      }

      const res = await updateMyProfile(formData);
      if (res.success && res.data) {
        localStorage.setItem("userName", res.data.Name || "");
        localStorage.setItem("userImage", res.data.profileImage || "");
        localStorage.setItem("user", JSON.stringify(res.data));
        window.dispatchEvent(new Event("auth-changed"));
        setEditModalOpen(false);
      } else {
        alert(res.message || "Failed to update profile");
      }
    } catch (err) {
      console.error(err);
      alert(err.message || "An error occurred while updating profile");
    } finally {
      setSaving(false);
    }
  };

  async function handleLogout() {
    try {
      await logOut();
      navigate("/login");
    } catch {
      navigate("/login");
    }
  }

  // Avatar URL — real custom upload or UI Avatars fallback
  const avatarUrl = userImage
    ? (userImage.startsWith("http") ? userImage : `${API_BASE}${userImage}`)
    : `https://ui-avatars.com/api/?name=${encodeURIComponent(userName || "U")}&background=4f46e5&color=fff&bold=true&size=40`;
  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200">
      <div className="px-3 sm:px-5 lg:px-6">
        <div className="flex items-center justify-between h-14 gap-2 xl:gap-3">
          {/* Logo & School Name */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-semibold text-xs overflow-hidden shrink-0 border border-slate-800">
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
            <span className="hidden sm:inline font-semibold text-slate-900 text-xs tracking-tight truncate max-w-[170px]">
              {schoolName || "Punjab Public High School"}
            </span>
          </div>

          {/* Desktop Nav with Adaptive "More" Dropdown */}
          {(() => {
            const hasOverflow = visibleNavItems.length > maxDesktopNav;
            const primaryItems = hasOverflow
              ? visibleNavItems.slice(0, maxDesktopNav)
              : visibleNavItems;
            const overflowItems = hasOverflow
              ? visibleNavItems.slice(maxDesktopNav)
              : [];
            const isOverflowActive = overflowItems.some((item) =>
              item.path === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(item.path)
            );

            return (
              <div className="hidden xl:flex flex-1 justify-center px-2">
                <nav className="flex items-center gap-1">
                  {primaryItems.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === "/"}
                      className={({ isActive }) =>
                        `px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                          isActive
                            ? "bg-slate-100 text-slate-900 font-semibold"
                            : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                        }`
                      }
                    >
                      <span className="shrink-0">{item.icon}</span>
                      <span>{item.name}</span>
                    </NavLink>
                  ))}

                  {overflowItems.length > 0 && (
                    <div className="relative" ref={moreDropdownRef}>
                      <button
                        type="button"
                        onClick={() => setMoreDropdownOpen((prev) => !prev)}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap flex items-center gap-1 cursor-pointer ${
                          isOverflowActive || moreDropdownOpen
                            ? "bg-slate-100 text-slate-900 font-semibold"
                            : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                        }`}
                        aria-expanded={moreDropdownOpen}
                      >
                        <span>More</span>
                        <ChevronDown
                          size={13}
                          className={`transition-transform duration-150 ${
                            moreDropdownOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {moreDropdownOpen && (
                        <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-xl shadow-lg border border-slate-200/90 py-1.5 z-50">
                          {overflowItems.map((item) => (
                            <NavLink
                              key={item.path}
                              to={item.path}
                              end={item.path === "/"}
                              onClick={() => setMoreDropdownOpen(false)}
                              className={({ isActive }) =>
                                `mx-1.5 px-2.5 py-2 text-xs rounded-lg transition-colors flex items-center gap-2 ${
                                  isActive
                                    ? "bg-slate-100 text-slate-900 font-semibold"
                                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium"
                                }`
                              }
                            >
                              <span className="text-slate-500 shrink-0">{item.icon}</span>
                              <span>{item.name}</span>
                            </NavLink>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </nav>
              </div>
            );
          })()}

          {/* Right Side */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Global Quick Search Trigger (Ctrl + K) */}
            <button
              onClick={() => setSearchModalOpen(true)}
              className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-slate-50/80 hover:bg-slate-100 text-slate-500 hover:text-slate-800 text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer"
              title="Quick Search Students, Teachers, Pages (Ctrl + K)"
            >
              <Search size={14} className="text-slate-500" />
              <span className="hidden lg:inline text-slate-500">Search...</span>
              <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-500 bg-white border border-slate-200 rounded">
                Ctrl K
              </kbd>
            </button>
            {!isTeacher && (
              <button
                onClick={() =>
                  window.dispatchEvent(new Event("open-branch-modal"))
                }
                className="px-2.5 py-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                title={`Switch Branch/Section (Current: ${activeBranchName || "None"} - ${activeSection ? activeSection + " Section" : "None"})`}
              >
                <School size={14} className="text-slate-500" />
                <span className="hidden md:inline truncate max-w-[100px]">
                  {activeBranchName || "Campus"}{activeSection ? ` · ${activeSection}` : ""}
                </span>
              </button>
            )}

            {/* Notification Bell */}
            <div className="relative" ref={notifDropdownRef}>
              <button
                onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                className="relative p-1.5 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                aria-label="Notifications"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
                {unreadCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-3.5 h-3.5 px-0.5 rounded-full bg-slate-900 text-[8px] font-semibold text-white flex items-center justify-center ring-2 ring-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifDropdownOpen && (
                <div className="fixed md:absolute top-14 md:top-auto left-3 right-3 md:left-auto md:right-0 mt-1.5 md:w-80 bg-white rounded-md shadow-lg border border-slate-200 py-1 z-50 flex flex-col max-h-[420px]">
                  <div className="px-3.5 py-2 border-b border-slate-100 flex justify-between items-center bg-slate-50/70">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-semibold text-xs text-slate-900">
                        Notifications
                      </h3>
                      {unreadCount > 0 && (
                        <span className="bg-slate-200 text-slate-800 font-medium text-[9px] px-1.5 py-0.2 rounded shrink-0">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllAsRead}
                        className="text-[10px] font-medium text-indigo-600 hover:text-indigo-800 transition cursor-pointer"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>
                  <div className="overflow-y-auto divide-y divide-slate-100 max-h-[350px]">
                    {notifications.length > 0 ? (
                      notifications.map((notif) => (
                        <div
                          key={notif._id}
                          className={`p-2.5 flex items-start gap-2.5 transition-colors ${
                            !notif.read
                              ? "bg-slate-50/70"
                              : "hover:bg-slate-50/50"
                          }`}
                        >
                          <div
                            className={`w-7 h-7 rounded flex items-center justify-center text-xs shrink-0 ${getNotifBadgeColor(notif.type)}`}
                          >
                            {getNotifIcon(notif.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-start gap-1">
                              <p
                                className={`text-xs truncate ${!notif.read ? "font-semibold text-slate-900" : "font-normal text-slate-700"}`}
                              >
                                {notif.title}
                              </p>
                              <span className="text-[9px] text-slate-400 font-normal shrink-0">
                                {formatTimeAgo(notif.createdAt)}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug break-words font-normal">
                              {notif.message}
                            </p>
                          </div>
                          {!notif.read && (
                            <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full shrink-0 mt-1.5" />
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="px-4 py-8 text-center text-slate-400 text-xs font-normal">
                        No notifications yet
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Mobile PWA Install Button (Hidden on Desktop) */}
            {!isInstalled && (
              <button
                type="button"
                onClick={installApp}
                className="sm:hidden inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-md shadow-2xs transition cursor-pointer"
                title="Install app on mobile device"
              >
                <Download size={12} className="text-emerald-400" />
                <span>Install</span>
              </button>
            )}

            {/* User Dropdown */}
            <div className="relative" ref={userDropdownRef}>
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="focus:outline-none rounded-full ring-1 ring-slate-200 hover:ring-slate-400 transition"
                aria-label="User menu"
              >
                <img
                  src={avatarUrl}
                  alt="User avatar"
                  className="w-8 h-8 rounded-full object-cover"
                />
              </button>

              {userDropdownOpen && (
                <div className="absolute right-0 mt-1.5 w-56 bg-white rounded-md shadow-lg border border-slate-200 py-1 z-50">
                  {/* User info */}
                  <div className="px-3 py-2 border-b border-slate-100">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {userName || "User"}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {userEmail || ""}
                    </p>
                    <span className="inline-block mt-1 px-1.5 py-0.2 text-[10px] font-medium rounded bg-slate-100 text-slate-700 capitalize">
                      {userRole || "user"}
                    </span>
                  </div>

                  <div className="p-1">
                    <button
                      onClick={() => {
                        setEditModalOpen(true);
                        setUserDropdownOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50 rounded transition flex items-center gap-2 cursor-pointer font-medium"
                    >
                      <User size={14} className="text-slate-400" /> Edit Profile
                    </button>
                  </div>

                  {isAdmin && (
                    <div className="p-1 border-t border-slate-100">
                      <button
                        onClick={() => {
                          navigate("/settings");
                          setUserDropdownOpen(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50 rounded transition flex items-center gap-2 cursor-pointer font-medium"
                      >
                        <School size={14} className="text-slate-400" /> School Settings & Branding
                      </button>
                    </div>
                  )}

                  {isAdmin && (
                    <div className="p-1">
                      <button
                        onClick={() => {
                          navigate("/expenses");
                          setUserDropdownOpen(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 text-xs text-slate-700 hover:bg-rose-50 hover:text-rose-700 rounded transition flex items-center gap-2 cursor-pointer font-medium"
                      >
                        <TrendingDown size={14} className="text-rose-500" /> School Expenses
                      </button>
                    </div>
                  )}

                  <hr className="my-1 border-slate-100" />

                  {/* Logout */}
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded transition flex items-center gap-2 font-medium"
                  >
                    <LogOutIcon size={14} /> Logout
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="xl:hidden p-2 rounded-md text-slate-500 hover:bg-slate-100"
              aria-label="Menu"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                {mobileMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-white/95 backdrop-blur-sm border-t border-slate-100 shadow-inner">
          <nav className="px-4 py-3 flex flex-col gap-1 max-h-[70vh] overflow-y-auto">
            {visibleNavItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2 text-sm font-medium rounded-md transition-all
                  ${isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50"}`
                }
              >
                <span className="flex items-center gap-2">
                  {item.icon}
                  {item.name}
                </span>
              </NavLink>
            ))}
            <hr className="my-2 border-slate-100" />
            {!isInstalled && (
              <button
                type="button"
                onClick={() => {
                  installApp();
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-sm font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md transition flex items-center gap-2 border border-emerald-200 cursor-pointer"
              >
                <Download size={15} className="text-emerald-600" /> Install Mobile App
              </button>
            )}
            <button
              onClick={handleLogout}
              className="text-left px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-md transition flex items-center gap-1.5"
            >
              <LogOutIcon size={14} /> Logout
            </button>
          </nav>
        </div>
      )}

      <style>{`
        .scrollbar-none { scrollbar-width:none; -ms-overflow-style:none; }
        .scrollbar-none::-webkit-scrollbar { display:none; }
        @keyframes fadeIn { from{opacity:0;transform:translateY(-8px)} to{opacity:1;transform:translateY(0)} }
        .animate-fadeIn { animation:fadeIn 0.2s ease-out; }
        @keyframes scaleIn { from{opacity:0;transform:scale(0.95)} to{opacity:1;transform:scale(1)} }
        .animate-scaleIn { animation:scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1); }
      `}</style>

      {/* Edit Profile Modal */}
      {editModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-md bg-white rounded-md border border-slate-100 shadow-2xl p-6 overflow-hidden animate-scaleIn">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
                  <User size={20} className="text-indigo-600" /> Edit Profile
                </h2>
                <button
                  onClick={() => setEditModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-1.5 hover:bg-slate-50 rounded-md transition"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleSave} className="mt-6 space-y-5">
                {/* Profile Image Upload */}
                <div className="flex flex-col items-center gap-3">
                  <div className="relative group w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-md ring-2 ring-slate-100 hover:ring-indigo-300 transition duration-300">
                    <img
                      src={previewImage || avatarUrl}
                      alt="Profile Preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center text-[10px] text-white font-bold cursor-pointer gap-1"
                    >
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                      <span>Change Photo</span>
                    </button>
                  </div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                  />
                  <p className="text-[10px] text-slate-400 font-semibold">
                    JPG, PNG, or WEBP. Max 2MB.
                  </p>
                </div>

                {/* Name Input */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50/50 border border-slate-200 rounded-md focus:border-indigo-500 focus:bg-white transition outline-none font-semibold text-slate-800"
                    required
                  />
                </div>

                {/* Email Input (Disabled) */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={userEmail || ""}
                    disabled
                    className="w-full px-3.5 py-2 text-sm bg-slate-100 border border-slate-200 rounded-md font-semibold text-slate-400 cursor-not-allowed"
                  />
                  <p className="text-[10px] text-slate-400/80 font-semibold italic">
                    Email cannot be changed.
                  </p>
                </div>

                {/* Actions */}
                <div className="flex gap-2.5 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setEditModalOpen(false)}
                    className="flex-1 py-2.5 border border-slate-200 hover:bg-slate-50 rounded-md text-xs font-bold text-slate-600 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-xs font-bold shadow-md shadow-indigo-600/10 transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    {saving ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Save Changes"
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      {/* School Settings Modal */}
      {schoolSettingsModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-md bg-white rounded-md border border-slate-100 shadow-2xl p-6 overflow-hidden animate-scaleIn">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
                  <School size={20} className="text-indigo-600" /> School
                  Settings
                </h2>
                <button
                  onClick={() => setSchoolSettingsModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-1.5 hover:bg-slate-50 rounded-md transition"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <form
                onSubmit={handleSaveSchoolSettings}
                className="mt-6 space-y-5"
              >
                {/* School Logo Upload */}
                <div className="flex flex-col items-center gap-3">
                  <div className="relative group w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-md ring-2 ring-slate-100 hover:ring-indigo-300 transition duration-300">
                    {previewLogo ? (
                      <img
                        src={previewLogo}
                        alt="Logo Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center text-white text-3xl font-bold">
                        {(newSchoolName || "S")[0]?.toUpperCase()}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center text-[10px] text-white font-bold cursor-pointer gap-1"
                    >
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                      <span>Change Logo</span>
                    </button>
                  </div>
                  <input
                    type="file"
                    ref={logoInputRef}
                    onChange={handleLogoChange}
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                  />
                  <p className="text-[10px] text-slate-400 font-semibold">
                    JPG, PNG, or WEBP. Max 2MB.
                  </p>
                </div>

                {/* School Name Input */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    School Name
                  </label>
                  <input
                    type="text"
                    value={newSchoolName}
                    onChange={(e) => setNewSchoolName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50/50 border border-slate-200 rounded-md focus:border-indigo-500 focus:bg-white transition outline-none font-semibold text-slate-800"
                    required
                  />
                </div>

                {/* Actions */}
                <div className="flex gap-2.5 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setSchoolSettingsModalOpen(false)}
                    className="flex-1 py-2.5 border border-slate-200 hover:bg-slate-50 rounded-md text-xs font-bold text-slate-600 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingSchoolSettings}
                    className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-xs font-bold shadow-md shadow-indigo-600/10 transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    {savingSchoolSettings ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Save Settings"
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      <GlobalSearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
      />
    </header>
  );
}
