import TeacherDiary from "../models/Teacher_Diary_Model.js";
import Teacher from "../models/Teacher_Model.js";
import { Class } from "../models/Class_Model.js";
import Subject from "../models/Subject_Model.js";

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

// ── CREATE TEACHER DIARY ENTRY ───────────────────────────────────────────────
export const createDiaryEntry = async (req, res) => {
  try {
    const {
      date,
      class: classId,
      subject: subjectId,
      topicsCovered,
      classWorkNotes,
      homeworkAssigned,
      disciplineRemarks,
    } = req.body;

    if (!classId || !topicsCovered) {
      return res.status(400).json({
        success: false,
        message: "Class and topics covered are required.",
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
      teacherName = "Administration";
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

    const entry = new TeacherDiary({
      date: date ? new Date(date) : new Date(),
      teacher: teacher ? teacher._id : req.userId,
      teacherName,
      class: classId,
      subject: subjectId || null,
      subjectName,
      topicsCovered: topicsCovered.trim(),
      classWorkNotes: classWorkNotes || "",
      homeworkAssigned: homeworkAssigned || "",
      disciplineRemarks: disciplineRemarks || "",
      branch: validBranch,
      schoolSection: req.user.schoolSection || null,
      createdBy: req.userId,
    });

    await entry.save();

    res.status(201).json({
      success: true,
      message: "Teacher diary entry recorded successfully!",
      data: entry,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET TEACHER'S OWN DIARY LOGS ─────────────────────────────────────────────
export const getTeacherDiary = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    const filter = {};

    if (teacher) {
      filter.teacher = teacher._id;
    } else if (req.user.role !== "admin") {
      filter.createdBy = req.userId;
    }

    if (req.query.date) {
      const targetDate = new Date(req.query.date);
      const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
      const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));
      filter.date = { $gte: startOfDay, $lte: endOfDay };
    }

    if (req.query.classId) {
      filter.class = req.query.classId;
    }

    const branchHeader = req.headers["x-branch-id"];
    if (branchHeader && branchHeader !== "null" && branchHeader !== "undefined" && branchHeader !== "") {
      filter.branch = branchHeader;
    }

    const list = await TeacherDiary.find(filter)
      .populate("class", "name section")
      .populate("subject", "subject_name name code")
      .sort({ date: -1, createdAt: -1 });

    res.json({ success: true, count: list.length, data: list });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET DIARY FOR SPECIFIC CLASS (Admin / Academic Incharge) ──────────────────
export const getClassDiary = async (req, res) => {
  try {
    const { classId } = req.params;
    const filter = { class: classId };

    const branchHeader = req.headers["x-branch-id"];
    if (branchHeader && branchHeader !== "null" && branchHeader !== "undefined" && branchHeader !== "") {
      filter.branch = branchHeader;
    }

    const list = await TeacherDiary.find(filter)
      .populate("teacher", "name email phone")
      .populate("subject", "subject_name name code")
      .populate("class", "name section")
      .sort({ date: -1 });

    res.json({ success: true, count: list.length, data: list });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── DELETE DIARY ENTRY ───────────────────────────────────────────────────────
export const deleteDiaryEntry = async (req, res) => {
  try {
    const { id } = req.params;
    const entry = await TeacherDiary.findById(id);

    if (!entry) {
      return res.status(404).json({ success: false, message: "Diary entry not found" });
    }

    if (req.user.role === "teacher") {
      const teacher = await resolveTeacher(req);
      if (
        entry.teacher &&
        teacher &&
        entry.teacher.toString() !== teacher._id.toString()
      ) {
        return res.status(403).json({
          success: false,
          message: "You can only delete your own diary entries.",
        });
      }
    }

    await TeacherDiary.findByIdAndDelete(id);
    res.json({ success: true, message: "Diary entry deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
