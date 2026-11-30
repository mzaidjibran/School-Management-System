import express from "express";
import { protect } from "../middleware/Auth_Middleware.js";
import { upload } from "../middleware/Upload_Middleware.js";
import {
  getTeacherDashboard,
  getTeacherClasses,
  getClassStudents,
  getAttendanceSheet,
  submitAttendanceSheet,
  getTeacherAttendanceHistory,
  getTeacherTimetable,
  getTeacherExams,
  getExamMarksSheet,
  submitExamMarksSheet,
  getTeacherSalarySlips,
  getTeacherNotices,
  getTeacherProfile,
  updateTeacherProfile,
  changeTeacherPassword,
} from "../controllers/Teacher_Portal_Controller.js";

const router = express.Router();

// Require authenticated session
router.use(protect);

router.get("/dashboard", getTeacherDashboard);
router.get("/classes", getTeacherClasses);
router.get("/classes/:classId/students", getClassStudents);
router.get("/attendance/sheet", getAttendanceSheet);
router.post("/attendance/sheet", submitAttendanceSheet);
router.get("/attendance/my-history", getTeacherAttendanceHistory);
router.get("/timetable", getTeacherTimetable);
router.get("/exams", getTeacherExams);
router.get("/marks", getExamMarksSheet);
router.post("/marks", submitExamMarksSheet);
router.get("/salary", getTeacherSalarySlips);
router.get("/notices", getTeacherNotices);
router.get("/profile", getTeacherProfile);
router.put("/profile", upload.single("profileImage"), updateTeacherProfile);
router.put("/change-password", changeTeacherPassword);

export default router;
