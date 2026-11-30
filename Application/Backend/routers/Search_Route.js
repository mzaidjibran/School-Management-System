import express from "express";
import { protect } from "../middleware/Auth_Middleware.js";
import {
  globalSearch,
  getStudentQuickSummary,
} from "../controllers/Search_Controller.js";

const router = express.Router();

router.use(protect);

router.get("/", globalSearch);
router.get("/student-quick/:id", getStudentQuickSummary);

export default router;
