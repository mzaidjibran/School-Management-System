import express from "express";
import { protect } from "../middleware/Auth_Middleware.js";
import {
  createHomework,
  getHomeworkByClass,
  getTeacherHomework,
  getStudentHomework,
  deleteHomework,
} from "../controllers/Homework_Controller.js";

const router = express.Router();

router.use(protect);

router.post("/", createHomework);
router.get("/teacher", getTeacherHomework);
router.get("/student", getStudentHomework);
router.get("/class/:classId", getHomeworkByClass);
router.delete("/:id", deleteHomework);

export default router;
