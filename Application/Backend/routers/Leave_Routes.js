import express from "express";
import { protect } from "../middleware/Auth_Middleware.js";
import {
  applyLeave,
  getMyLeaves,
  getAllLeavesAdmin,
  reviewLeaveStatus,
} from "../controllers/Leave_Controller.js";

const router = express.Router();

router.use(protect);

router.post("/apply", applyLeave);
router.get("/my", getMyLeaves);
router.get("/admin", getAllLeavesAdmin);
router.put("/review/:id", reviewLeaveStatus);

export default router;
