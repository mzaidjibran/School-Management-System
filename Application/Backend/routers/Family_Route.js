import express from "express";
import { protect } from "../middleware/Auth_Middleware.js";
import {
  getFamilies,
  linkFamily,
  unlinkStudent,
  autoLinkMatches,
  generateFamilyFees,
  getFamilyChallan,
  collectFamilyFees,
} from "../controllers/Family_Controller.js";

const router = express.Router();

router.use(protect);

router.get("/", getFamilies);
router.post("/link", linkFamily);
router.post("/unlink", unlinkStudent);
router.post("/auto-link", autoLinkMatches);
router.post("/:familyCode/generate-fees", generateFamilyFees);
router.get("/:familyCode/challan", getFamilyChallan);
router.post("/:familyCode/collect", collectFamilyFees);

export default router;
