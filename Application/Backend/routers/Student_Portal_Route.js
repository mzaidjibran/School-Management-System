import express from "express";
import { protect } from "../middleware/Auth_Middleware.js";
import {
  getStudentDashboard,
  getStudentAttendance,
  getStudentTimetable,
  getStudentResults,
  getStudentFees,
  getStudentNotices,
  changeStudentPassword,
} from "../controllers/Student_Portal_Controller.js";

const router = express.Router();

// All student portal routes require authentication
router.use(protect);

router.get("/dashboard", getStudentDashboard);
router.get("/attendance", getStudentAttendance);
router.get("/timetable", getStudentTimetable);
router.get("/results", getStudentResults);
router.get("/fees", getStudentFees);
router.get("/notices", getStudentNotices);
router.put("/change-password", changeStudentPassword);

export default router;
