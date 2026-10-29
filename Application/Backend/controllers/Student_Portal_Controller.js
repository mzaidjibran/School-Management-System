import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { Student } from "../models/Student_Model.js";
import User_Model from "../models/User_Model.js";
import { Attendance } from "../models/Attendence_Model.js";
import TimeTable from "../models/TimeTable_model.js";
import { Result, Exam } from "../models/Exam_Model.js";
import { Fee } from "../models/Fee_Model.js";
import Notice from "../models/Notice_Model.js";

// Helper to resolve studentId
const resolveStudentId = async (req) => {
  if (req.user && req.user.role === "student" && req.user.studentRef) {
    return req.user.studentRef;
  }
  // Admin preview support
  if (req.user && req.user.role === "admin" && req.query.studentId) {
    return req.query.studentId;
  }
  // Fallback: search student by email
  if (req.user && req.user.email) {
    const s = await Student.findOne({ email: req.user.email.toLowerCase() });
    if (s) return s._id;
  }
  return null;
};

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// ── GET /api/student-portal/dashboard ──────────────────────────────────────────
export const getStudentDashboard = async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    if (!studentId) {
      return res.status(404).json({
        success: false,
        error: true,
        message: "Student record not linked to this user.",
      });
    }

    const student = await Student.findById(studentId)
      .populate("currentClass", "name grade section")
      .populate("createdBy", "schoolName schoolLogo");

    if (!student) {
      return res.status(404).json({
        success: false,
        error: true,
        message: "Student not found.",
      });
    }

    const todayDay = DAYS[new Date().getDay()];

    // Run parallel queries for maximum speed
    const [attendanceList, resultsList, feesList, todayTimetable, noticesList] = await Promise.all([
      Attendance.find({ student: studentId }).sort({ date: -1 }).limit(60).lean(),
      Result.find({ student: studentId }).populate("exam", "name subject totalMarks passingMarks examDate").sort({ createdAt: -1 }).lean(),
      Fee.find({ student: studentId }).sort({ year: -1, month: -1 }).lean(),
      student.currentClass
        ? TimeTable.findOne({ class: student.currentClass._id || student.currentClass, day: todayDay, isActive: true }).lean()
        : null,
      Notice.find({ status: "published", targetAudience: { $in: ["all", "students"] } }).sort({ publishDate: -1 }).limit(5).lean(),
    ]);

    // Calculate Attendance metrics
    const totalDays = attendanceList.length;
    const presentDays = attendanceList.filter((a) => a.status === "present").length;
    const lateDays = attendanceList.filter((a) => a.status === "late").length;
    const absentDays = attendanceList.filter((a) => a.status === "absent").length;
    const leaveDays = attendanceList.filter((a) => a.status === "leave").length;
    const attendancePercentage = totalDays > 0 ? Math.round(((presentDays + lateDays) / totalDays) * 100) : 100;

    // Calculate Fee metrics
    const totalFeeAmount = feesList.reduce((acc, f) => acc + (f.amount || 0), 0);
    const totalPaidAmount = feesList.reduce((acc, f) => acc + (f.paidAmount || 0), 0);
    const pendingBalance = Math.max(0, totalFeeAmount - totalPaidAmount);
    const pendingInvoices = feesList.filter((f) => f.status === "pending" || f.status === "partial" || f.status === "overdue");

    // Calculate Exam metrics
    const totalExams = resultsList.length;
    const passedExams = resultsList.filter((r) => r.status === "pass").length;
    let totalPctSum = 0;
    let gradedCount = 0;
    resultsList.forEach((r) => {
      if (r.exam && r.exam.totalMarks) {
        totalPctSum += (r.obtainedMarks / r.exam.totalMarks) * 100;
        gradedCount++;
      }
    });
    const averageScore = gradedCount > 0 ? Math.round(totalPctSum / gradedCount) : 0;

    return res.status(200).json({
      success: true,
      error: false,
      data: {
        student: {
          id: student._id,
          name: `${student.firstName} ${student.lastName || ""}`.trim(),
          firstName: student.firstName,
          lastName: student.lastName,
          rollNumber: student.rollNumber || "N/A",
          admissionNumber: student.admissionNumber || "N/A",
          className: student.currentClass?.name || "N/A",
          section: student.section || "A",
          gender: student.gender,
          dateOfBirth: student.dateOfBirth,
          bloodGroup: student.bloodGroup || "N/A",
          guardianName: student.guardian?.name || "N/A",
          guardianPhone: student.guardian?.phone || "N/A",
          profileImage: student.profileImage || null,
          schoolName: student.createdBy?.schoolName || req.user.schoolName || "School ERP",
          schoolLogo: student.createdBy?.schoolLogo || req.user.schoolLogo || "",
        },
        stats: {
          attendance: {
            totalDays,
            presentDays,
            lateDays,
            absentDays,
            leaveDays,
            percentage: attendancePercentage,
          },
          fees: {
            totalFee: totalFeeAmount,
            paidFee: totalPaidAmount,
            pendingBalance,
            pendingCount: pendingInvoices.length,
            status: pendingBalance === 0 ? "paid" : "pending",
          },
          exams: {
            totalExams,
            passedExams,
            averageScore,
          },
        },
        todaySchedule: todayTimetable ? todayTimetable.periods || [] : [],
        recentAttendance: attendanceList.slice(0, 10),
        recentResults: resultsList.slice(0, 5),
        recentFees: feesList.slice(0, 5),
        notices: noticesList,
      },
    });
  } catch (error) {
    console.error("Student portal dashboard error:", error);
    return res.status(500).json({
      success: false,
      error: true,
      message: error.message || "Failed to load student dashboard.",
    });
  }
};

