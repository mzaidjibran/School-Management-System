import Homework from "../models/Homework_Model.js";
import Teacher from "../models/Teacher_Model.js";
import { Class } from "../models/Class_Model.js";
import Subject from "../models/Subject_Model.js";
import { Student } from "../models/Student_Model.js";

// Helper to resolve teacher
const resolveTeacher = async (req) => {
  if (req.user && req.user.role === "teacher") {
    return await Teacher.findOne({ email: req.user.email.toLowerCase().trim() });
  }
  if (req.user && req.user.role === "admin" && req.query.teacherId) {
    return await Teacher.findById(req.query.teacherId);
  }
  if (req.user && req.user.email) {
    return await Teacher.findOne({ email: req.user.email.toLowerCase().trim() });
  }
  return null;
};

// ── CREATE HOMEWORK ──────────────────────────────────────────────────────────
export const createHomework = async (req, res) => {
  try {
    const {
      title,
      description,
      class: classId,
      subject: subjectId,
      dueDate,
      attachmentUrl,
      instructions,
    } = req.body;

    if (!title || !description || !classId || !dueDate) {
      return res.status(400).json({
        success: false,
        message: "Title, description, class, and due date are required.",
      });
    }

    let teacher = null;
    let teacherName = "Class Teacher";

    if (req.user.role === "teacher") {
      teacher = await resolveTeacher(req);
      if (teacher) {
        teacherName = teacher.name;
      }
    } else if (req.user.role === "admin") {
      teacherName = "School Administration";
      if (req.body.teacherId) {
        const tDoc = await Teacher.findById(req.body.teacherId);
        if (tDoc) {
          teacher = tDoc;
          teacherName = tDoc.name;
        }
      }
    }

    let subjectName = "";
    if (subjectId) {
      const sDoc = await Subject.findById(subjectId);
      if (sDoc) subjectName = sDoc.subject_name || sDoc.name || "";
    }

    const branchHeader = req.headers["x-branch-id"];
    const validBranch =
      branchHeader && branchHeader !== "null" && branchHeader !== "undefined" && branchHeader !== ""
        ? branchHeader
        : req.user?.branch || null;

    const schoolOwnerId =
      req.user.role === "teacher"
        ? req.user.createdBy || teacher?.createdBy || null
        : req.userId;

    const homework = new Homework({
      title: title.trim(),
      description: description.trim(),
      class: classId,
      subject: subjectId || null,
      subjectName,
      teacher: teacher ? teacher._id : null,
      teacherName,
      dueDate: new Date(dueDate),
      attachmentUrl: attachmentUrl || "",
      instructions: instructions || "",
      branch: validBranch,
      schoolSection: req.user.schoolSection || null,
      createdBy: req.userId,
      schoolOwner: schoolOwnerId,
    });

    await homework.save();

    res.status(201).json({
      success: true,
      message: "Homework assigned successfully!",
      data: homework,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET HOMEWORK FOR A CLASS (Student / Teacher / Admin) ───────────────────────
export const getHomeworkByClass = async (req, res) => {
  try {
    const { classId } = req.params;
    if (!classId) {
      return res.status(400).json({ success: false, message: "Class ID is required" });
    }

    const filter = { class: classId };
    const branchHeader = req.headers["x-branch-id"];
    if (branchHeader && branchHeader !== "null" && branchHeader !== "undefined" && branchHeader !== "") {
      filter.branch = branchHeader;
    }

    const list = await Homework.find(filter)
      .populate("subject", "subject_name name code")
      .populate("teacher", "name email phone")
      .populate("class", "name section")
      .sort({ dueDate: 1, createdAt: -1 });

    res.json({ success: true, count: list.length, data: list });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET TEACHER'S ASSIGNED HOMEWORK ──────────────────────────────────────────
export const getTeacherHomework = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    const filter = {};

    if (teacher) {
      filter.teacher = teacher._id;
    } else if (req.user.role !== "admin") {
      filter.createdBy = req.userId;
    }

    const branchHeader = req.headers["x-branch-id"];
    if (branchHeader && branchHeader !== "null" && branchHeader !== "undefined" && branchHeader !== "") {
      filter.branch = branchHeader;
    }

    const list = await Homework.find(filter)
      .populate("class", "name section")
      .populate("subject", "subject_name name code")
      .sort({ createdAt: -1 });

    res.json({ success: true, data: list });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET STUDENT'S OWN CLASS HOMEWORK ─────────────────────────────────────────
export const getStudentHomework = async (req, res) => {
  try {
    let student = null;
    if (req.user && req.user.studentRef) {
      student = await Student.findById(req.user.studentRef).populate("currentClass");
    }

    if (!student && req.user && req.user.email) {
      student = await Student.findOne({ email: req.user.email.toLowerCase() }).populate("currentClass");
    }

    if (!student && req.query.studentId) {
      student = await Student.findById(req.query.studentId).populate("currentClass");
    }

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student record not found for this account.",
      });
    }

    const assignedClass = student.currentClass || student.class;
    if (!assignedClass) {
      return res.status(404).json({
        success: false,
        message: "No class is currently assigned to this student.",
      });
    }

    const classId = assignedClass._id || assignedClass;
    const schoolOwnerId = student.createdBy?._id || student.createdBy;

    const hwFilter = { class: classId };
    if (schoolOwnerId) {
      hwFilter.$or = [
        { schoolOwner: schoolOwnerId },
        { schoolOwner: null },
      ];
    }
    if (student.branch) {
      hwFilter.branch = { $in: [student.branch, null] };
    }

    const list = await Homework.find(hwFilter)
      .populate("class", "name section")
      .populate("subject", "subject_name name code")
      .populate("teacher", "name")
      .sort({ dueDate: 1, createdAt: -1 });

    res.json({
      success: true,
      studentClass: assignedClass,
      data: list,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── DELETE HOMEWORK ──────────────────────────────────────────────────────────
export const deleteHomework = async (req, res) => {
  try {
    const { id } = req.params;
    const homework = await Homework.findById(id);

    if (!homework) {
      return res.status(404).json({ success: false, message: "Homework not found" });
    }

    // Role check: Only admin or the teacher who created it can delete
    if (req.user.role === "teacher") {
      const teacher = await resolveTeacher(req);
      if (
        homework.teacher &&
        teacher &&
        homework.teacher.toString() !== teacher._id.toString()
      ) {
        return res.status(403).json({
          success: false,
          message: "You can only delete homework you assigned.",
        });
      }
    }

    await Homework.findByIdAndDelete(id);
    res.json({ success: true, message: "Homework deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
