import { Student } from "../models/Student_Model.js";
import { Result } from "../models/Exam_Model.js";
import {Class} from "../models/Class_Model.js";
import { createNotificationHelper } from "./Notification_Controller.js";

// ─── Create Class ─────────────────────────────────────────────────
export const createClass = async (request, response) => {
  try {
    request.body.createdBy = request.userId;
    if (request.headers["x-branch-id"]) request.body.branch = request.headers["x-branch-id"];
    request.body.schoolSection = request.body.schoolSection || request.headers["x-section"];
    const newClass = await Class.create(request.body);
    await createNotificationHelper(
      "New Class Created",
      `Class "${newClass.name}" (Section ${newClass.section || "N/A"}) has been created successfully.`,
      "class",
      request.userId
    );

    response.status(201).json({
      success: true,
      error: false,
      message: "Class created successfully",
      data: newClass,
    });
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({
        success: false,
        error: true,
        message: "This class already exists.",
      });
    }
    response.status(500).json({
      success: false,
      error: true,
      message: error.message,
    });
  }
};

// ─── Get All Classes ──────────────────────────────────────────────
export const getAllClasses = async (request, response) => {
  try {
    const { academicYear, isActive } = request.query;
    const ownerId = request.user && request.user.role === "teacher" ? request.user.createdBy : request.userId;
    const filter = { createdBy: ownerId };
    if (academicYear) filter.academicYear = academicYear;
    if (isActive !== undefined) filter.isActive = isActive === "true";
    if (request.headers["x-branch-id"]) filter.branch = request.headers["x-branch-id"];
    
    if (request.user && request.user.role === "teacher") {
      const teacherSec = request.user.gender === "female" ? "girls" : "boys";
      filter.$or = [
        { schoolSection: teacherSec },
        { schoolSection: null },
        { schoolSection: { $exists: false } },
        { schoolSection: "all" },
        { schoolSection: "" },
      ];
    } else {
      const sectionParam = request.query.schoolSection || request.query.section;
      const targetSec =
        sectionParam && sectionParam !== "all"
          ? sectionParam
          : !sectionParam && request.headers["x-section"] && request.headers["x-section"] !== "all"
          ? request.headers["x-section"]
          : null;

      if (targetSec) {
        filter.$or = [
          { schoolSection: targetSec },
          { schoolSection: null },
          { schoolSection: { $exists: false } },
          { schoolSection: "all" },
          { schoolSection: "" },
        ];
      }
    }

    const classes = await Class.find(filter)
      .populate("classTeacher", "firstName lastName name email profileImage")
      .sort({ name: 1, section: 1 });

    response.status(200).json({
      success: true,
      error: false,
      message: "Classes fetched successfully",
      data: classes,
      total: classes.length,
    });
  } catch (error) {
    response.status(500).json({
      success: false,
      error: true,
      message: error.message,
    });
  }
};

// ─── Get Single Class ─────────────────────────────────────────────
export const getSingleClass = async (request, response) => {
  try {
    const query = { _id: request.params.id, createdBy: request.userId };
    if (request.headers["x-branch-id"]) query.branch = request.headers["x-branch-id"];
    if (request.headers["x-section"]) query.schoolSection = request.headers["x-section"];

    const singleClass = await Class.findOne(query).populate(
      "classTeacher",
      "firstName lastName name email profileImage"
    );

    if (!singleClass) {
      return response.status(404).json({
        success: false,
        error: true,
        message: "Class not found",
      });
    }

    response.status(200).json({
      success: true,
      error: false,
      message: "Class fetched successfully",
      data: singleClass,
    });
  } catch (error) {
    response.status(500).json({
      success: false,
      error: true,
      message: error.message,
    });
  }
};

// ─── Update Class ─────────────────────────────────────────────────
export const updateClass = async (request, response) => {
  try {
    const query = { _id: request.params.id, createdBy: request.userId };
    if (request.headers["x-branch-id"]) query.branch = request.headers["x-branch-id"];
    if (request.headers["x-section"]) query.schoolSection = request.headers["x-section"];

    const updatedClass = await Class.findOneAndUpdate(
      query,
      request.body,
      { new: true, runValidators: true }
    ).populate("classTeacher", "firstName lastName name email profileImage");

    if (!updatedClass) {
      return response.status(404).json({
        success: false,
        error: true,
        message: "Class not found",
      });
    }

    response.status(200).json({
      success: true,
      error: false,
      message: "Class updated successfully",
      data: updatedClass,
    });
  } catch (error) {
    response.status(500).json({
      success: false,
      error: true,
      message: error.message,
    });
  }
};

export const deleteClass = async (request, response) => {
  try {
    const query = { _id: request.params.id, createdBy: request.userId };
    if (request.headers["x-branch-id"]) query.branch = request.headers["x-branch-id"];
    if (request.headers["x-section"]) query.schoolSection = request.headers["x-section"];

    const deletedClass = await Class.findOneAndDelete(query);

    if (!deletedClass) {
      return response.status(404).json({
        success: false,
        error: true,
        message: "Class not found",
      });
    }

    response.status(200).json({
      success: true,
      error: false,
      message: "Class deleted successfully",
      data: deletedClass,
    });
  } catch (error) {
    response.status(500).json({
      success: false,
      error: true,
      message: error.message,
    });
  }
};

