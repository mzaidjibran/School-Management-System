import express from "express";
import {
  createClass,
  getAllClasses,
  getSingleClass,
  updateClass,
  deleteClass,
  getPromotionPreview,
  promoteStudents,
} from "../controllers/Class_Controller.js";

import { protect } from "../middleware/Auth_Middleware.js";

const router = express.Router();

router.use(protect);

router.get("/:id/promotion-preview", getPromotionPreview);
router.post("/promote", promoteStudents);
router.post("/", createClass);            // POST   /api/classes
router.get("/", getAllClasses);           // GET    /api/classes
router.get("/:id", getSingleClass);       // GET    /api/classes/:id
router.put("/:id", updateClass);          // PUT    /api/classes/:id
router.delete("/:id", deleteClass);       // DELETE /api/classes/:id

export default router;
