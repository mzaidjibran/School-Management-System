import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "../pages/auth/useAuth.js";

// Core shell & auth (eager for instant initial paint)
import MainLayout from "../components/layouts/MainLayout";
import PublicPageLayout from "../components/layouts/PublicPageLayout";
import Login from "../pages/auth/Login";

// Resilient lazy loader (auto-recovers once if a new deploy invalidates old chunk hashes)
const lazyWithRetry = (importer) =>
  lazy(async () => {
    try {
      const mod = await importer();
      sessionStorage.removeItem("chunk-retry-reloaded");
      return mod;
    } catch (err) {
      const alreadyReloaded = sessionStorage.getItem("chunk-retry-reloaded");
      if (!alreadyReloaded) {
        sessionStorage.setItem("chunk-retry-reloaded", "1");
        window.location.reload();
        return new Promise(() => {});
      }
      throw err;
    }
  });

// Dashboard
const Dashboard = lazyWithRetry(() => import("../pages/dashboard/Dashboard"));

// Students
const StudentPage = lazyWithRetry(
  () => import("../pages/students/StudentPage"),
);
const StudentList = lazyWithRetry(
  () => import("../pages/students/StudentList"),
);
const AddStudent = lazyWithRetry(() => import("../pages/students/AddStudent"));
const StudentIDCards = lazyWithRetry(
  () => import("../pages/students/StudentIDCards"),
);
const CertificateGenerator = lazyWithRetry(
  () => import("../pages/students/CertificateGenerator"),
);
const FamilyManagement = lazyWithRetry(
  () => import("../pages/students/FamilyManagement"),
);
const SchoolSettings = lazyWithRetry(
  () => import("../pages/settings/SchoolSettings"),
);

// Teachers
const TeacherPage = lazyWithRetry(
  () => import("../pages/teachers/TeacherPage"),
);
const TeacherList = lazyWithRetry(
  () => import("../pages/teachers/TeacherList"),
);
const AddTeacher = lazyWithRetry(() => import("../pages/teachers/AddTeacher"));
const TeacherPayroll = lazyWithRetry(
  () => import("../pages/teachers/TeacherPayroll"),
);
const TeacherIDCards = lazyWithRetry(
  () => import("../pages/teachers/TeacherIDCards"),
);
const BiometricUpload = lazyWithRetry(
  () => import("../pages/teachers/BiometricUpload"),
);

// Classes
const ClassPage = lazyWithRetry(() => import("../pages/classes/ClassPage"));
const ClassList = lazyWithRetry(() => import("../pages/classes/ClassList"));
const AddClass = lazyWithRetry(() => import("../pages/classes/AddClass"));
const ClassPromotion = lazyWithRetry(
  () => import("../pages/classes/ClassPromotion"),
);

// Attendance
const AttendancePage = lazyWithRetry(
  () => import("../pages/attendance/AttendancePage"),
);
const AttendanceList = lazyWithRetry(
  () => import("../pages/attendance/AttendanceList"),
);
const MarkAttendance = lazyWithRetry(
  () => import("../pages/attendance/MarkAttendance"),
);
const AttendanceReport = lazyWithRetry(
  () => import("../pages/attendance/AttendanceReport"),
);
const StaffAttendance = lazyWithRetry(
  () => import("../pages/attendance/StaffAttendance"),
);
const StudentBiometricUpload = lazyWithRetry(
  () => import("../pages/attendance/StudentBiometricUpload"),
);
const AdminLeaveList = lazyWithRetry(
  () => import("../pages/attendance/AdminLeaveList"),
);

// Exams
const ExamPage = lazyWithRetry(() => import("../pages/exams/ExamPage"));
const ExamList = lazyWithRetry(() => import("../pages/exams/ExamList"));
const AddExam = lazyWithRetry(() => import("../pages/exams/AddExam"));
const MarksEntry = lazyWithRetry(() => import("../pages/exams/MarksEntry"));
const ResultReport = lazyWithRetry(() => import("../pages/exams/ResultReport"));