// ── GET /api/student-portal/attendance ─────────────────────────────────────────
export const getStudentAttendance = async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    if (!studentId) return res.status(404).json({ success: false, error: true, message: "Student not found." });

    const records = await Attendance.find({ student: studentId }).sort({ date: -1 }).lean();

    const totalDays = records.length;
    const presentDays = records.filter((r) => r.status === "present").length;
    const lateDays = records.filter((r) => r.status === "late").length;
    const absentDays = records.filter((r) => r.status === "absent").length;
    const leaveDays = records.filter((r) => r.status === "leave").length;
    const percentage = totalDays > 0 ? Math.round(((presentDays + lateDays) / totalDays) * 100) : 100;

    return res.status(200).json({
      success: true,
      error: false,
      data: {
        summary: { totalDays, presentDays, lateDays, absentDays, leaveDays, percentage },
        records,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── GET /api/student-portal/timetable ──────────────────────────────────────────
export const getStudentTimetable = async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    if (!studentId) return res.status(404).json({ success: false, error: true, message: "Student not found." });

    const student = await Student.findById(studentId).populate("currentClass", "name");
    if (!student || !student.currentClass) {
      return res.status(200).json({ success: true, error: false, data: [] });
    }

    const timetables = await TimeTable.find({
      class: student.currentClass._id || student.currentClass,
      isActive: true,
    })
      .populate("periods.teacher", "name fullName")
      .lean();

    return res.status(200).json({
      success: true,
      error: false,
      data: {
        className: student.currentClass?.name || "",
        section: student.section || "A",
        timetables,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── GET /api/student-portal/results ────────────────────────────────────────────
export const getStudentResults = async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    if (!studentId) return res.status(404).json({ success: false, error: true, message: "Student not found." });

    const student = await Student.findById(studentId).populate("createdBy", "schoolName schoolLogo");
    const results = await Result.find({ student: studentId })
      .populate({
        path: "exam",
        populate: { path: "class", select: "name" },
      })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      error: false,
      data: {
        student: {
          name: `${student.firstName} ${student.lastName || ""}`.trim(),
          rollNumber: student.rollNumber,
          profileImage: student.profileImage,
          schoolName: student.createdBy?.schoolName || req.user.schoolName || "",
          schoolLogo: student.createdBy?.schoolLogo || req.user.schoolLogo || "",
        },
        results,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── GET /api/student-portal/fees ───────────────────────────────────────────────
export const getStudentFees = async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    if (!studentId) return res.status(404).json({ success: false, error: true, message: "Student not found." });

    const student = await Student.findById(studentId).populate("createdBy", "schoolName schoolLogo").populate("currentClass", "name");
    const fees = await Fee.find({ student: studentId }).sort({ year: -1, month: -1 }).lean();

    const totalFee = fees.reduce((sum, f) => sum + (f.amount || 0), 0);
    const paidFee = fees.reduce((sum, f) => sum + (f.paidAmount || 0), 0);
    const pendingBalance = Math.max(0, totalFee - paidFee);

    return res.status(200).json({
      success: true,
      error: false,
      data: {
        student: {
          name: `${student.firstName} ${student.lastName || ""}`.trim(),
          rollNumber: student.rollNumber,
          admissionNumber: student.admissionNumber,
          className: student.currentClass?.name || "",
          section: student.section || "",
          schoolName: student.createdBy?.schoolName || req.user.schoolName || "",
          schoolLogo: student.createdBy?.schoolLogo || req.user.schoolLogo || "",
        },
        summary: { totalFee, paidFee, pendingBalance },
        fees,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── GET /api/student-portal/notices ────────────────────────────────────────────
export const getStudentNotices = async (req, res) => {
  try {
    const notices = await Notice.find({
      status: "published",
      targetAudience: { $in: ["all", "students"] },
    })
      .sort({ publishDate: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      error: false,
      data: notices,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── PUT /api/student-portal/change-password ────────────────────────────────────
export const changeStudentPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "Current password and new password are required.",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "New password must be at least 6 characters.",
      });
    }

    const user = await User_Model.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, error: true, message: "User account not found." });
    }

    const matches = await bcrypt.compare(currentPassword, user.password);
    if (!matches) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "Current password does not match.",
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    return res.status(200).json({
      success: true,
      error: false,
      message: "Password updated successfully!",
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: true, message: error.message });
  }
};
