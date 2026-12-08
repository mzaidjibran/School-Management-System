import mongoose from "mongoose";
import bcrypt from "bcrypt";
import Teacher from "../models/Teacher_Model.js";
import { Class } from "../models/Class_Model.js";
import { Student } from "../models/Student_Model.js";
import Subject from "../models/Subject_Model.js";
import TimeTable from "../models/TimeTable_model.js";
import { Attendance } from "../models/Attendence_Model.js";
import { StaffAttendance } from "../models/Staff_Attendence_Model.js";
import { Exam, Result } from "../models/Exam_Model.js";
import { Payroll } from "../models/Payroll_Model.js";
import Notice from "../models/Notice_Model.js";
import { buildPortalNoticeFilter } from "../utils/noticeFilter.js";
import User_Model from "../models/User_Model.js";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// ── Helper: Resolve Teacher Document for Request ─────────────────────────────
const resolveTeacher = async (req) => {
  // If user role is teacher, look up by email
  if (req.user && req.user.role === "teacher") {
    const t = await Teacher.findOne({ email: req.user.email.toLowerCase().trim() }).populate("branch", "name code address");
    if (t) return t;
  }
  // If admin is previewing or testing teacher portal with ?teacherId=...
  if (req.user && req.user.role === "admin") {
    if (req.query.teacherId) {
      return await Teacher.findById(req.query.teacherId).populate("branch", "name code address");
    }
    // Return first active teacher for admin preview
    const firstTeacher = await Teacher.findOne({ status: "active" }).populate("branch", "name code address");
    if (firstTeacher) return firstTeacher;
  }
  // Generic email match
  if (req.user && req.user.email) {
    const t = await Teacher.findOne({ email: req.user.email.toLowerCase().trim() }).populate("branch", "name code address");
    if (t) return t;
  }
  return null;
};

// ── Helper: Get Assigned Class IDs for a Teacher ─────────────────────────────
const getTeacherAssignedClassIds = async (teacherId, teacherDoc = null) => {
  const classIdSet = new Set();

  // 1. Classes where this teacher is the designated classTeacher
  const classesAsTeacher = await Class.find({ classTeacher: teacherId }).select("_id").lean();
  classesAsTeacher.forEach((c) => classIdSet.add(c._id.toString()));

  // 2. Classes in teacherDoc.assignedClasses
  if (teacherDoc && teacherDoc.assignedClasses && teacherDoc.assignedClasses.length > 0) {
    teacherDoc.assignedClasses.forEach((ac) => {
      if (ac.classId) classIdSet.add(ac.classId.toString());
    });
  }

  // 3. Classes in Subject model taught by this teacher
  const subjects = await Subject.find({ teacher: teacherId }).select("class").lean();
  subjects.forEach((s) => {
    if (Array.isArray(s.class)) {
      s.class.forEach((cid) => {
        if (cid) classIdSet.add(cid.toString());
      });
    }
  });

  // 4. Classes from TimeTable periods assigned to this teacher
  const timetables = await TimeTable.find({ "periods.teacher": teacherId }).select("class").lean();
  timetables.forEach((tt) => {
    if (tt.class) classIdSet.add(tt.class.toString());
  });

  // If teacher still has no classes, fallback to all classes in teacher's branch so they can teach/manage
  if (classIdSet.size === 0 && teacherDoc && teacherDoc.branch) {
    const branchClasses = await Class.find({ branch: teacherDoc.branch }).limit(5).select("_id").lean();
    branchClasses.forEach((c) => classIdSet.add(c._id.toString()));
  }

  return Array.from(classIdSet);
};