// Fees
const FeePage = lazyWithRetry(() => import("../pages/fees/FeePage"));
const FeeList = lazyWithRetry(() => import("../pages/fees/FeeList"));
const FeeCollection = lazyWithRetry(
  () => import("../pages/fees/FeeCollection"),
);
const FeeReport = lazyWithRetry(() => import("../pages/fees/FeeReport"));

// Expenses
const ExpensePage = lazyWithRetry(
  () => import("../pages/expenses/ExpensePage"),
);
const ExpenseList = lazyWithRetry(
  () => import("../pages/expenses/ExpenseList"),
);
const ExpenseAnalytics = lazyWithRetry(
  () => import("../pages/expenses/ExpenseAnalytics"),
);

// Subjects
const SubjectPage = lazyWithRetry(
  () => import("../pages/subjects/SubjectPage"),
);
const SubjectList = lazyWithRetry(
  () => import("../pages/subjects/SubjectList"),
);
const AddSubject = lazyWithRetry(() => import("../pages/subjects/AddSubject"));

// Timetable
const TimetablePage = lazyWithRetry(
  () => import("../pages/timetable/TimetablePage"),
);
const Timetable = lazyWithRetry(() => import("../pages/timetable/Timetable"));
const CreateTimetable = lazyWithRetry(
  () => import("../pages/timetable/CreateTimetable"),
);

// Notices
const NoticePage = lazyWithRetry(() => import("../pages/notices/NoticePage"));
const NoticeBoard = lazyWithRetry(() => import("../pages/notices/NoticeBoard"));
const CreateNotice = lazyWithRetry(
  () => import("../pages/notices/CreateNotice"),
);

// Users
const UserPage = lazyWithRetry(() => import("../pages/users/UserPage"));
const UserList = lazyWithRetry(() => import("../pages/users/UserList"));
const RolesPermissions = lazyWithRetry(
  () => import("../pages/users/RolesPermissions"),
);

// Student Portal Components
const StudentPortalLayout = lazyWithRetry(
  () => import("../pages/studentPortal/StudentPortalLayout"),
);
const StudentDashboard = lazyWithRetry(
  () => import("../pages/studentPortal/StudentDashboard"),
);
const StudentBioData = lazyWithRetry(
  () => import("../pages/studentPortal/StudentBioData"),
);
const StudentAttendance = lazyWithRetry(
  () => import("../pages/studentPortal/StudentAttendance"),
);
const StudentHomework = lazyWithRetry(
  () => import("../pages/studentPortal/StudentHomework"),
);
const StudentTimetable = lazyWithRetry(
  () => import("../pages/studentPortal/StudentTimetable"),
);
const StudentResults = lazyWithRetry(
  () => import("../pages/studentPortal/StudentResults"),
);
const StudentFees = lazyWithRetry(
  () => import("../pages/studentPortal/StudentFees"),
);
const StudentNotices = lazyWithRetry(
  () => import("../pages/studentPortal/StudentNotices"),
);
const StudentProfile = lazyWithRetry(
  () => import("../pages/studentPortal/StudentProfile"),
);
const StudentLeaves = lazyWithRetry(
  () => import("../pages/studentPortal/StudentLeaves"),
);

// Teacher Portal Components
const TeacherPortalLayout = lazyWithRetry(
  () => import("../pages/teacherPortal/TeacherPortalLayout"),
);
const TeacherDashboard = lazyWithRetry(
  () => import("../pages/teacherPortal/TeacherDashboard"),
);
const TeacherClasses = lazyWithRetry(
  () => import("../pages/teacherPortal/TeacherClasses"),
);
const TeacherAttendance = lazyWithRetry(
  () => import("../pages/teacherPortal/TeacherAttendance"),
);
const TeacherHomework = lazyWithRetry(
  () => import("../pages/teacherPortal/TeacherHomework"),
);
const TeacherDiary = lazyWithRetry(
  () => import("../pages/teacherPortal/TeacherDiary"),
);
const TeacherLeaves = lazyWithRetry(
  () => import("../pages/teacherPortal/TeacherLeaves"),
);
const TeacherTimetable = lazyWithRetry(
  () => import("../pages/teacherPortal/TeacherTimetable"),
);
const TeacherMarksEntry = lazyWithRetry(
  () => import("../pages/teacherPortal/TeacherMarksEntry"),
);
const TeacherSalary = lazyWithRetry(
  () => import("../pages/teacherPortal/TeacherSalary"),
);
const TeacherNotices = lazyWithRetry(
  () => import("../pages/teacherPortal/TeacherNotices"),
);
const TeacherProfile = lazyWithRetry(
  () => import("../pages/teacherPortal/TeacherProfile"),
);

