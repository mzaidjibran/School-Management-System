import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { Student } from "../models/Student_Model.js";
import User_Model from "../models/User_Model.js";
import { Attendance } from "../models/Attendence_Model.js";
import TimeTable from "../models/TimeTable_model.js";
import { Result, Exam } from "../models/Exam_Model.js";
import { Fee } from "../models/Fee_Model.js";
import Notice from "../models/Notice_Model.js";
import { buildPortalNoticeFilter } from "../utils/noticeFilter.js";
import { createNotificationHelper } from "./Notification_Controller.js";
import {
  computeNetFee,
  resolveFeeStatus,
  syncFeeStatuses,
} from "../utils/feeStatusHelper.js";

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

    const schoolOwnerId = student.createdBy?._id || student.createdBy || req.user?.createdBy;
    const studentNoticeFilter = buildPortalNoticeFilter({
      ownerId: schoolOwnerId,
      audiences: ["all", "students"],
      branchIds: student.branch ? [student.branch?._id || student.branch] : [],
      classIds: student.currentClass ? [student.currentClass?._id || student.currentClass] : [],
      sections: student.schoolSection ? [student.schoolSection] : [],
    });

    // Sync fee statuses for this school before querying fees
    await syncFeeStatuses(schoolOwnerId);

    // Run parallel queries for maximum speed
    const [attendanceList, resultsList, feesList, todayTimetable, noticesList] = await Promise.all([
      Attendance.find({ student: studentId }).sort({ date: -1 }).limit(60).lean(),
      Result.find({ student: studentId })
        .populate("exam", "name subject totalMarks passingMarks examDate")
        .sort({ createdAt: -1 })
        .lean(),
      Fee.find({ student: studentId }).sort({ year: -1, month: -1 }).lean(),
      student.currentClass
        ? TimeTable.findOne({
            class: student.currentClass._id || student.currentClass,
            day: todayDay,
            isActive: true,
          }).lean()
        : null,
      Notice.find(studentNoticeFilter)
        .sort({ publishDate: -1, createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    // Calculate Attendance metrics
    const totalDays = attendanceList.length;
    const presentDays = attendanceList.filter((a) => a.status === "present").length;
    const lateDays = attendanceList.filter((a) => a.status === "late").length;
    const absentDays = attendanceList.filter((a) => a.status === "absent").length;
    const leaveDays = attendanceList.filter((a) => a.status === "leave").length;
    const attendancePercentage =
      totalDays > 0 ? Math.round(((presentDays + lateDays) / totalDays) * 100) : 100;

    // Calculate Fee metrics (net = amount + fine - discount)
    const totalFeeAmount = feesList.reduce((acc, f) => acc + computeNetFee(f), 0);
    const totalPaidAmount = feesList.reduce((acc, f) => acc + (Number(f.paidAmount) || 0), 0);
    const pendingBalance = feesList.reduce(
      (acc, f) => acc + Math.max(0, computeNetFee(f) - (Number(f.paidAmount) || 0)),
      0
    );
    const pendingInvoices = feesList.filter(
      (f) => Math.max(0, computeNetFee(f) - (Number(f.paidAmount) || 0)) > 0 && resolveFeeStatus(f) !== "paid"
    );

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
          isProfileCompleted: Boolean(student.isProfileCompleted),
          profileSubmittedAt: student.profileSubmittedAt || null,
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
    if (!studentId)
      return res.status(404).json({ success: false, error: true, message: "Student not found." });

    const records = await Attendance.find({ student: studentId }).sort({ date: -1 }).lean();

    const totalDays = records.length;
    const presentDays = records.filter((r) => r.status === "present").length;
    const lateDays = records.filter((r) => r.status === "late").length;
    const absentDays = records.filter((r) => r.status === "absent").length;
    const leaveDays = records.filter((r) => r.status === "leave").length;
    const percentage =
      totalDays > 0 ? Math.round(((presentDays + lateDays) / totalDays) * 100) : 100;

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
    if (!studentId)
      return res.status(404).json({ success: false, error: true, message: "Student not found." });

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
    if (!studentId)
      return res.status(404).json({ success: false, error: true, message: "Student not found." });

    const student = await Student.findById(studentId).populate(
      "createdBy",
      "schoolName schoolLogo"
    );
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
    if (!studentId)
      return res.status(404).json({ success: false, error: true, message: "Student not found." });

    const student = await Student.findById(studentId)
      .populate("createdBy", "schoolName schoolLogo")
      .populate("currentClass", "name");
    if (!student) {
      return res.status(404).json({ success: false, error: true, message: "Student not found." });
    }
    const schoolOwnerId = student.createdBy?._id || student.createdBy || req.user?.createdBy;
    await syncFeeStatuses(schoolOwnerId);

    const rawFees = await Fee.find({ student: studentId }).sort({ year: -1, month: -1 }).lean();

    let totalFee = 0;
    let paidFee = 0;
    let pendingBalance = 0;

    const fees = rawFees.map((f) => {
      const net = computeNetFee(f);
      const paid = Number(f.paidAmount) || 0;
      const balance = Math.max(0, net - paid);
      totalFee += net;
      paidFee += paid;
      pendingBalance += balance;
      return {
        ...f,
        status: resolveFeeStatus(f),
        netAmount: net,
        balance,
      };
    });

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
    const studentId = await resolveStudentId(req);
    let schoolOwnerId = req.user?.createdBy;
    let studentBranch = req.user?.branch;
    let studentClass = null;
    let studentSection = null;

    if (studentId) {
      const student = await Student.findById(studentId).select(
        "createdBy branch currentClass schoolSection"
      );
      if (student) {
        schoolOwnerId = student.createdBy?._id || student.createdBy || schoolOwnerId;
        studentBranch = student.branch || studentBranch;
        studentClass = student.currentClass || null;
        studentSection = student.schoolSection || null;
      }
    }

    const noticeFilter = buildPortalNoticeFilter({
      ownerId: schoolOwnerId,
      audiences: ["all", "students"],
      branchIds: studentBranch ? [studentBranch] : [],
      classIds: studentClass ? [studentClass] : [],
      sections: studentSection ? [studentSection] : [],
    });

    const notices = await Notice.find(noticeFilter)
      .sort({ publishDate: -1, createdAt: -1 })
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

// ── GET /api/student-portal/biodata ───────────────────────────────────────────
export const getStudentBioData = async (req, res) => {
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

    const formatImg = (p) => {
      if (!p) return null;
      if (p.startsWith("http://") || p.startsWith("https://")) return p;
      if (p.startsWith("/image/")) return p;
      return `/image/${p.split(/[\\/]/).pop()}`;
    };

    return res.status(200).json({
      success: true,
      error: false,
      data: {
        id: student._id,
        firstName: student.firstName || "",
        lastName: student.lastName || "",
        fullName: `${student.firstName || ""} ${student.lastName || ""}`.trim(),
        dateOfBirth: student.dateOfBirth
          ? new Date(student.dateOfBirth).toISOString().split("T")[0]
          : "",
        gender: student.gender || "male",
        profileImage: formatImg(student.profileImage),
        email: student.email || "",
        phone: student.phone || "",
        address: student.address || "",
        city: student.city || "",
        CNIC: student.CNIC || "",
        religion: student.religion || "",
        nationality: student.nationality || "Pakistani",
        bloodGroup: student.bloodGroup || "",
        motherName: student.motherName || "",
        guardian: {
          name: student.guardian?.name || "",
          relationship: student.guardian?.relationship || "father",
          phone: student.guardian?.phone || "",
          email: student.guardian?.email || "",
          cnic: student.guardian?.cnic || "",
        },
        emergencyName: student.emergencyName || "",
        emergencyPhone: student.emergencyPhone || "",
        previousSchool: student.previousSchool || "",
        medicalInfo: student.medicalInfo || "",
        rollNumber: student.rollNumber || "N/A",
        admissionNumber: student.admissionNumber || "N/A",
        className: student.currentClass?.name || "N/A",
        section: student.section || "A",
        admissionDate: student.admissionDate || null,
        isProfileCompleted: Boolean(student.isProfileCompleted),
        profileSubmittedAt: student.profileSubmittedAt || null,
        schoolName: student.createdBy?.schoolName || req.user?.schoolName || "School ERP",
        schoolLogo: student.createdBy?.schoolLogo || req.user?.schoolLogo || "",
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ── POST /api/student-portal/biodata ──────────────────────────────────────────
export const submitStudentBioData = async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    if (!studentId) {
      return res.status(404).json({
        success: false,
        error: true,
        message: "Student record not linked to this user.",
      });
    }

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({
        success: false,
        error: true,
        message: "Student not found.",
      });
    }

    // STRICT VERIFICATION: Student can only submit ONCE!
    if (student.isProfileCompleted) {
      return res.status(403).json({
        success: false,
        error: true,
        message:
          "Your official Student Bio-Data Form has already been submitted and locked into the school database. Please contact school administration for any corrections.",
      });
    }

    const {
      firstName,
      lastName,
      dateOfBirth,
      gender,
      bloodGroup,
      cnic,
      religion,
      nationality,
      phone,
      email,
      address,
      city,
      fatherName,
      guardianName,
      guardianRelationship,
      motherName,
      parentPhone,
      guardianPhone,
      guardianCnic,
      guardianEmail,
      emergencyName,
      emergencyPhone,
      previousSchool,
      medicalInfo,
    } = req.body;

    // Validate mandatory fields
    if (!firstName || !firstName.trim()) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "Student First Name is mandatory.",
      });
    }
    if (!dateOfBirth) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "Date of Birth is mandatory.",
      });
    }
    if (!gender || !["male", "female", "other"].includes(gender.toLowerCase())) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "Valid Gender is mandatory.",
      });
    }

    const resolvedGuardianName = (guardianName || fatherName || "").trim();
    const resolvedGuardianPhone = (guardianPhone || parentPhone || req.body.fatherPhone || "").trim();

    if (!resolvedGuardianName) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "Father or Guardian Name is mandatory.",
      });
    }
    if (!resolvedGuardianPhone) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "Guardian Phone Number is mandatory.",
      });
    }

    // Update all Student fields
    student.firstName = firstName.trim();
    student.lastName = (lastName || "").trim();
    student.dateOfBirth = new Date(dateOfBirth);
    student.gender = gender.toLowerCase();
    if (bloodGroup) student.bloodGroup = bloodGroup.trim();
    const resolvedCnic = (cnic || req.body.bFormOrCnic || "").trim();
    if (resolvedCnic) student.CNIC = resolvedCnic;
    if (religion) student.religion = religion.trim();
    if (nationality) student.nationality = nationality.trim();
    if (phone) student.phone = phone.trim();
    if (email) student.email = email.toLowerCase().trim();
    if (address) student.address = address.trim();
    if (city) student.city = city.trim();
    if (motherName) student.motherName = motherName.trim();
    const resolvedEmergencyName = (emergencyName || req.body.emergencyContactName || "").trim();
    if (resolvedEmergencyName) student.emergencyName = resolvedEmergencyName;
    const resolvedEmergencyPhone = (emergencyPhone || req.body.emergencyContactPhone || "").trim();
    if (resolvedEmergencyPhone) student.emergencyPhone = resolvedEmergencyPhone;
    if (previousSchool) student.previousSchool = previousSchool.trim();
    const resolvedMedical = (medicalInfo || req.body.medicalConditions || "").trim();
    if (resolvedMedical) student.medicalInfo = resolvedMedical;

    student.guardian = {
      name: resolvedGuardianName,
      relationship: ["father", "mother", "other"].includes(
        (guardianRelationship || "").toLowerCase()
      )
        ? guardianRelationship.toLowerCase()
        : "father",
      phone: resolvedGuardianPhone,
      email: (guardianEmail || "").toLowerCase().trim(),
      cnic: (guardianCnic || req.body.fatherCnic || "").trim(),
    };

    // If profile image was uploaded
    if (req.file) {
      student.profileImage =
        req.file.path ||
        req.file.secure_url ||
        req.file.url ||
        `/image/${req.file.filename}`;
    }

    // Lock the form: can never be submitted again by the student
    student.isProfileCompleted = true;
    student.profileSubmittedAt = new Date();

    await student.save();

    // Sync with User account if exists
    if (req.userId) {
      const userUpdate = {
        Name: `${student.firstName} ${student.lastName || ""}`.trim(),
        gender: student.gender,
      };
      if (student.profileImage) {
        userUpdate.profileImage = student.profileImage;
      }
      await User_Model.findByIdAndUpdate(req.userId, userUpdate);
    }

    // Notify School Administration
    try {
      await createNotificationHelper(
        "Student Bio-Data Submitted",
        `${student.firstName} ${student.lastName || ""} (Roll #${student.rollNumber || student.admissionNumber || "N/A"}) has submitted their official bio-data form.`,
        "student",
        student.createdBy
      );
    } catch (e) {
      console.error("Failed to create admin notification:", e.message);
    }

    return res.status(200).json({
      success: true,
      error: false,
      message: "Student Bio-Data submitted successfully and locked into database!",
      data: {
        isProfileCompleted: true,
        profileSubmittedAt: student.profileSubmittedAt,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: true, message: error.message });
  }
};
