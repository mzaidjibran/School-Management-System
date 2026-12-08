import { Student } from "../models/Student_Model.js";
import Teacher from "../models/Teacher_Model.js";
import { Class } from "../models/Class_Model.js";
import { Fee } from "../models/Fee_Model.js";
import { Attendance } from "../models/Attendence_Model.js";
import {
  computeNetFee,
  resolveFeeStatus,
  syncFeeStatuses,
} from "../utils/feeStatusHelper.js";

const escapeRegex = (str = "") => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getOwnerAndScope = (req) => {
  const ownerId =
    req.user && req.user.role === "teacher" ? req.user.createdBy : req.userId;
  const branchId = req.headers["x-branch-id"] || null;
  let section = null;
  if (req.user && req.user.role === "teacher") {
    section = req.user.gender === "female" ? "girls" : "boys";
  } else if (req.headers["x-section"] && req.headers["x-section"] !== "all") {
    section = req.headers["x-section"];
  }
  return { ownerId, branchId, section };
};

// ── GET /api/search?q=term ────────────────────────────────────────────────────
export const globalSearch = async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();
    if (!q || q.length < 1) {
      return res.json({
        success: true,
        error: false,
        data: { students: [], teachers: [], classes: [] },
      });
    }

    const regex = new RegExp(escapeRegex(q), "i");
    const { ownerId, branchId, section } = getOwnerAndScope(req);

    // Split multi-word name queries like "Ali Khan"
    const parts = q.split(/\s+/).filter(Boolean);
    const studentOr = [
      { firstName: regex },
      { lastName: regex },
      { rollNumber: regex },
      { admissionNumber: regex },
      { phone: regex },
      { email: regex },
      { familyCode: regex },
      { "guardian.name": regex },
      { "guardian.phone": regex },
      { "guardian.cnic": regex },
    ];
    if (parts.length >= 2) {
      studentOr.push({
        $and: [
          { firstName: new RegExp(escapeRegex(parts[0]), "i") },
          { lastName: new RegExp(escapeRegex(parts.slice(1).join(" ")), "i") },
        ],
      });
    }

    const studentFilter = { createdBy: ownerId, $or: studentOr };
    if (branchId) studentFilter.branch = branchId;
    if (section) studentFilter.schoolSection = section;

    const teacherFilter = {
      userId: ownerId,
      $or: [
        { name: regex },
        { employeeId: regex },
        { phone: regex },
        { email: regex },
        { subject: regex },
        { cnic: regex },
      ],
    };
    if (branchId) teacherFilter.branch = branchId;
    if (section) teacherFilter.schoolSection = section;

    const classFilter = {
      createdBy: ownerId,
      $or: [{ name: regex }, { section: regex }],
    };
    if (branchId) classFilter.branch = branchId;
    if (section) classFilter.schoolSection = section;

    const [students, teachers, classes] = await Promise.all([
      Student.find(studentFilter)
        .select(
          "firstName lastName rollNumber admissionNumber phone guardian profileImage currentClass section status familyCode"
        )
        .populate("currentClass", "name section")
        .limit(8)
        .lean(),
      Teacher.find(teacherFilter)
        .select("name employeeId phone email subject status profileImage")
        .limit(5)
        .lean(),
      Class.find(classFilter)
        .select("name section academicYear capacity status")
        .limit(5)
        .lean(),
    ]);

    return res.json({
      success: true,
      error: false,
      data: { students, teachers, classes },
    });
  } catch (err) {
    return res
      .status(500)
      .json({ success: false, error: true, message: err.message });
  }
};

// ── GET /api/search/student-quick/:id ─────────────────────────────────────────
// Returns instant 360-degree view: profile + attendance summary + fee summary + siblings
export const getStudentQuickSummary = async (req, res) => {
  try {
    const { id } = req.params;
    const { ownerId } = getOwnerAndScope(req);

    const student = await Student.findOne({ _id: id, createdBy: ownerId })
      .populate("currentClass", "name section")
      .lean();

    if (!student) {
      return res
        .status(404)
        .json({ success: false, error: true, message: "Student not found" });
    }

    await syncFeeStatuses(ownerId);

    const [fees, attendanceDocs, siblings] = await Promise.all([
      Fee.find({ student: student._id })
        .sort({ year: -1, month: -1, createdAt: -1 })
        .limit(20)
        .lean(),
      Attendance.find({ student: student._id })
        .sort({ date: -1 })
        .limit(90)
        .lean(),
      student.familyCode
        ? Student.find({
            createdBy: ownerId,
            familyCode: student.familyCode,
            _id: { $ne: student._id },
          })
            .select("firstName lastName rollNumber currentClass status")
            .populate("currentClass", "name section")
            .lean()
        : Promise.resolve([]),
    ]);

    // Fee summary
    let totalBilled = 0;
    let totalPaid = 0;
    let totalDiscount = 0;
    let totalPending = 0;
    fees.forEach((f) => {
      const net = computeNetFee(f);
      const paid = Number(f.paidAmount) || 0;
      totalBilled += net;
      totalPaid += paid;
      totalDiscount += Number(f.discount) || 0;
      totalPending += Math.max(0, net - paid);
    });

    const normalizedRecentFees = fees.slice(0, 5).map((f) => ({
      ...f,
      status: resolveFeeStatus(f),
    }));

    // Attendance summary
    const attCounts = { present: 0, absent: 0, leave: 0, late: 0 };
    attendanceDocs.forEach((a) => {
      const st = String(a.status || "").toLowerCase();
      if (attCounts[st] !== undefined) attCounts[st] += 1;
    });
    const totalDays = attendanceDocs.length;
    const attendanceRate =
      totalDays > 0
        ? Math.round(((attCounts.present + attCounts.late) / totalDays) * 100)
        : null;

    return res.json({
      success: true,
      error: false,
      data: {
        student,
        siblings,
        feeSummary: {
          totalBilled,
          totalPaid,
          totalDiscount,
          totalPending,
          recentFees: normalizedRecentFees,
        },
        attendanceSummary: {
          ...attCounts,
          totalDays,
          attendanceRate,
          recentAttendance: attendanceDocs.slice(0, 5),
        },
      },
    });
  } catch (err) {
    return res
      .status(500)
      .json({ success: false, error: true, message: err.message });
  }
};
