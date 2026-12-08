import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth.js";
import toast from "react-hot-toast";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  GraduationCap,
  Users,
  School,
  BookOpen,
  CalendarCheck,
  FileSpreadsheet,
  DollarSign,
  Clock,
  Megaphone,
  Wallet,
  Award,
} from "lucide-react";

// ── API base ──────────────────────────────────────────────────────
const API = import.meta.env.VITE_API_BASE || "http://localhost:5000";
const authHeaders = () => {
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
  };
  const activeBranch = localStorage.getItem("activeBranch");
  const activeSection = localStorage.getItem("activeSection");
  if (activeBranch) headers["x-branch-id"] = activeBranch;
  if (activeSection && activeSection !== "all") headers["x-section"] = activeSection;
  return headers;
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { userName, isAdmin, assignedPages, schoolName } = useAuth();

  const [currentTime, setCurrentTime] = useState(new Date());
  const [greeting, setGreeting] = useState("");

  // ── Real data states ──────────────────────────────────────────
  const [stats, setStats] = useState(null);
  const [studentMetrics, setStudentMetrics] = useState({ total: 0, newThisYear: 0 });
  const [teacherMetrics, setTeacherMetrics] = useState({ total: 0, activeCount: 0 });
  const [attendance, setAttendance] = useState(null);
  const [teacherAttendance, setTeacherAttendance] = useState(null);
  const [recentFees, setRecentFees] = useState([]);
  const [feeTotals, setFeeTotals] = useState({ totalPaid: 0, totalDue: 0, rate: 0 });
  const [examMetrics, setExamMetrics] = useState({
    avgPct: null,
    passRate: null,
    totalGraded: 0,
    trendDelta: null,
    totalExams: 0,
  });
  const [exams, setExams] = useState([]);
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feeChartData, setFeeChartData] = useState([]);
  const [enrollmentChartData, setEnrollmentChartData] = useState([]);

  // ── Clock ─────────────────────────────────────────────────────
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const hour = currentTime.getHours();
    if (hour < 12) setGreeting("Good Morning");
    else if (hour < 17) setGreeting("Good Afternoon");
    else setGreeting("Good Evening");
  }, [currentTime]);

  // ── Fetch all dashboard data ──────────────────────────────────
  useEffect(() => {
    async function fetchAll() {
      setLoading(true);
      try {
        const [
          studRes,
          teachRes,
          classRes,
          subRes,
          examRes,
          resultRes,
          noticeRes,
          feeRes,
          attRes,
          teachAttRes,
        ] = await Promise.allSettled([
          fetch(`${API}/api/students`, { headers: authHeaders() }),
          fetch(`${API}/api/teachers`, { headers: authHeaders() }),
          fetch(`${API}/api/classes`, { headers: authHeaders() }),
          fetch(`${API}/api/subjects`, { headers: authHeaders() }),
          fetch(`${API}/api/exams`, { headers: authHeaders() }),
          fetch(`${API}/api/exams/results/report`, { headers: authHeaders() }),
          fetch(`${API}/api/notices`, { headers: authHeaders() }),
          fetch(`${API}/api/fee`, { headers: authHeaders() }),
          fetch(`${API}/api/attendance/today-summary`, {
            headers: authHeaders(),
          }),
          fetch(`${API}/api/attendance/staff/today-summary`, {
            headers: authHeaders(),
          }),
        ]);

        const toJson = async (res) => {
          if (res.status === "fulfilled" && res.value.ok)
            return res.value.json();
          return null;
        };

        const [
          studData,
          teachData,
          classData,
          subData,
          examData,
          resultData,
          noticeData,
          feeData,
          attData,
          teachAttData,
        ] = await Promise.all([
          toJson(studRes),
          toJson(teachRes),
          toJson(classRes),
          toJson(subRes),
          toJson(examRes),
          toJson(resultRes),
          toJson(noticeRes),
          toJson(feeRes),
          toJson(attRes),
          toJson(teachAttRes),
        ]);

        const studentList = studData?.data || [];
        const teacherList = teachData?.data || [];
        const totalStudents = studData?.total ?? studentList.length;
        const totalTeachers = teachData?.total ?? teacherList.length;

        const currentYear = new Date().getFullYear();
        const newThisYear = studentList.filter((s) => {
          const d = new Date(s.admissionDate || s.createdAt);
          return !Number.isNaN(d.getTime()) && d.getFullYear() === currentYear;
        }).length;
        setStudentMetrics({ total: totalStudents, newThisYear });

        const activeTeachers = teacherList.filter(
          (t) => !t.status || String(t.status).toLowerCase() === "active",
        ).length;
        setTeacherMetrics({ total: totalTeachers, activeCount: activeTeachers });

        setStats({
          students: totalStudents,
          teachers: totalTeachers,
          classes: classData?.total ?? classData?.data?.length ?? 0,
          subjects: subData?.total ?? subData?.data?.length ?? 0,
        });

        const allExams = examData?.data ?? [];
        const today = new Date();
        setExams(
          allExams
            .filter((e) => new Date(e.examDate || e.date) >= today)
            .sort((a, b) => new Date(a.examDate || a.date) - new Date(b.examDate || b.date))
            .slice(0, 2),
        );

        // Compute real exam average, pass rate, and latest-vs-previous exam trend
        const rawResults = resultData?.data || [];
        const validResults = rawResults.filter(
          (r) =>
            r?.exam &&
            Number(r.exam.totalMarks) > 0 &&
            r.obtainedMarks !== null &&
            r.obtainedMarks !== undefined &&
            !Number.isNaN(Number(r.obtainedMarks)),
        );
        if (validResults.length > 0) {
          const avgPct = Number(
            (
              validResults.reduce(
                (acc, r) => acc + (Number(r.obtainedMarks) / Number(r.exam.totalMarks)) * 100,
                0,
              ) / validResults.length
            ).toFixed(1),
          );
          const passedCount = validResults.filter((r) => {
            if (r.status) return String(r.status).toLowerCase() === "pass";
            const passing = Number(r.exam.passingMarks) || Number(r.exam.totalMarks) * 0.4;
            return Number(r.obtainedMarks) >= passing;
          }).length;
          const passRate = Math.round((passedCount / validResults.length) * 100);

          // Group by exam to compute trend delta between the two most recent exams
          const byExam = {};
          validResults.forEach((r) => {
            const eid = r.exam._id || r.exam.name;
            if (!byExam[eid]) {
              byExam[eid] = {
                date: new Date(r.exam.examDate || r.createdAt || 0).getTime(),
                sum: 0,
                count: 0,
              };
            }
            byExam[eid].sum += (Number(r.obtainedMarks) / Number(r.exam.totalMarks)) * 100;
            byExam[eid].count += 1;
          });
          const examSeries = Object.values(byExam).sort((a, b) => a.date - b.date);
          let trendDelta = null;
          if (examSeries.length >= 2) {
            const latest = examSeries[examSeries.length - 1];
            const prev = examSeries[examSeries.length - 2];
            trendDelta = Math.round(latest.sum / latest.count - prev.sum / prev.count);
          }

          setExamMetrics({
            avgPct,
            passRate,
            totalGraded: validResults.length,
            trendDelta,
            totalExams: allExams.length,
          });
        } else {
          setExamMetrics({
            avgPct: null,
            passRate: null,
            totalGraded: 0,
            trendDelta: null,
            totalExams: allExams.length,
          });
        }

        const fetchedNotices = (noticeData?.notices || noticeData?.data || []).filter(
          (n) => n.status === "published"
        );
        setNotices(fetchedNotices.slice(0, 3));

        const fetchedFees = (feeData?.data || []).filter((f) => f.student);
        setRecentFees(fetchedFees.slice(0, 4));

        const rawFeeList = feeData?.data || [];
        const totalPaid = rawFeeList.reduce((acc, f) => acc + (Number(f.paidAmount) || 0), 0);
        const totalDue = rawFeeList.reduce((acc, f) => acc + (Number(f.amount) || Number(f.paidAmount) || 0), 0);
        const feeRate = totalDue > 0 ? Math.min(100, Math.round((totalPaid / totalDue) * 100)) : 0;
        setFeeTotals({ totalPaid, totalDue, rate: feeRate });

        // Group & sum real fees by month for charts
        if (fetchedFees.length) {
          const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
          const groupedFees = {};
          
          // Sort fees chronologically
          const sortedFees = [...fetchedFees].sort(
            (a, b) => new Date(a.createdAt || a.dueDate) - new Date(b.createdAt || b.dueDate)
          );
          
          sortedFees.forEach(fee => {
            const date = new Date(fee.createdAt || fee.dueDate);
            const m = months[date.getMonth()];
            const y = date.getFullYear().toString().slice(-2);
            const label = `${m} ${y}`;
            if (!groupedFees[label]) {
              groupedFees[label] = 0;
            }
            groupedFees[label] += fee.paidAmount || 0;
          });
          
          const formattedFees = Object.entries(groupedFees)
            .map(([name, amount]) => ({ name, amount }))
            .slice(-6);
          setFeeChartData(formattedFees);
        }

        // Group & count real students by class for charts
        if (studData?.data) {
          const groupedStuds = {};
          studData.data.forEach(student => {
            const cObj = student.currentClass;
            const className = cObj?.name
              ? (cObj.section ? `${cObj.name} (${cObj.section})` : cObj.name)
              : "Unassigned";
            if (!groupedStuds[className]) {
              groupedStuds[className] = 0;
            }
            groupedStuds[className]++;
          });
          
          const formattedStuds = Object.entries(groupedStuds)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count);
          setEnrollmentChartData(formattedStuds);
        }

        if (attData?.data) {
          setAttendance({
            present: attData.data.present,
            absent: attData.data.absent,
            leave: attData.data.leave,
            late: attData.data.late,
            date: attData.data.date,
          });
        } else {
          setAttendance(null);
        }

        if (teachAttData?.data) {
          setTeacherAttendance({
            present: teachAttData.data.present,
            absent: teachAttData.data.absent,
            leave: teachAttData.data.leave,
            late: teachAttData.data.late,
            date: teachAttData.data.date,
          });
        } else {
          setTeacherAttendance(null);
        }
      } catch (err) {
        console.error("Dashboard fetch error:", err);
        toast.error("Failed to load dashboard data: " + err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchAll();

    window.addEventListener("branch-changed", fetchAll);
    return () => {
      window.removeEventListener("branch-changed", fetchAll);
    };
  }, []);

  // ── Helpers ───────────────────────────────────────────────────
  const formattedDate = currentTime.toLocaleDateString("en-PK", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const formattedTime = currentTime.toLocaleTimeString("en-PK", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const attTotal = attendance
    ? attendance.present +
      attendance.absent +
      attendance.leave +
      attendance.late
    : 0;
  const attPct = attTotal
    ? ((attendance.present / attTotal) * 100).toFixed(1)
    : "—";

  const teacherAttTotal = teacherAttendance
    ? teacherAttendance.present +
      teacherAttendance.absent +
      teacherAttendance.leave +
      teacherAttendance.late
    : 0;
  const teacherAttPct = teacherAttTotal
    ? ((teacherAttendance.present / teacherAttTotal) * 100).toFixed(1)
    : "—";

  const displayFeeAmount = feeTotals.totalPaid >= 1000000
    ? `Rs ${(feeTotals.totalPaid / 1000000).toFixed(2).replace(/\.?0+$/, "")}M`
    : `Rs ${Math.round(feeTotals.totalPaid).toLocaleString()}`;

  const feeStatusColor = (s) =>
    s === "Paid"
      ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60 font-medium text-[11px] px-2 py-0.5 rounded"
      : s === "Pending"
        ? "bg-amber-50 text-amber-700 border border-amber-200/60 font-medium text-[11px] px-2 py-0.5 rounded"
        : "bg-rose-50 text-rose-700 border border-rose-200/60 font-medium text-[11px] px-2 py-0.5 rounded";

  const priorityStyle = (p) =>
    p === "Urgent"
      ? "border-l-4 border-rose-400 bg-rose-50"
      : p === "Important"
        ? "border-l-4 border-amber-400 bg-amber-50"
        : "border-l-4 border-slate-300 bg-slate-50";

  const priorityBadge = (p) =>
    p === "Urgent"
      ? "bg-rose-100 text-rose-700"
      : p === "Important"
        ? "bg-amber-100 text-amber-700"
        : "bg-blue-100 text-blue-700";

  const thClass = "text-left py-2 px-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider bg-slate-50/70 border-b border-slate-200";
  const tdClass = "py-2.5 px-3 text-xs text-slate-700";

  const overviewStats = [
    {
      label: "Total Students",
      value: stats?.students ?? "—",
      icon: <GraduationCap className="w-5 h-5 text-indigo-600" />,
    },
    {
      label: "Total Teachers",
      value: stats?.teachers ?? "—",
      icon: <Users className="w-5 h-5 text-blue-600" />,
    },
    {
      label: "Total Classes",
      value: stats?.classes ?? "—",
      icon: <School className="w-5 h-5 text-emerald-600" />,
    },
    {
      label: "Total Subjects",
      value: stats?.subjects ?? "—",
      icon: <BookOpen className="w-5 h-5 text-amber-600" />,
    },
  ];

  const quickLinks = [
    {
      name: "Students",
      icon: (
        <GraduationCap className="w-5 h-5 text-indigo-500 group-hover:text-indigo-600" />
      ),
      path: "/students",
    },
    {
      name: "Teachers",
      icon: (
        <Users className="w-5 h-5 text-blue-500 group-hover:text-blue-600" />
      ),
      path: "/teachers",
    },
    {
      name: "Classes",
      icon: (
        <School className="w-5 h-5 text-emerald-500 group-hover:text-emerald-600" />
      ),
      path: "/classes",
    },
    {
      name: "Attendance",
      icon: (
        <CalendarCheck className="w-5 h-5 text-rose-500 group-hover:text-rose-600" />
      ),
      path: "/attendance",
    },
    {
      name: "Exams",
      icon: (
        <FileSpreadsheet className="w-5 h-5 text-cyan-500 group-hover:text-cyan-600" />
      ),
      path: "/exams",
    },
    {
      name: "Fees",
      icon: (
        <DollarSign className="w-5 h-5 text-green-500 group-hover:text-green-600" />
      ),
      path: "/fees",
    },
    {
      name: "Subjects",
      icon: (
        <BookOpen className="w-5 h-5 text-amber-500 group-hover:text-amber-600" />
      ),
      path: "/subjects",
    },
    {
      name: "Timetable",
      icon: (
        <Clock className="w-5 h-5 text-purple-500 group-hover:text-purple-600" />
      ),
      path: "/timetable",
    },
    {
      name: "Notice Board",
      icon: (
        <Megaphone className="w-5 h-5 text-orange-500 group-hover:text-orange-600" />
      ),
      path: "/notices",
    },
  ];

  const visibleOverviewStats = overviewStats.filter((stat) => {
    if (isAdmin) return true;
    if (stat.label === "Total Students") return assignedPages.includes("students");
    if (stat.label === "Total Teachers") return assignedPages.includes("teachers");
    if (stat.label === "Total Classes") return assignedPages.includes("classes");
    if (stat.label === "Total Subjects") return assignedPages.includes("subjects");
    return true;
  });

  const visibleQuickLinks = quickLinks.filter((link) => {
    if (isAdmin) return true;
    const pageKey = link.path.replace("/", "");
    return assignedPages.includes(pageKey);
  });

  const getQuickLinkStyle = (name) => {
    switch (name) {
      case "Students":
        return "hover:bg-indigo-50/50 hover:border-indigo-200/50 text-indigo-600";
      case "Teachers":
        return "hover:bg-blue-50/50 hover:border-blue-200/50 text-blue-600";
      case "Classes":
        return "hover:bg-emerald-50/50 hover:border-emerald-200/50 text-emerald-600";
      case "Attendance":
        return "hover:bg-rose-50/50 hover:border-rose-200/50 text-rose-600";
      case "Exams":
        return "hover:bg-cyan-50/50 hover:border-cyan-200/50 text-cyan-600";
      case "Fees":
        return "hover:bg-green-50/50 hover:border-green-200/50 text-green-600";
      case "Subjects":
        return "hover:bg-amber-50/50 hover:border-amber-200/50 text-amber-600";
      case "Timetable":
        return "hover:bg-purple-50/50 hover:border-purple-200/50 text-purple-600";
      case "Notice Board":
        return "hover:bg-orange-50/50 hover:border-orange-200/50 text-orange-600";
      default:
        return "hover:bg-slate-50 hover:border-slate-200 text-slate-650";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50/50 py-2.5 px-0 animate-pulse space-y-3.5">
        {/* Header Skeleton */}
        <div className="bg-white rounded-md border border-slate-100 p-4 space-y-2.5">
          <div className="h-4 w-36 bg-slate-200 rounded-full" />
          <div className="h-6 w-56 bg-slate-200 rounded" />
          <div className="h-3.5 w-64 bg-slate-100 rounded" />
        </div>
        {/* 4-Column Stats Strip Skeleton */}
        <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-4 sm:p-5 space-y-3">
                <div className="h-3.5 w-24 bg-slate-100 rounded" />
                <div className="h-8 w-28 bg-slate-200 rounded" />
                <div className="h-3 w-32 bg-slate-100 rounded" />
              </div>
            ))}
          </div>
        </div>
        {/* Main Grid Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div className="lg:col-span-2 space-y-3">
            <div className="bg-white rounded-md border border-slate-100 h-64" />
            <div className="bg-white rounded-md border border-slate-100 h-56" />
          </div>
          <div className="space-y-3">
            <div className="bg-white rounded-md border border-slate-100 h-60" />
            <div className="bg-white rounded-md border border-slate-100 h-60" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 py-2.5 px-0">
      {/* Header Greeting */}
      <div className="bg-white rounded-md border border-slate-100/80 shadow-sm p-3.5 mb-3 flex flex-col gap-0.5">
        <div>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider text-indigo-600 bg-indigo-50 uppercase">
            {schoolName || "Punjab Public High School"}
          </span>
          <h1 className="text-lg md:text-xl font-bold text-slate-800 mt-1.5 leading-tight">
            {greeting}, {userName || "Admin"}
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium flex items-center gap-2">
            <Clock size={12} className="text-indigo-500" />
            <span>{formattedDate}</span>
            <span className="text-slate-300">•</span>
            <span className="text-indigo-600 font-semibold">
              {formattedTime}
            </span>
          </p>
        </div>
      </div>

      {/* ── Modern 4-Column Stats Strip (100% Live Data) ── */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden mb-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          {/* Card 1: Students */}
          <div
            onClick={() => navigate("/students")}
            className="p-4 sm:p-5 flex flex-col justify-between hover:bg-slate-50/60 transition cursor-pointer group"
          >
            <div className="flex items-center gap-2 text-slate-600 font-medium text-xs sm:text-[13px]">
              <Users className="w-4 h-4 text-slate-500 shrink-0 group-hover:text-indigo-600 transition-colors" />
              <span>Students</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {(stats?.students ?? 0).toLocaleString()}
            </div>
            <div
              className={`text-xs flex items-center gap-1 ${
                studentMetrics.newThisYear > 0
                  ? "font-semibold text-emerald-600"
                  : "font-normal text-slate-500"
              }`}
            >
              <span>
                {studentMetrics.newThisYear > 0
                  ? `+${studentMetrics.newThisYear} this year`
                  : stats?.classes
                    ? `Across ${stats.classes} classes`
                    : "Active enrolled"}
              </span>
            </div>
          </div>

          {/* Card 2: Teachers */}
          <div
            onClick={() => navigate("/teachers")}
            className="p-4 sm:p-5 flex flex-col justify-between hover:bg-slate-50/60 transition cursor-pointer group"
          >
            <div className="flex items-center gap-2 text-slate-600 font-medium text-xs sm:text-[13px]">
              <GraduationCap className="w-4 h-4 text-slate-500 shrink-0 group-hover:text-indigo-600 transition-colors" />
              <span>Teachers</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {(stats?.teachers ?? 0).toLocaleString()}
            </div>
            <div
              className={`text-xs ${
                teacherAttendance?.leave > 0
                  ? "font-semibold text-amber-600"
                  : teacherAttendance?.present > 0
                    ? "font-semibold text-emerald-600"
                    : "font-normal text-slate-500"
              }`}
            >
              {teacherAttendance
                ? teacherAttendance.leave > 0
                  ? `${teacherAttendance.leave} on leave today`
                  : teacherAttendance.present > 0
                    ? `${teacherAttendance.present} present today`
                    : "0 on leave today"
                : `${teacherMetrics.activeCount} active faculty`}
            </div>
          </div>

          {/* Card 3: Fees collected */}
          <div
            onClick={() => navigate("/fees")}
            className="p-4 sm:p-5 flex flex-col justify-between hover:bg-slate-50/60 transition cursor-pointer group"
            title={`${feeTotals.rate}% of Rs ${Math.round(feeTotals.totalDue).toLocaleString()} collected`}
          >
            <div className="flex items-center gap-2 text-slate-600 font-medium text-xs sm:text-[13px]">
              <Wallet className="w-4 h-4 text-slate-500 shrink-0 group-hover:text-indigo-600 transition-colors" />
              <span>Fees collected</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {displayFeeAmount}
            </div>
            <div className="space-y-1 mt-1">
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1a446c] rounded-full transition-all duration-500"
                  style={{ width: `${feeTotals.rate}%` }}
                />
              </div>
              <div className="text-[11px] font-medium text-slate-500">
                {feeTotals.totalDue > 0
                  ? `${feeTotals.rate}% of Rs ${Math.round(feeTotals.totalDue).toLocaleString()}`
                  : "No fee invoices yet"}
              </div>
            </div>
          </div>

          {/* Card 4: Avg result */}
          <div
            onClick={() => navigate("/exams/results")}
            className="p-4 sm:p-5 flex flex-col justify-between hover:bg-slate-50/60 transition cursor-pointer group"
          >
            <div className="flex items-center gap-2 text-slate-600 font-medium text-xs sm:text-[13px]">
              <Award className="w-4 h-4 text-slate-500 shrink-0 group-hover:text-indigo-600 transition-colors" />
              <span>Avg result</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {examMetrics.avgPct !== null ? `${examMetrics.avgPct}%` : "—"}
            </div>
            <div
              className={`text-xs ${
                examMetrics.trendDelta !== null
                  ? examMetrics.trendDelta >= 0
                    ? "font-semibold text-emerald-600"
                    : "font-semibold text-rose-600"
                  : examMetrics.passRate !== null
                    ? examMetrics.passRate >= 60
                      ? "font-semibold text-emerald-600"
                      : "font-semibold text-amber-600"
                    : "font-normal text-slate-500"
              }`}
            >
              {examMetrics.trendDelta !== null
                ? `${examMetrics.trendDelta >= 0 ? `+${examMetrics.trendDelta}%` : `${examMetrics.trendDelta}%`} vs last exam`
                : examMetrics.passRate !== null
                  ? `${examMetrics.passRate}% pass rate · ${examMetrics.totalGraded} graded`
                  : examMetrics.totalExams > 0
                    ? `${examMetrics.totalExams} exams scheduled`
                    : "No marks entered yet"}
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Left Side: Main Content (2/3 width) */}
        <div className="lg:col-span-2 space-y-3">

          {/* Analytics Graphs Grid */}
          {((isAdmin || assignedPages.includes("fees")) || (isAdmin || assignedPages.includes("students"))) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(isAdmin || assignedPages.includes("fees")) && (
                <FeeCollectionsChart data={feeChartData} />
              )}
              {(isAdmin || assignedPages.includes("students")) && (
                <StudentEnrollmentChart data={enrollmentChartData} />
              )}
            </div>
          )}

          {/* Recent Fees */}
          {(isAdmin || assignedPages.includes("fees")) && (
            <div className="bg-white rounded-md border border-slate-100/80 shadow-sm p-3.5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-800">
                  Recent Fee Collections
                </h3>
                <button
                  onClick={() => navigate("/fees")}
                  className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold cursor-pointer"
                >
                  View All
                </button>
              </div>
              {recentFees.length ? (
                <>
                  <table className="hidden sm:table w-full">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className={thClass}>Student</th>
                        <th className={thClass}>Class</th>
                        <th className={thClass}>Amount</th>
                        <th className={thClass}>Date</th>
                        <th className={thClass}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentFees.map((fee, i) => (
                        <tr
                          key={i}
                          className="border-b border-slate-50 hover:bg-slate-50/80 transition-colors"
                        >
                          <td className={tdClass + " font-semibold text-slate-800"}>
                            {fee.student
                              ? `${fee.student.firstName || ""} ${fee.student.lastName || ""}`.trim()
                              : (fee.studentName || "—")}
                          </td>
                          <td className={tdClass}>
                            {fee.student?.currentClass?.name || fee.className || "—"}
                          </td>
                          <td className={tdClass + " font-semibold text-slate-900"}>
                            ₨ {fee.amount?.toLocaleString() || "—"}
                          </td>
                          <td className={tdClass}>
                            {fee.dueDate || fee.date || fee.createdAt
                              ? new Date(fee.dueDate || fee.date || fee.createdAt).toLocaleDateString("en-PK")
                              : "—"}
                          </td>
                          <td className={tdClass}>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${feeStatusColor(fee.status)}`}
                            >
                              {fee.status || "—"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {/* Mobile view */}
                  <div className="block sm:hidden space-y-2">
                    {recentFees.map((fee, i) => (
                      <div key={i} className="p-2.5 border border-slate-100 rounded-md space-y-1.5 bg-slate-50/30">
                        <div className="flex justify-between items-center">
                          <strong className="text-xs font-bold text-slate-800">
                            {fee.student
                              ? `${fee.student.firstName || ""} ${fee.student.lastName || ""}`.trim()
                              : (fee.studentName || "—")}
                          </strong>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${feeStatusColor(fee.status)}`}>
                            {fee.status || "—"}
                          </span>
                        </div>
                        <div className="flex justify-between text-[11px] text-slate-500">
                          <span>Class: {fee.student?.currentClass?.name || fee.className || "—"}</span>
                          <span className="font-semibold text-slate-800">₨ {fee.amount?.toLocaleString() || "—"}</span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Date: {fee.dueDate || fee.date || fee.createdAt ? new Date(fee.dueDate || fee.date || fee.createdAt).toLocaleDateString("en-PK") : "—"}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-400 text-center py-6">
                  No fee records found
                </p>
              )}
            </div>
          )}

          {/* Upcoming Exams + Notices Side by Side */}
          {((isAdmin || assignedPages.includes("exams")) || (isAdmin || assignedPages.includes("notices"))) && (
            <div className={`grid grid-cols-1 ${((isAdmin || assignedPages.includes("exams")) && (isAdmin || assignedPages.includes("notices"))) ? "md:grid-cols-2" : ""} gap-3`}>
              {/* Upcoming Exams */}
              {(isAdmin || assignedPages.includes("exams")) && (
                <div className="bg-white rounded-md border border-slate-100/80 shadow-sm p-3.5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-slate-800">
                      Upcoming Exams
                    </h3>
                    <button
                      onClick={() => navigate("/exams")}
                      className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  {exams.length ? (
                    <>
                      <table className="hidden sm:table w-full">
                        <thead>
                          <tr className="border-b border-slate-100">
                            <th className={thClass}>Exam</th>
                            <th className={thClass}>Subject</th>
                            <th className={thClass}>Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {exams.map((ex, i) => (
                            <tr
                              key={i}
                              className="border-b border-slate-50 hover:bg-slate-50/50"
                            >
                              <td
                                className={tdClass + " font-semibold text-slate-800"}
                              >
                                {ex.title || ex.name || "—"}
                              </td>
                              <td className={tdClass}>
                                {ex.subject || ex.subjectName || "—"}
                              </td>
                              <td className={tdClass + " font-medium"}>
                                {ex.examDate || ex.date
                                  ? new Date(ex.examDate || ex.date).toLocaleDateString("en-PK")
                                  : "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {/* Mobile view */}
                      <div className="block sm:hidden space-y-2">
                        {exams.map((ex, i) => (
                          <div key={i} className="p-2.5 border border-slate-100 rounded-md space-y-1 bg-slate-50/30">
                            <div className="flex justify-between items-center">
                              <strong className="text-xs font-bold text-slate-800">{ex.title || ex.name || "—"}</strong>
                              <span className="text-[10px] text-slate-400">
                                {ex.examDate || ex.date ? new Date(ex.examDate || ex.date).toLocaleDateString("en-PK") : "—"}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Subject: {ex.subject || ex.subjectName || "—"}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-slate-400 text-center py-6">
                      No upcoming exams
                    </p>
                  )}
                </div>
              )}

              {/* Notices */}
              {(isAdmin || assignedPages.includes("notices")) && (
                <div className="bg-white rounded-md border border-slate-100/80 shadow-sm p-3.5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <Megaphone size={16} className="text-indigo-600" /> Notice
                      Board
                    </h3>
                    <button
                      onClick={() => navigate("/notices")}
                      className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  {notices.length ? (
                    <div className="space-y-2.5">
                      {notices.map((n, i) => (
                        <div
                          key={i}
                          className={`p-3 rounded-md border border-slate-100/40 ${priorityStyle(n.priority)}`}
                        >
                          <div className="flex justify-between items-start gap-2">
                            <span className="text-xs font-semibold text-slate-700 line-clamp-1">
                              {n.title}
                            </span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold whitespace-nowrap ${priorityBadge(n.priority)}`}
                            >
                              {n.priority || "Normal"}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1 flex items-center gap-1 font-medium">
                            <Clock size={11} />{" "}
                            {n.publishDate || n.createdAt
                              ? new Date(n.publishDate || n.createdAt).toLocaleDateString("en-PK")
                              : "—"}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 text-center py-6">
                      No notices found
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Side: Sidebar (1/3 width) */}
        <div className="space-y-6">
          {/* Today's Attendance */}
          {(isAdmin || assignedPages.includes("attendance")) && (
            <div className="bg-white rounded-md border border-slate-100/80 shadow-sm p-3.5 space-y-2.5">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100/60">
                <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full" />
                  Student Attendance Status
                </h3>
                <span className="text-[10px] text-emerald-650 bg-emerald-50 px-2 py-0.5 rounded font-extrabold uppercase">
                  {attendance?.date
                    ? new Date(attendance.date).toLocaleDateString("en-PK", {
                        day: "numeric",
                        month: "short",
                      })
                    : "Daily Summary"}
                </span>
              </div>

              {attendance && attTotal > 0 ? (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-6 min-h-[160px]">
                  {/* Left Side: Donut Chart */}
                  <div className="w-[120px] h-[120px] shrink-0 relative flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: "Present", value: attendance.present, color: "#10b981" },
                            { name: "Absent", value: attendance.absent, color: "#f43f5e" },
                            { name: "Leave", value: attendance.leave, color: "#f59e0b" },
                            { name: "Late", value: attendance.late, color: "#6366f1" },
                          ].filter(d => d.value > 0)}
                          cx="50%"
                          cy="50%"
                          innerRadius={38}
                          outerRadius={50}
                          paddingAngle={2}
                          dataKey="value"
                          animationDuration={1200}
                        >
                          {[
                            { name: "Present", value: attendance.present, color: "#10b981" },
                            { name: "Absent", value: attendance.absent, color: "#f43f5e" },
                            { name: "Leave", value: attendance.leave, color: "#f59e0b" },
                            { name: "Late", value: attendance.late, color: "#6366f1" },
                          ].filter(d => d.value > 0).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>

                    {/* Center Text inside Donut */}
                    <div className="absolute text-center">
                      <span className="block text-base font-bold text-slate-800 leading-none">
                        {attPct !== "—" ? `${attPct}%` : "—%"}
                      </span>
                      <span className="text-[7px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">
                        Rate
                      </span>
                    </div>
                  </div>

                  {/* Right Side: Details Grid */}
                  <div className="flex-1 w-full grid grid-cols-2 gap-2">
                    {[
                      { label: "Present", val: attendance.present, color: "text-emerald-700 bg-emerald-50/50 border-emerald-100/50 hover:bg-emerald-50", badge: "bg-emerald-500" },
                      { label: "Absent", val: attendance.absent, color: "text-rose-700 bg-rose-50/50 border-rose-100/50 hover:bg-rose-50", badge: "bg-rose-500" },
                      { label: "Leave", val: attendance.leave, color: "text-amber-700 bg-amber-50/50 border-amber-100/50 hover:bg-amber-50", badge: "bg-amber-500" },
                      { label: "Late", val: attendance.late, color: "text-blue-700 bg-blue-50/50 border-blue-100/50 hover:bg-blue-50", badge: "bg-blue-500" },
                    ].map((a) => (
                      <div key={a.label} className={`p-2 border rounded-md flex flex-col justify-center transition duration-150 ${a.color}`}>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${a.badge}`} />
                          <span className="text-[10px] font-bold truncate opacity-80">{a.label}</span>
                        </div>
                        <span className="text-sm font-bold mt-1 leading-none text-slate-850">{a.val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400 text-center py-6">
                  No student attendance recorded for this date
                </p>
              )}
            </div>
          )}

          {/* Teacher Attendance */}
          {(isAdmin || assignedPages.includes("attendance")) && (
            <div className="bg-white rounded-md border border-slate-100/80 shadow-sm p-3.5 space-y-2.5">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100/60">
                <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                  <span className="w-2 h-2 bg-indigo-500 rounded-full" />
                  Teacher Attendance Status
                </h3>
                <span className="text-[10px] text-indigo-650 bg-indigo-50 px-2 py-0.5 rounded font-extrabold uppercase">
                  {teacherAttendance?.date
                    ? new Date(teacherAttendance.date).toLocaleDateString("en-PK", {
                        day: "numeric",
                        month: "short",
                      })
                    : "Daily Summary"}
                </span>
              </div>

              {teacherAttendance && teacherAttTotal > 0 ? (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-6 min-h-[160px]">
                  {/* Left Side: Donut Chart */}
                  <div className="w-[120px] h-[120px] shrink-0 relative flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: "Present", value: teacherAttendance.present, color: "#10b981" },
                            { name: "Absent", value: teacherAttendance.absent, color: "#f43f5e" },
                            { name: "Leave", value: teacherAttendance.leave, color: "#f59e0b" },
                            { name: "Late", value: teacherAttendance.late, color: "#6366f1" },
                          ].filter(d => d.value > 0)}
                          cx="50%"
                          cy="50%"
                          innerRadius={38}
                          outerRadius={50}
                          paddingAngle={2}
                          dataKey="value"
                          animationDuration={1200}
                        >
                          {[
                            { name: "Present", value: teacherAttendance.present, color: "#10b981" },
                            { name: "Absent", value: teacherAttendance.absent, color: "#f43f5e" },
                            { name: "Leave", value: teacherAttendance.leave, color: "#f59e0b" },
                            { name: "Late", value: teacherAttendance.late, color: "#6366f1" },
                          ].filter(d => d.value > 0).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>

                    {/* Center Text inside Donut */}
                    <div className="absolute text-center">
                      <span className="block text-base font-bold text-slate-800 leading-none">
                        {teacherAttPct !== "—" ? `${teacherAttPct}%` : "—%"}
                      </span>
                      <span className="text-[7px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">
                        Rate
                      </span>
                    </div>
                  </div>

                  {/* Right Side: Details Grid */}
                  <div className="flex-1 w-full grid grid-cols-2 gap-2">
                    {[
                      { label: "Present", val: teacherAttendance.present, color: "text-emerald-700 bg-emerald-50/50 border-emerald-100/50 hover:bg-emerald-50", badge: "bg-emerald-500" },
                      { label: "Absent", val: teacherAttendance.absent, color: "text-rose-700 bg-rose-50/50 border-rose-100/50 hover:bg-rose-50", badge: "bg-rose-500" },
                      { label: "Leave", val: teacherAttendance.leave, color: "text-amber-700 bg-amber-50/50 border-amber-100/50 hover:bg-amber-50", badge: "bg-amber-500" },
                      { label: "Late", val: teacherAttendance.late, color: "text-blue-700 bg-blue-50/50 border-blue-100/50 hover:bg-blue-50", badge: "bg-blue-500" },
                    ].map((a) => (
                      <div key={a.label} className={`p-2 border rounded-md flex flex-col justify-center transition duration-150 ${a.color}`}>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${a.badge}`} />
                          <span className="text-[10px] font-bold truncate opacity-80">{a.label}</span>
                        </div>
                        <span className="text-sm font-bold mt-1 leading-none text-slate-850">{a.val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400 text-center py-6">
                  No teacher attendance recorded for this date
                </p>
              )}
            </div>
          )}

          {/* Quick Links */}
          <div className="bg-white rounded-md border border-slate-100/80 shadow-sm p-3.5 space-y-2.5">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2 pb-3 border-b border-slate-100/60">
              <School size={16} className="text-indigo-600" /> Quick Actions Links
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {visibleQuickLinks.map((link) => {
                const hoverStyle = getQuickLinkStyle(link.name);
                return (
                  <button
                    key={link.name}
                    onClick={() => navigate(link.path)}
                    className={`flex flex-col items-center gap-1.5 p-2 bg-slate-50/30 border border-slate-100/60 rounded-md transition-all duration-150 group text-center cursor-pointer ${hoverStyle}`}
                  >
                    <div className="w-8 h-8 rounded flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                      {link.icon}
                    </div>
                    <span className="text-[10px] text-slate-650 font-bold group-hover:text-inherit transition leading-tight">
                      {link.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Custom Animated Recharts Area Chart for Fees ─────────────────────
function FeeCollectionsChart({ data }) {
  const displayData = data && data.length ? data : [
    { name: "No Data", amount: 0 },
  ];

  return (
    <div className="bg-white rounded-md border border-slate-100/80 shadow-sm p-3.5 space-y-2.5">
      <div className="flex justify-between items-center pb-3 border-b border-slate-100/60">
        <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2">
          <span className="w-2 h-2 bg-indigo-650 rounded-full" />
          Monthly Fee Collections (PKR)
        </h3>
        <span className="text-[10px] text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded font-extrabold uppercase">Real DB Data</span>
      </div>

      <div className="h-[180px] w-full text-xs font-semibold">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={displayData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorFee" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#4f46e5" stopOpacity="0.2" />
                <stop offset="95%" stopColor="#4f46e5" stopOpacity="0.0" />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f8fafc" vertical={false} />
            <XAxis 
              dataKey="name" 
              stroke="#94a3b8" 
              fontSize={9} 
              tickLine={false} 
              axisLine={false} 
            />
            <YAxis 
              stroke="#94a3b8" 
              fontSize={9} 
              tickLine={false} 
              axisLine={false} 
              tickFormatter={(v) => `₨ ${v >= 1000 ? (v / 1000) + "k" : v}`}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: "#0f172a", 
                border: "none", 
                borderRadius: "6px",
                color: "#fff",
                fontSize: "10px",
                fontWeight: "bold"
              }}
              formatter={(v) => [`₨ ${v.toLocaleString()}`, "Amount"]}
            />
            <Area 
              type="monotone" 
              dataKey="amount" 
              stroke="#4f46e5" 
              strokeWidth={2} 
              fillOpacity={1} 
              fill="url(#colorFee)" 
              animationDuration={1200}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// ─── Custom Animated Recharts Donut Chart for Enrollment ──────────────
function StudentEnrollmentChart({ data }) {
  const displayData = data && data.length ? data : [
    { name: "No Class", count: 0 }
  ];

  const totalStudents = displayData.reduce((sum, d) => sum + d.count, 0);
  
  const chartData = displayData.map(d => ({
    ...d,
    value: d.count,
    percentage: totalStudents ? ((d.count / totalStudents) * 100).toFixed(1) : 0
  }));

  const COLORS = [
    "#4f46e5", // Indigo
    "#06b6d4", // Cyan
    "#10b981", // Emerald
    "#f59e0b", // Amber
    "#ec4899", // Pink
    "#8b5cf6", // Purple
    "#3b82f6", // Blue
    "#14b8a6", // Teal
  ];

  return (
    <div className="bg-white rounded-md border border-slate-100/80 shadow-sm p-3.5 space-y-2.5 flex flex-col justify-between">
      <div className="flex justify-between items-center pb-3 border-b border-slate-100/60">
        <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2">
          <span className="w-2 h-2 bg-blue-600 rounded-full" />
          Student Class Enrollment
        </h3>
        <span className="text-[10px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded font-extrabold uppercase">Real DB Data</span>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-6 min-h-[180px]">
        {/* Left Side: Donut Chart */}
        <div className="w-[140px] h-[140px] shrink-0 relative flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={45}
                outerRadius={60}
                paddingAngle={3}
                dataKey="value"
                animationDuration={1200}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="none" />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>

          {/* Center Text inside Donut */}
          <div className="absolute text-center">
            <span className="block text-lg font-bold text-slate-800 leading-none">
              {totalStudents}
            </span>
            <span className="text-[8px] text-slate-400 font-semibold uppercase tracking-wider">
              Total
            </span>
          </div>
        </div>

        {/* Right Side: Beautiful Infographic Legend */}
        <div className="flex-1 w-full space-y-2 max-h-[160px] overflow-y-auto pr-1">
          {chartData.map((d, index) => (
            <div key={index} className="flex items-center justify-between text-xs py-1 border-b border-slate-50/50 last:border-0">
              <div className="flex items-center gap-2 min-w-0">
                <span 
                  className="w-1.5 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                />
                <span className="font-bold text-slate-700 truncate">{d.name}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-slate-400 font-semibold">{d.count} studs</span>
                <span 
                  className="font-bold text-[11px]"
                  style={{ color: COLORS[index % COLORS.length] }}
                >
                  {d.percentage}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
