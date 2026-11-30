import Leave from "../models/Leave_Model.js";
import Teacher from "../models/Teacher_Model.js";
import { Student } from "../models/Student_Model.js";
import { Class } from "../models/Class_Model.js";
import { createNotificationHelper } from "./Notification_Controller.js";

// Helper: resolve applicant info
const resolveApplicant = async (req) => {
  if (req.user.role === "teacher") {
    const t = await Teacher.findOne({ email: req.user.email.toLowerCase().trim() });
    if (t) {
      return {
        id: t._id,
        model: "Teacher",
        type: "teacher",
        name: t.name,
        class: null,
        className: "",
        branch: t.branch || req.user.branch || null,
        schoolSection: t.schoolSection || req.user.schoolSection || null,
        ownerId: t.userId || req.user.createdBy || req.userId,
      };
    }
  }

  if (req.user.role === "student") {
    let s = null;
    if (req.user.studentRef) {
      s = await Student.findById(req.user.studentRef).populate("currentClass", "name section");
    } else if (req.user.email) {
      s = await Student.findOne({ email: req.user.email.toLowerCase() }).populate("currentClass", "name section");
    }

    if (s) {
      const assignedClass = s.currentClass || s.class;
      const clsName = assignedClass
        ? `${assignedClass.name}${assignedClass.section ? ` (${assignedClass.section})` : ""}`
        : "";
      const studentName =
        `${s.firstName || ""} ${s.lastName || ""}`.trim() || s.name || req.user.Name || "Student";
      return {
        id: s._id,
        model: "Student",
        type: "student",
        name: studentName,
        class: assignedClass?._id || null,
        className: clsName,
        branch: s.branch || req.user.branch || null,
        schoolSection: s.schoolSection || req.user.schoolSection || null,
        ownerId: s.createdBy || req.user.createdBy || req.userId,
      };
    }
  }

  // Fallback user (staff/admin)
  return {
    id: req.user._id,
    model: "User",
    type: req.user.role === "admin" ? "staff" : req.user.role || "staff",
    name: req.user.Name || req.user.name || "School Staff",
    class: null,
    className: "",
    branch: req.user.branch || null,
    schoolSection: req.user.schoolSection || null,
    ownerId: req.user.createdBy || req.userId,
  };
};

// ── APPLY FOR LEAVE ──────────────────────────────────────────────────────────
export const applyLeave = async (req, res) => {
  try {
    const { leaveType, startDate, endDate, reason } = req.body;

    if (!startDate || !endDate || !reason) {
      return res.status(400).json({
        success: false,
        message: "Start date, end date, and reason are required.",
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (end < start) {
      return res.status(400).json({
        success: false,
        message: "End date cannot be earlier than start date.",
      });
    }

    const diffMs = end - start;
    const totalDays = Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)) + 1);

    const applicant = await resolveApplicant(req);

    const branchHeader = req.headers["x-branch-id"];
    const validBranch =
      branchHeader && branchHeader !== "null" && branchHeader !== "undefined" && branchHeader !== ""
        ? branchHeader
        : applicant.branch || req.user?.branch || null;

    const ownerId = applicant.ownerId || req.user?.createdBy || req.userId;

    const leave = new Leave({
      applicantType: applicant.type,
      applicant: applicant.id,
      applicantModel: applicant.model,
      applicantName: applicant.name,
      class: applicant.class,
      className: applicant.className,
      leaveType: leaveType || "casual",
      startDate: start,
      endDate: end,
      totalDays,
      reason: reason.trim(),
      status: "pending",
      branch: validBranch,
      schoolSection: applicant.schoolSection || req.user.schoolSection || null,
      createdBy: ownerId,
    });

    await leave.save();

    // Notify administration
    try {
      await createNotificationHelper(
        "New Leave Request",
        `${applicant.name} (${applicant.type}) has requested ${totalDays} day(s) leave from ${start.toLocaleDateString("en-PK")}.`,
        "leave",
        ownerId
      );
    } catch (e) {
      console.error("Notification creation failed:", e.message);
    }

    res.status(201).json({
      success: true,
      message: "Leave application submitted successfully!",
      data: leave,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET APPLICANT'S OWN LEAVE APPLICATIONS ───────────────────────────────────
export const getMyLeaves = async (req, res) => {
  try {
    const applicant = await resolveApplicant(req);

    const leaves = await Leave.find({
      applicant: applicant.id,
    }).sort({ createdAt: -1 });

    res.json({ success: true, count: leaves.length, data: leaves });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET ALL LEAVE REQUESTS (ADMIN & INCHARGE) ─────────────────────────────────
export const getAllLeavesAdmin = async (req, res) => {
  try {
    const ownerId = req.user && req.user.role === "teacher" ? req.user.createdBy : req.userId;

    const conditions = [];

    if (ownerId) {
      conditions.push({ createdBy: ownerId });
    }

    if (req.query.status && req.query.status !== "all") {
      conditions.push({ status: req.query.status });
    }

    if (req.query.type && req.query.type !== "all") {
      conditions.push({ applicantType: req.query.type });
    }

    const branchHeader = req.headers["x-branch-id"];
    if (
      branchHeader &&
      branchHeader !== "null" &&
      branchHeader !== "undefined" &&
      branchHeader !== "" &&
      branchHeader !== "all"
    ) {
      conditions.push({
        $or: [
          { branch: branchHeader },
          { branch: null },
          { branch: { $exists: false } },
        ],
      });
    }

    const finalFilter =
      conditions.length === 0
        ? {}
        : conditions.length === 1
        ? conditions[0]
        : { $and: conditions };

    const leaves = await Leave.find(finalFilter)
      .populate("reviewedBy", "name")
      .populate("class", "name section")
      .sort({ createdAt: -1 });

    res.json({ success: true, count: leaves.length, data: leaves });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── REVIEW LEAVE APPLICATION (APPROVE / REJECT) ──────────────────────────────
export const reviewLeaveStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, remarks } = req.body;

    if (!["approved", "rejected", "pending"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be approved, rejected, or pending.",
      });
    }

    const leave = await Leave.findById(id);
    if (!leave) {
      return res.status(404).json({ success: false, message: "Leave record not found." });
    }

    leave.status = status;
    leave.reviewerRemarks = remarks || "";
    leave.reviewedBy = req.userId;
    leave.reviewedAt = new Date();

    await leave.save();

    res.json({
      success: true,
      message: `Leave application ${status} successfully!`,
      data: leave,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