// ── 1. GET /api/teacher-portal/dashboard ──────────────────────────────────────
export const getTeacherDashboard = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(404).json({
        success: false,
        error: true,
        message: "Teacher record not found for this account.",
      });
    }

    const assignedClassIds = await getTeacherAssignedClassIds(teacher._id, teacher);
    const todayDay = DAYS[new Date().getDay()];

    const ownerId = teacher.userId || req.user?.createdBy || (req.user?.role === "admin" ? req.user._id : null);
    const teacherSection = teacher.schoolSection || (teacher.gender === "female" ? "girls" : teacher.gender === "male" ? "boys" : null);
    const teacherNoticeFilter = buildPortalNoticeFilter({
      ownerId,
      audiences: ["all", "teachers", "staff"],
      branchIds: teacher.branch ? [teacher.branch._id || teacher.branch] : [],
      sections: teacherSection ? [teacherSection] : [],
    });

    // Parallel fetch: classes details, total students, today's schedule, personal attendance, notices
    const [classes, totalStudentsCount, todayTimetables, myAttendanceList, recentNotices] = await Promise.all([
      Class.find({ _id: { $in: assignedClassIds } }).lean(),
      Student.countDocuments({ currentClass: { $in: assignedClassIds }, status: "active" }),
      TimeTable.find({
        "periods.teacher": teacher._id,
        day: todayDay,
        isActive: true,
      })
        .populate("class", "name section room")
        .lean(),
      StaffAttendance.find({ teacher: teacher._id })
        .sort({ date: -1 })
        .limit(30)
        .lean(),
      Notice.find(teacherNoticeFilter)
        .sort({ publishDate: -1, createdAt: -1 })
        .limit(4)
        .lean(),
    ]);

    // Extract today's specific lectures for this teacher
    const todayLectures = [];
    todayTimetables.forEach((tt) => {
      tt.periods.forEach((p) => {
        if (p.teacher && p.teacher.toString() === teacher._id.toString()) {
          todayLectures.push({
            periodNumber: p.periodNumber,
            startTime: p.startTime,
            endTime: p.endTime,
            subject: p.subject,
            room: p.room || tt.class?.room || "Classroom",
            className: tt.class?.name || "Class",
            section: tt.class?.section || "A",
            type: p.type || "lecture",
          });
        }
      });
    });
    todayLectures.sort((a, b) => (a.startTime || "").localeCompare(b.startTime || ""));

    // Attendance stats for current teacher (last 30 days)
    const totalStaffDays = myAttendanceList.length;
    const presentStaffDays = myAttendanceList.filter((a) => a.status === "present").length;
    const lateStaffDays = myAttendanceList.filter((a) => a.status === "late").length;
    const leaveStaffDays = myAttendanceList.filter((a) => a.status === "leave").length;
    const attendancePercentage = totalStaffDays > 0 ? Math.round(((presentStaffDays + lateStaffDays) / totalStaffDays) * 100) : 100;

    // School Info from User/Admin
    const adminUser = await User_Model.findById(teacher.userId).select("schoolName schoolLogo").lean();

    res.json({
      success: true,
      data: {
        teacher: {
          _id: teacher._id,
          employeeId: teacher.employeeId,
          name: teacher.name,
          email: teacher.email,
          phone: teacher.phone,
          qualification: teacher.qualification,
          specialization: teacher.specialization,
          subject: teacher.subject,
          profileImage: teacher.profileImage,
          joiningDate: teacher.joiningDate,
          salaryBasis: teacher.salaryBasis,
          branchName: teacher.branch?.name || adminUser?.schoolName || "Main Branch",
        },
        school: {
          name: adminUser?.schoolName || "School ERP",
          logo: adminUser?.schoolLogo || null,
        },
        stats: {
          assignedClassesCount: assignedClassIds.length,
          totalStudentsCount,
          todayLecturesCount: todayLectures.length,
          attendanceRate: attendancePercentage,
          totalStaffDays,
          presentStaffDays,
          lateStaffDays,
          leaveStaffDays,
        },
        todayLectures,
        assignedClasses: classes.map((c) => ({
          _id: c._id,
          name: c.name,
          section: c.section,
          room: c.room,
          academicYear: c.academicYear,
        })),
        recentNotices,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── 2. GET /api/teacher-portal/classes ────────────────────────────────────────
export const getTeacherClasses = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(404).json({ success: false, error: true, message: "Teacher not found" });
    }

    const assignedClassIds = await getTeacherAssignedClassIds(teacher._id, teacher);
    const classes = await Class.find({ _id: { $in: assignedClassIds } }).lean();

    // Populate student counts for each class
    const classesWithCounts = await Promise.all(
      classes.map(async (c) => {
        const studentCount = await Student.countDocuments({ currentClass: c._id, status: "active" });
        return {
          ...c,
          studentCount,
          isClassTeacher: c.classTeacher && c.classTeacher.toString() === teacher._id.toString(),
        };
      })
    );

    res.json({ success: true, count: classesWithCounts.length, data: classesWithCounts });
  } catch (error) {
    res.status(500).json({ success: false, error: true, message: error.message });
  }
};