// ─── Get Promotion Preview ─────────────────────────────────────────────────────
export const getPromotionPreview = async (request, response) => {
  try {
    const ownerId = request.user && request.user.role === "teacher" ? request.user.createdBy : request.userId;
    const classId = request.params.id;

    const sourceClass = await Class.findOne({ _id: classId, createdBy: ownerId });
    if (!sourceClass) {
      return response.status(404).json({ success: false, error: true, message: "Class not found" });
    }

    const students = await Student.find({ currentClass: classId, createdBy: ownerId, status: { $ne: "transferred" } })
      .select("firstName lastName rollNumber admissionNumber status profileImage")
      .sort({ rollNumber: 1 });

    const studentIds = students.map((s) => s._id);

    // Fetch latest exam results for these students
    const results = await Result.find({ student: { $in: studentIds } })
      .populate("exam", "name totalMarks passingMarks")
      .sort({ createdAt: -1 })
      .lean();

    const resultMap = {};
    results.forEach((r) => {
      const key = r.student.toString();
      if (!resultMap[key]) {
        resultMap[key] = r;
      }
    });

    const isMatric = /10|matric/i.test(sourceClass.name);

    const previewList = students.map((s) => {
      const res = resultMap[s._id.toString()];
      const isPass = res ? res.status === "pass" : true;
      return {
        _id: s._id,
        name: `${s.firstName} ${s.lastName || ""}`.trim(),
        rollNumber: s.rollNumber || "N/A",
        admissionNumber: s.admissionNumber || "N/A",
        status: s.status,
        profileImage: s.profileImage,
        latestExam: res
          ? {
              examName: res.exam?.name || "Exam",
              obtainedMarks: res.obtainedMarks,
              totalMarks: res.exam?.totalMarks || 100,
              grade: res.grade || "N/A",
              status: res.status,
            }
          : null,
        recommendedAction: !isPass ? "repeat" : isMatric ? "graduate" : "promote",
      };
    });

    return response.status(200).json({
      success: true,
      error: false,
      data: {
        sourceClass: {
          id: sourceClass._id,
          name: sourceClass.name,
          section: sourceClass.section,
          academicYear: sourceClass.academicYear,
          isMatric,
        },
        students: previewList,
      },
    });
  } catch (error) {
    return response.status(500).json({ success: false, error: true, message: error.message });
  }
};

// ─── Execute Promotion / Graduation ────────────────────────────────────────────
export const promoteStudents = async (request, response) => {
  try {
    const ownerId = request.user && request.user.role === "teacher" ? request.user.createdBy : request.userId;
    const { sourceClassId, targetClassId, studentIds, action } = request.body;

    if (!sourceClassId || !action || !Array.isArray(studentIds) || studentIds.length === 0) {
      return response.status(400).json({
        success: false,
        error: true,
        message: "Source class, action, and at least one student must be selected.",
      });
    }

    const sourceClass = await Class.findOne({ _id: sourceClassId, createdBy: ownerId });
    if (!sourceClass) {
      return response.status(404).json({ success: false, error: true, message: "Source class not found." });
    }

    if (action === "graduate") {
      const res = await Student.updateMany(
        { _id: { $in: studentIds }, createdBy: ownerId },
        { $set: { status: "graduated" } }
      );

      await createNotificationHelper(
        "Students Graduated",
        `${studentIds.length} students from class "${sourceClass.name}" were marked as Graduated (Alumni).`,
        "student",
        ownerId
      );

      return response.status(200).json({
        success: true,
        error: false,
        message: `${studentIds.length} students from "${sourceClass.name}" have been marked as Graduated (Alumni)!`,
        modifiedCount: res.modifiedCount,
      });
    } else if (action === "promote") {
      if (!targetClassId) {
        return response.status(400).json({
          success: false,
          error: true,
          message: "Target class is required for promotion.",
        });
      }

      const targetClass = await Class.findOne({ _id: targetClassId, createdBy: ownerId });
      if (!targetClass) {
        return response.status(404).json({ success: false, error: true, message: "Target class not found." });
      }

      const res = await Student.updateMany(
        { _id: { $in: studentIds }, createdBy: ownerId },
        {
          $set: {
            currentClass: targetClass._id,
            section: targetClass.section || "A",
            status: "active",
          },
        }
      );

      await createNotificationHelper(
        "Students Promoted",
        `${studentIds.length} students were successfully promoted from "${sourceClass.name}" to "${targetClass.name}".`,
        "class",
        ownerId
      );

      return response.status(200).json({
        success: true,
        error: false,
        message: `${studentIds.length} students successfully promoted to "${targetClass.name}" (${targetClass.section})!`,
        modifiedCount: res.modifiedCount,
      });
    } else {
      return response.status(400).json({
        success: false,
        error: true,
        message: "Invalid action. Must be 'promote' or 'graduate'.",
      });
    }
  } catch (error) {
    return response.status(500).json({ success: false, error: true, message: error.message });
  }
};