// Parent Portal Components
const ParentPortalLayout = lazyWithRetry(
  () => import("../pages/parentPortal/ParentPortalLayout"),
);
const ParentDashboard = lazyWithRetry(
  () => import("../pages/parentPortal/ParentDashboard"),
);
const ParentAttendance = lazyWithRetry(
  () => import("../pages/parentPortal/ParentAttendance"),
);
const ParentHomework = lazyWithRetry(
  () => import("../pages/parentPortal/ParentHomework"),
);
const ParentResults = lazyWithRetry(
  () => import("../pages/parentPortal/ParentResults"),
);
const ParentFees = lazyWithRetry(
  () => import("../pages/parentPortal/ParentFees"),
);
const ParentLeaves = lazyWithRetry(
  () => import("../pages/parentPortal/ParentLeaves"),
);
const ParentNotices = lazyWithRetry(
  () => import("../pages/parentPortal/ParentNotices"),
);
const ParentProfile = lazyWithRetry(
  () => import("../pages/parentPortal/ParentProfile"),
);

// Subtle route transition loader
function RouteLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="flex flex-col items-center gap-2.5">
        <div className="w-7 h-7 border-[3px] border-slate-200 border-t-[#1a446c] rounded-full animate-spin" />
        <span className="text-xs font-medium text-slate-400">Loading...</span>
      </div>
    </div>
  );
}

// ── Protected Route — login nahi to /login pe bhejo ──────────────
function ProtectedRoute({ children }) {
  const { isLoggedIn } = useAuth();
  if (!isLoggedIn) return <Navigate to="/login" replace />;
  return children;
}

// ── Teacher-Only Route Guard ──────────────────────────────────────
function TeacherRoute({ children }) {
  const { isTeacher, isAdmin } = useAuth();
  if (isTeacher || isAdmin) return children;
  return <Navigate to="/login" replace />;
}

// ── Parent-Only Route Guard ───────────────────────────────────────
function ParentRoute({ children }) {
  const { isParent, isAdmin } = useAuth();
  if (isParent || isAdmin) return children;
  return <Navigate to="/login" replace />;
}

// ── Page Permission Route — checks teacher permissions ───────────
function PageRoute({ pageKey, children }) {
  const { isAdmin, assignedPages, isStudent, isTeacher, isParent } = useAuth();
  if (isStudent) return <Navigate to="/student-portal" replace />;
  if (isTeacher) return <Navigate to="/teacher-portal" replace />;
  if (isParent) return <Navigate to="/parent-portal" replace />;
  if (isAdmin) return children;
  if (assignedPages.includes(pageKey)) return children;
  return <Navigate to="/" replace />;
}

// ── Admin-Only Route ─────────────────────────────────────────────
function AdminRoute({ children }) {
  const { isAdmin, isStudent, isTeacher, isParent } = useAuth();
  if (isStudent) return <Navigate to="/student-portal" replace />;
  if (isTeacher) return <Navigate to="/teacher-portal" replace />;
  if (isParent) return <Navigate to="/parent-portal" replace />;
  if (isAdmin) return children;
  return <Navigate to="/" replace />;
}

