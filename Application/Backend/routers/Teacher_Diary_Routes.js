import express from "express";
import { protect } from "../middleware/Auth_Middleware.js";
import {
  createDiaryEntry,
  getTeacherDiary,
  getClassDiary,
  deleteDiaryEntry,
} from "../controllers/Teacher_Diary_Controller.js";

const router = express.Router();

router.use(protect);

router.post("/", createDiaryEntry);
router.get("/", getTeacherDiary);
router.get("/class/:classId", getClassDiary);
router.delete("/:id", deleteDiaryEntry);

export default router;