const formatStudentForTeacher = (s) => ({
  ...s,
  name: s.name || `${s.firstName || ""} ${s.lastName || ""}`.trim() || "Student",
  fatherName: s.fatherName || s.guardian?.name || "",
  phone: s.phone || s.guardian?.phone || "",
  guardianPhone: s.guardianPhone || s.guardian?.phone || s.phone || "",
});

const getUtcDayBounds = (dateInput) => {
  const dateStr = dateInput
    ? new Date(dateInput).toISOString().split("T")[0]
    : new Date().toISOString().split("T")[0];
  return {
    startOfDay: new Date(`${dateStr}T00:00:00.000Z`),
    middayDate: new Date(`${dateStr}T12:00:00.000Z`),
    endOfDay: new Date(`${dateStr}T23:59:59.999Z`),
  };
};

// ── 3. GET /api/teacher-portal/classes/:classId/students ───────────────────────
export const getClassStudents = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(404).json({ success: false, error: true, message: "Teacher not found" });
    }

    const { classId } = req.params;
    const assignedClassIds = await getTeacherAssignedClassIds(teacher._id, teacher);

    // Verify teacher is authorized to view this class
    if (!assignedClassIds.map((id) => id.toString()).includes(classId.toString()) && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        error: true,
        message: "You are not authorized to access students of this class.",
      });
    }

    const [classDoc, rawStudents] = await Promise.all([
      Class.findById(classId).lean(),
      Student.find({ currentClass: classId, status: "active" })
        .sort({ rollNumber: 1, firstName: 1, name: 1 })
        .select("firstName lastName name rollNumber gender fatherName guardian phone guardianPhone bloodGroup profileImage dateOfBirth status")
        .lean(),
    ]);

    const students = rawStudents.map(formatStudentForTeacher);

    res.json({
      success: true,
      class: classDoc,
      count: students.length,
      data: students,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── 4. GET /api/teacher-portal/attendance/sheet ───────────────────────────────
export const getAttendanceSheet = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(404).json({ success: false, error: true, message: "Teacher not found" });
    }

    const { classId, date } = req.query;
    if (!classId) {
      return res.status(400).json({ success: false, error: true, message: "Class ID is required" });
    }

    const { startOfDay, endOfDay } = getUtcDayBounds(date);

    const [rawStudents, existingAttendance] = await Promise.all([
      Student.find({ currentClass: classId, status: "active" })
        .sort({ rollNumber: 1, firstName: 1, name: 1 })
        .select("firstName lastName name rollNumber gender fatherName guardian profileImage")
        .lean(),
      Attendance.find({
        class: classId,
        date: { $gte: startOfDay, $lte: endOfDay },
      }).lean(),
    ]);

    const students = rawStudents.map(formatStudentForTeacher);

    // Map existing attendance by studentId
    const attendanceMap = new Map();
    existingAttendance.forEach((att) => {
      attendanceMap.set(att.student.toString(), att);
    });

    const sheet = students.map((s) => {
      const record = attendanceMap.get(s._id.toString());
      return {
        studentId: s._id,
        name: s.name,
        fatherName: s.fatherName,
        rollNumber: s.rollNumber,
        gender: s.gender,
        profileImage: s.profileImage,
        status: record ? record.status : "present", // default to present if not marked
        lateMinutes: record ? record.lateMinutes : 0,
        remarks: record ? record.remarks : "",
        isMarked: Boolean(record),
      };
    });

    res.json({
      success: true,
      classId,
      date: startOfDay.toISOString().split("T")[0],
      totalStudents: students.length,
      markedCount: existingAttendance.length,
      data: sheet,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── 5. POST /api/teacher-portal/attendance/sheet ──────────────────────────────
export const submitAttendanceSheet = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(404).json({ success: false, error: true, message: "Teacher not found" });
    }

    const { classId, date, records } = req.body;
    if (!classId || !records || !Array.isArray(records)) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "classId and records array are required",
      });
    }

    const assignedClassIds = await getTeacherAssignedClassIds(teacher._id, teacher);
    if (!assignedClassIds.map((id) => id.toString()).includes(classId.toString()) && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        error: true,
        message: "You are not authorized to mark attendance for this class.",
      });
    }

    const classDoc = await Class.findById(classId).lean();
    const { startOfDay, middayDate: targetDate, endOfDay } = getUtcDayBounds(date);

    // Upsert each attendance record
    const ops = records.map((r) => {
      return Attendance.findOneAndUpdate(
        {
          student: r.studentId,
          class: classId,
          date: { $gte: startOfDay, $lte: endOfDay },
        },
        {
          $set: {
            student: r.studentId,
            class: classId,
            date: targetDate,
            status: r.status || "present",
            lateMinutes: Number(r.lateMinutes) || 0,
            remarks: r.remarks || null,
            branch: teacher.branch?._id || teacher.branch || classDoc?.branch || null,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    });

    await Promise.all(ops);

    res.json({
      success: true,
      message: `Attendance marked successfully for ${records.length} students!`,
      savedCount: records.length,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── 6. GET /api/teacher-portal/attendance/my-history ─────────────────────────
export const getTeacherAttendanceHistory = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(404).json({ success: false, error: true, message: "Teacher not found" });
    }

    const history = await StaffAttendance.find({ teacher: teacher._id })
      .sort({ date: -1 })
      .limit(60)
      .lean();

    const summary = {
      total: history.length,
      present: history.filter((h) => h.status === "present").length,
      late: history.filter((h) => h.status === "late").length,
      leave: history.filter((h) => h.status === "leave").length,
      absent: history.filter((h) => h.status === "absent").length,
    };

    res.json({ success: true, summary, data: history });
  } catch (error) {
    res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── 7. GET /api/teacher-portal/timetable ──────────────────────────────────────
export const getTeacherTimetable = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(404).json({ success: false, error: true, message: "Teacher not found" });
    }

    const timetables = await TimeTable.find({
      "periods.teacher": teacher._id,
      isActive: true,
    })
      .populate("class", "name section room")
      .lean();

    // Group periods by day
    const dayOrder = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const weeklySchedule = {};
    dayOrder.forEach((d) => (weeklySchedule[d] = []));

    timetables.forEach((tt) => {
      if (weeklySchedule[tt.day]) {
        tt.periods.forEach((p) => {
          if (p.teacher && p.teacher.toString() === teacher._id.toString()) {
            weeklySchedule[tt.day].push({
              _id: p._id,
              periodNumber: p.periodNumber,
              startTime: p.startTime,
              endTime: p.endTime,
              subject: p.subject,
              room: p.room || tt.class?.room || "Room",
              className: tt.class?.name,
              section: tt.class?.section,
              classId: tt.class?._id,
              type: p.type || "lecture",
            });
          }
        });
      }
    });

    // Sort periods inside each day
    dayOrder.forEach((d) => {
      weeklySchedule[d].sort((a, b) => (a.startTime || "").localeCompare(b.startTime || ""));
    });

    res.json({
      success: true,
      teacherId: teacher._id,
      schedule: weeklySchedule,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── 8. GET /api/teacher-portal/exams ──────────────────────────────────────────
export const getTeacherExams = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(404).json({ success: false, error: true, message: "Teacher not found" });
    }

    const assignedClassIds = await getTeacherAssignedClassIds(teacher._id, teacher);

    const exams = await Exam.find({ class: { $in: assignedClassIds } })
      .populate("class", "name section")
      .sort({ examDate: -1 })
      .lean();

    res.json({ success: true, count: exams.length, data: exams });
  } catch (error) {
    res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── 9. GET /api/teacher-portal/marks ──────────────────────────────────────────
export const getExamMarksSheet = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(404).json({ success: false, error: true, message: "Teacher not found" });
    }

    const { examId } = req.query;
    if (!examId) {
      return res.status(400).json({ success: false, error: true, message: "examId is required" });
    }

    const exam = await Exam.findById(examId).populate("class", "name section").lean();
    if (!exam) {
      return res.status(404).json({ success: false, error: true, message: "Exam not found" });
    }

    const assignedClassIds = await getTeacherAssignedClassIds(teacher._id, teacher);
    if (!assignedClassIds.map((id) => id.toString()).includes(exam.class._id.toString()) && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        error: true,
        message: "You are not authorized to manage marks for this exam.",
      });
    }

    const [rawStudents, results] = await Promise.all([
      Student.find({ currentClass: exam.class._id, status: "active" })
        .sort({ rollNumber: 1, firstName: 1, name: 1 })
        .select("firstName lastName name rollNumber gender fatherName guardian profileImage")
        .lean(),
      Result.find({ exam: examId }).lean(),
    ]);

    const students = rawStudents.map(formatStudentForTeacher);

    const resultMap = new Map();
    results.forEach((r) => resultMap.set(r.student.toString(), r));

    const sheet = students.map((s) => {
      const resDoc = resultMap.get(s._id.toString());
      return {
        studentId: s._id,
        name: s.name,
        fatherName: s.fatherName,
        rollNumber: s.rollNumber,
        profileImage: s.profileImage,
        obtainedMarks: resDoc ? resDoc.obtainedMarks : "",
        grade: resDoc ? resDoc.grade : "-",
        status: resDoc ? resDoc.status : "-",
        remarks: resDoc ? resDoc.remarks : "",
        isEntered: Boolean(resDoc),
      };
    });

    res.json({
      success: true,
      exam: {
        _id: exam._id,
        name: exam.name,
        subject: exam.subject,
        className: exam.class?.name,
        section: exam.class?.section,
        totalMarks: exam.totalMarks,
        passingMarks: exam.passingMarks,
        examDate: exam.examDate,
      },
      data: sheet,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── 10. POST /api/teacher-portal/marks ─────────────────────────────────────────
export const submitExamMarksSheet = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(404).json({ success: false, error: true, message: "Teacher not found" });
    }

    const { examId, results } = req.body;
    if (!examId || !results || !Array.isArray(results)) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "examId and results array are required",
      });
    }

    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({ success: false, error: true, message: "Exam not found" });
    }

    const assignedClassIds = await getTeacherAssignedClassIds(teacher._id, teacher);
    if (!assignedClassIds.map((id) => id.toString()).includes(exam.class.toString()) && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        error: true,
        message: "You are not authorized to manage marks for this exam.",
      });
    }

    // Save/update marks for each student
    for (const item of results) {
      if (item.obtainedMarks !== "" && item.obtainedMarks !== null && !isNaN(item.obtainedMarks)) {
        const marks = Number(item.obtainedMarks);
        const percentage = (marks / exam.totalMarks) * 100;
        let grade = "F";
        if (percentage >= 90) grade = "A+";
        else if (percentage >= 80) grade = "A";
        else if (percentage >= 70) grade = "B";
        else if (percentage >= 60) grade = "C";
        else if (percentage >= 50) grade = "D";

        const status = marks >= exam.passingMarks ? "pass" : "fail";

        await Result.findOneAndUpdate(
          { exam: examId, student: item.studentId },
          {
            $set: {
              exam: examId,
              student: item.studentId,
              obtainedMarks: marks,
              grade,
              status,
              remarks: item.remarks || "",
              enteredBy: req.userId,
            },
          },
          { upsert: true, new: true }
        );
      }
    }

    if (
      results.some((item) => item.obtainedMarks !== "" && item.obtainedMarks !== null && !isNaN(item.obtainedMarks)) &&
      ["scheduled", "ongoing", "Upcoming", "Ongoing"].includes(exam.status)
    ) {
      await Exam.findByIdAndUpdate(examId, { status: "completed" });
    }

    res.json({
      success: true,
      message: "Marks saved and grades updated successfully!",
      savedCount: results.length,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── 11. GET /api/teacher-portal/salary (Strictly own payslips only) ─────────────
export const getTeacherSalarySlips = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(404).json({ success: false, error: true, message: "Teacher not found" });
    }

    // Strict security: query ONLY this teacher's payroll records
    const payrolls = await Payroll.find({ teacher: teacher._id })
      .populate("branch", "name address")
      .sort({ createdAt: -1 })
      .lean();

    const adminUser = await User_Model.findById(teacher.userId).select("schoolName schoolLogo").lean();

    res.json({
      success: true,
      teacher: {
        _id: teacher._id,
        name: teacher.name,
        employeeId: teacher.employeeId,
        designation: teacher.qualification,
        salaryBasis: teacher.salaryBasis,
        baseSalary: teacher.salary,
        branch: teacher.branch?.name || adminUser?.schoolName || "Main Campus",
      },
      school: {
        name: adminUser?.schoolName || "School ERP",
        logo: adminUser?.schoolLogo || null,
      },
      count: payrolls.length,
      data: payrolls,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── 12. GET /api/teacher-portal/notices ────────────────────────────────────────
export const getTeacherNotices = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    const ownerId = teacher?.userId || req.user?.createdBy || (req.user?.role === "admin" ? req.user._id : null);
    const teacherSection = teacher?.schoolSection || (teacher?.gender === "female" ? "girls" : teacher?.gender === "male" ? "boys" : null);

    const filter = buildPortalNoticeFilter({
      ownerId,
      audiences: ["all", "teachers", "staff"],
      branchIds: teacher?.branch ? [teacher.branch._id || teacher.branch] : [],
      sections: teacherSection ? [teacherSection] : [],
    });

    const notices = await Notice.find(filter)
      .sort({ publishDate: -1, createdAt: -1 })
      .lean();

    res.json({ success: true, count: notices.length, data: notices });
  } catch (error) {
    res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── 13. GET /api/teacher-portal/profile ────────────────────────────────────────
export const getTeacherProfile = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(404).json({ success: false, error: true, message: "Teacher not found" });
    }

    const [adminUser, assignedClassIds] = await Promise.all([
      User_Model.findById(teacher.userId).select("schoolName schoolLogo").lean(),
      getTeacherAssignedClassIds(teacher._id, teacher),
    ]);

    const classes = await Class.find({ _id: { $in: assignedClassIds } }).select("name section room").lean();

    res.json({
      success: true,
      data: {
        ...teacher.toObject(),
        classes,
        schoolName: adminUser?.schoolName || "School ERP",
        schoolLogo: adminUser?.schoolLogo || null,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── 14. PUT /api/teacher-portal/profile ────────────────────────────────────────
export const updateTeacherProfile = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(404).json({ success: false, error: true, message: "Teacher not found" });
    }

    // Handle Cloudinary profile photo upload
    if (req.file) {
      const photoUrl = req.file.secure_url || req.file.path;
      teacher.profileImage = photoUrl;
      if (req.user) {
        req.user.profileImage = photoUrl;
        await req.user.save();
      }
    } else if (req.body.profileImage) {
      teacher.profileImage = req.body.profileImage;
      if (req.user) {
        req.user.profileImage = req.body.profileImage;
        await req.user.save();
      }
    }

    // Allow updating non-critical fields
    const { phone, alternatePhone, address, city, notes, emergencyContact } = req.body;
    if (phone) teacher.phone = phone;
    if (alternatePhone !== undefined) teacher.alternatePhone = alternatePhone;
    if (address !== undefined) teacher.address = address;
    if (city !== undefined) teacher.city = city;
    if (notes !== undefined) teacher.notes = notes;
    if (emergencyContact) teacher.emergencyContact = emergencyContact;

    await teacher.save();

    res.json({
      success: true,
      message: "Profile details updated successfully!",
      data: teacher,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── 15. PUT /api/teacher-portal/change-password ────────────────────────────────
export const changeTeacherPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "Current password and new password are required",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "New password must be at least 6 characters",
      });
    }

    const user = await User_Model.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, error: true, message: "User not found" });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "Current password does not match",
      });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.json({
      success: true,
      message: "Password changed successfully! Please use new password on next login.",
    });
  } catch (error) {
    res.status(500).json({ success: false, error: true, message: error.message });
  }
};
