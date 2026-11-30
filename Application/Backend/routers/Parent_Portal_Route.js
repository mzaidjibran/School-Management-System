import express from "express";
import { protect } from "../middleware/Auth_Middleware.js";
import {
  getParentOverview,
  getParentChildAttendance,
  getParentChildHomeworkAndDiary,
  getParentChildResults,
  getParentFees,
  getParentChildLeaves,
  applyParentChildLeave,
  getParentNotices,
  changeParentPassword,
} from "../controllers/Parent_Portal_Controller.js";

const router = express.Router();

router.use(protect);

router.get("/overview", getParentOverview);
router.get("/attendance", getParentChildAttendance);
router.get("/homework", getParentChildHomeworkAndDiary);
router.get("/results", getParentChildResults);
router.get("/fees", getParentFees);
router.get("/leaves", getParentChildLeaves);
router.post("/leaves", applyParentChildLeave);
router.get("/notices", getParentNotices);
router.put("/change-password", changeParentPassword);

export default router;
