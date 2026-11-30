import express from "express";
import { protect } from "../middleware/Auth_Middleware.js";
import {
  generateCertificate,
  getAllCertificates,
  getCertificateById,
  deleteCertificate,
} from "../controllers/Certificate_Controller.js";

const router = express.Router();

router.use(protect);

router.post("/", generateCertificate);
router.get("/", getAllCertificates);
router.get("/:id", getCertificateById);
router.delete("/:id", deleteCertificate);

export default router;
