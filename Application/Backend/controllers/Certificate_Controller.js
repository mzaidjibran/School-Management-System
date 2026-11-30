import Certificate from "../models/Certificate_Model.js";
import { Student } from "../models/Student_Model.js";
import { Class } from "../models/Class_Model.js";

// Helper to auto-generate certificate number
const generateCertificateNumber = async (type, ownerId) => {
  const year = new Date().getFullYear();
  const prefix = type === "slc" ? "SLC" : type === "character" ? "CC" : "BFC";
  const regex = new RegExp(`^${prefix}-${year}-`, "i");

  const query = {
    certificateType: type,
    certificateNo: regex,
  };
  if (ownerId) query.issuedBy = ownerId;

  const count = await Certificate.countDocuments(query);

  const seq = String(count + 1).padStart(4, "0");
  return `${prefix}-${year}-${seq}`;
};

// ── ISSUE / GENERATE CERTIFICATE ─────────────────────────────────────────────
export const generateCertificate = async (req, res) => {
  try {
    const ownerId = req.user && req.user.role === "teacher" ? req.user.createdBy : req.userId;
    const {
      certificateType,
      studentId,
      certificateNo,
      leavingDate,
      reasonForLeaving,
      conduct,
      academicPerformance,
      duesStatus,
      remarks,
      updateStudentStatus,
    } = req.body;

    if (!certificateType || !studentId) {
      return res.status(400).json({
        success: false,
        message: "Certificate type and student are required.",
      });
    }

    const student = await Student.findOne({ _id: studentId, createdBy: ownerId }).populate("currentClass", "name section");
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found in your institution." });
    }

    const certNo =
      certificateNo && certificateNo.trim()
        ? certificateNo.trim()
        : await generateCertificateNumber(certificateType, ownerId);

    // Check if certificateNo is already used
    const existing = await Certificate.findOne({ certificateNo: certNo, issuedBy: ownerId });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Certificate number "${certNo}" already exists in records.`,
      });
    }

    const assignedClass = student.currentClass || student.class;
    const className = assignedClass
      ? `${assignedClass.name}${assignedClass.section ? ` (${assignedClass.section})` : ""}`
      : "Standard Class";

    const branchHeader = req.headers["x-branch-id"];
    const validBranch =
      branchHeader && branchHeader !== "null" && branchHeader !== "undefined" && branchHeader !== ""
        ? branchHeader
        : req.user?.branch || null;

    const studentFullName =
      `${student.firstName || ""} ${student.lastName || ""}`.trim() || student.name || "Student";
    const fatherName =
      student.guardian?.name || student.fatherName || "";

    const cert = new Certificate({
      certificateType,
      certificateNo: certNo,
      student: student._id,
      studentName: studentFullName,
      fatherName,
      admissionNo: student.admissionNumber || student.rollNumber || "",
      rollNumber: student.rollNumber || "",
      class: assignedClass?._id || null,
      className,
      dob: student.dateOfBirth || student.dob || null,
      admissionDate: student.admissionDate || student.createdAt || null,
      leavingDate: leavingDate ? new Date(leavingDate) : new Date(),
      reasonForLeaving: reasonForLeaving || "At Parent's Request",
      conduct: conduct || "Good",
      academicPerformance: academicPerformance || "Satisfactory",
      duesStatus: duesStatus || "All school dues cleared up to date",
      remarks: remarks || "",
      issueDate: new Date(),
      issuedBy: req.userId,
      branch: validBranch,
      schoolSection: req.user.schoolSection || null,
    });

    await cert.save();

    // If SLC and admin requested status update
    if (certificateType === "slc" && updateStudentStatus) {
      student.status = "transferred";
      await student.save();
    }

    res.status(201).json({
      success: true,
      message: "Certificate generated and registered successfully!",
      data: cert,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET ALL CERTIFICATES (REGISTER) ──────────────────────────────────────────
export const getAllCertificates = async (req, res) => {
  try {
    const ownerId = req.user && req.user.role === "teacher" ? req.user.createdBy : req.userId;
    const filter = {};
    if (ownerId) filter.issuedBy = ownerId;

    if (req.query.type && req.query.type !== "all") {
      filter.certificateType = req.query.type;
    }

    if (req.query.classId && req.query.classId !== "all") {
      filter.class = req.query.classId;
    }

    const branchHeader = req.headers["x-branch-id"];
    if (branchHeader && branchHeader !== "null" && branchHeader !== "undefined" && branchHeader !== "") {
      filter.branch = branchHeader;
    }

    const list = await Certificate.find(filter)
      .populate("issuedBy", "name")
      .populate("student", "name rollNumber image")
      .sort({ createdAt: -1 });

    res.json({ success: true, count: list.length, data: list });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET SINGLE CERTIFICATE BY ID ─────────────────────────────────────────────
export const getCertificateById = async (req, res) => {
  try {
    const ownerId = req.user && req.user.role === "teacher" ? req.user.createdBy : req.userId;
    const query = { _id: req.params.id };
    if (ownerId) query.issuedBy = ownerId;

    const cert = await Certificate.findOne(query)
      .populate("student")
      .populate("issuedBy", "name");

    if (!cert) {
      return res.status(404).json({ success: false, message: "Certificate not found." });
    }

    res.json({ success: true, data: cert });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── DELETE / REVOKE CERTIFICATE ──────────────────────────────────────────────
export const deleteCertificate = async (req, res) => {
  try {
    const ownerId = req.user && req.user.role === "teacher" ? req.user.createdBy : req.userId;
    const query = { _id: req.params.id };
    if (ownerId) query.issuedBy = ownerId;

    const cert = await Certificate.findOneAndDelete(query);
    if (!cert) {
      return res.status(404).json({ success: false, message: "Certificate not found." });
    }

    res.json({ success: true, message: "Certificate record removed from register." });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