export default function AppRoutes() {
  const { isLoggedIn, isStudent, isTeacher, isParent } = useAuth();

  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        {/* Public Route — login */}
        <Route
          path="/login"
          element={
            isLoggedIn ? (
              isStudent ? (
                <Navigate to="/student-portal" replace />
              ) : isTeacher ? (
                <Navigate to="/teacher-portal" replace />
              ) : isParent ? (
                <Navigate to="/parent-portal" replace />
              ) : (
                <Navigate to="/" replace />
              )
            ) : (
              <Login />
            )
          }
        />

        {/* ── Student Portal Routes (Isolated, Lightweight Layout) ── */}
        <Route
          path="/student-portal"
          element={
            <ProtectedRoute>
              <StudentPortalLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<StudentDashboard />} />
          <Route path="biodata" element={<StudentBioData />} />
          <Route path="attendance" element={<StudentAttendance />} />
          <Route path="homework" element={<StudentHomework />} />
          <Route path="timetable" element={<StudentTimetable />} />
          <Route path="results" element={<StudentResults />} />
          <Route path="fees" element={<StudentFees />} />
          <Route path="leaves" element={<StudentLeaves />} />
          <Route path="notices" element={<StudentNotices />} />
          <Route path="profile" element={<StudentProfile />} />
        </Route>

        {/* ── Teacher Portal Routes (Dedicated, Clean Role-Based Layout) ── */}
        <Route
          path="/teacher-portal"
          element={
            <ProtectedRoute>
              <TeacherRoute>
                <TeacherPortalLayout />
              </TeacherRoute>
            </ProtectedRoute>
          }
        >
          <Route index element={<TeacherDashboard />} />
          <Route path="classes" element={<TeacherClasses />} />
          <Route path="attendance" element={<TeacherAttendance />} />
          <Route path="homework" element={<TeacherHomework />} />
          <Route path="diary" element={<TeacherDiary />} />
          <Route path="timetable" element={<TeacherTimetable />} />
          <Route path="marks" element={<TeacherMarksEntry />} />
          <Route path="leaves" element={<TeacherLeaves />} />
          <Route path="salary" element={<TeacherSalary />} />
          <Route path="notices" element={<TeacherNotices />} />
          <Route path="profile" element={<TeacherProfile />} />
        </Route>

        {/* ── Parent Portal Routes (Multi-Child Guardian Workspace) ── */}
        <Route
          path="/parent-portal"
          element={
            <ProtectedRoute>
              <ParentRoute>
                <ParentPortalLayout />
              </ParentRoute>
            </ProtectedRoute>
          }
        >
          <Route index element={<ParentDashboard />} />
          <Route path="attendance" element={<ParentAttendance />} />
          <Route path="homework" element={<ParentHomework />} />
          <Route path="results" element={<ParentResults />} />
          <Route path="fees" element={<ParentFees />} />
          <Route path="leaves" element={<ParentLeaves />} />
          <Route path="notices" element={<ParentNotices />} />
          <Route path="profile" element={<ParentProfile />} />
        </Route>

        {/* ── Admin & Staff Routes (MainLayout) ── */}
        <Route
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          {/* Dashboard */}
          <Route
            path="/"
            element={
              isStudent ? (
                <Navigate to="/student-portal" replace />
              ) : isTeacher ? (
                <Navigate to="/teacher-portal" replace />
              ) : isParent ? (
                <Navigate to="/parent-portal" replace />
              ) : (
                <Dashboard />
              )
            }
          />

          {/* Students */}
          <Route
            path="/students"
            element={
              <PageRoute pageKey="students">
                <StudentPage />
              </PageRoute>
            }
          >
            <Route index element={<StudentList />} />
            <Route path="add" element={<AddStudent />} />
            <Route path="id-cards" element={<StudentIDCards />} />
            <Route path="certificates" element={<CertificateGenerator />} />
            <Route path="families" element={<FamilyManagement />} />
          </Route>

          {/* Teachers */}
          <Route
            path="/teachers"
            element={
              <PageRoute pageKey="teachers">
                <TeacherPage />
              </PageRoute>
            }
          >
            <Route index element={<TeacherList />} />
            <Route path="add" element={<AddTeacher />} />
            <Route
              path="payroll"
              element={
                <AdminRoute>
                  <TeacherPayroll />
                </AdminRoute>
              }
            />
            <Route path="id-cards" element={<TeacherIDCards />} />
            <Route
              path="biometric"
              element={
                <AdminRoute>
                  <BiometricUpload />
                </AdminRoute>
              }
            />
          </Route>

          {/* Classes */}
          <Route
            path="/classes"
            element={
              <PageRoute pageKey="classes">
                <ClassPage />
              </PageRoute>
            }
          >
            <Route index element={<ClassList />} />
            <Route path="add" element={<AddClass />} />
            <Route
              path="promotion"
              element={
                <AdminRoute>
                  <ClassPromotion />
                </AdminRoute>
              }
            />
          </Route>

          {/* Attendance */}
          <Route
            path="/attendance"
            element={
              <PageRoute pageKey="attendance">
                <AttendancePage />
              </PageRoute>
            }
          >
            <Route index element={<AttendanceList />} />
            <Route path="mark" element={<MarkAttendance />} />
            <Route path="reports" element={<AttendanceReport />} />
            <Route path="leaves" element={<AdminLeaveList />} />
            <Route
              path="staff"
              element={
                <AdminRoute>
                  <StaffAttendance />
                </AdminRoute>
              }
            />
            <Route
              path="biometric"
              element={
                <AdminRoute>
                  <StudentBiometricUpload />
                </AdminRoute>
              }
            />
          </Route>
          <Route
            path="/leaves"
            element={<Navigate to="/attendance/leaves" replace />}
          />

          {/* Exams */}
          <Route
            path="/exams"
            element={
              <PageRoute pageKey="exams">
                <ExamPage />
              </PageRoute>
            }
          >
            <Route index element={<ExamList />} />
            <Route path="add" element={<AddExam />} />
            <Route path="marks" element={<MarksEntry />} />
            <Route path="results" element={<ResultReport />} />
          </Route>

          {/* Fees */}
          <Route
            path="/fees"
            element={
              <PageRoute pageKey="fees">
                <FeePage />
              </PageRoute>
            }
          >
            <Route index element={<FeeList />} />
            <Route path="collection" element={<FeeCollection />} />
            <Route path="reports" element={<FeeReport />} />
          </Route>

          {/* Expenses — School Expense Management */}
          <Route
            path="/expenses"
            element={
              <AdminRoute>
                <ExpensePage />
              </AdminRoute>
            }
          >
            <Route index element={<ExpenseList />} />
            <Route path="analytics" element={<ExpenseAnalytics />} />
          </Route>

          {/* Subjects */}
          <Route
            path="/subjects"
            element={
              <PageRoute pageKey="subjects">
                <SubjectPage />
              </PageRoute>
            }
          >
            <Route index element={<SubjectList />} />
            <Route path="add" element={<AddSubject />} />
          </Route>

          {/* Timetable */}
          <Route
            path="/timetable"
            element={
              <PageRoute pageKey="timetable">
                <TimetablePage />
              </PageRoute>
            }
          >
            <Route index element={<Timetable />} />
            <Route path="create" element={<CreateTimetable />} />
            <Route path=":id" element={<CreateTimetable />} />
          </Route>

          {/* Notices */}
          <Route
            path="/notices"
            element={
              <PageRoute pageKey="notices">
                <NoticePage />
              </PageRoute>
            }
          >
            <Route index element={<NoticeBoard />} />
            <Route path="create" element={<CreateNotice />} />
            <Route path="edit/:id" element={<CreateNotice />} />
          </Route>

          {/* Settings */}
          <Route
            path="/settings"
            element={
              <AdminRoute>
                <SchoolSettings />
              </AdminRoute>
            }
          />

          <Route
            path="/users"
            element={
              <AdminRoute>
                <UserPage />
              </AdminRoute>
            }
          >
            <Route index element={<UserList />} />
            <Route path="roles" element={<RolesPermissions />} />
          </Route>
        </Route>

        <Route
          path="*"
          element={
            isLoggedIn ? (
              isStudent ? (
                <Navigate to="/student-portal" replace />
              ) : isTeacher ? (
                <Navigate to="/teacher-portal" replace />
              ) : isParent ? (
                <Navigate to="/parent-portal" replace />
              ) : (
                <Navigate to="/" replace />
              )
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
    </Suspense>
  );
}
