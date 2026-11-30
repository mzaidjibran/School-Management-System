import express from "express";
import {
  SignUp,
  SignIn,
  ParentSignIn,
  LogOut,
  RefreshAccessToken,
  GetCurrentUser,
  UpdateMyProfile,
  ForgotPassword,
  VerifyOtp,
  ResetPassword,
  GetPrincipals,
  UpdatePrincipal,
  DeletePrincipal,
  UpdateSchoolSettings,
} from "../controllers/Auth_Controller.js";
import { protect, authorize } from "../middleware/Auth_Middleware.js";
import { upload } from "../middleware/Upload_Middleware.js";

const router = express.Router();

// ── Public Routes ─────────────────────────────────────────────────
router.post("/signup",          upload.single("profileImage"), SignUp);
router.post("/signin",          SignIn);
router.post("/parent-signin",   ParentSignIn);
router.post("/logout",          LogOut);
router.post("/refresh-token",   RefreshAccessToken);
router.post("/forgot-password", ForgotPassword);
router.post("/verify-otp",      VerifyOtp);
router.post("/reset-password",  ResetPassword);
router.get("/principals",       GetPrincipals);
router.put("/principals/:id",   upload.single("profileImage"), UpdatePrincipal);
router.delete("/principals/:id", DeletePrincipal);

// ── Protected Routes (login zaruri) ──────────────────────────────
router.put ("/me",              protect, upload.single("profileImage"), UpdateMyProfile);
router.put(
  "/school-settings",
  protect,
  upload.fields([
    { name: "schoolLogo", maxCount: 1 },
    { name: "schoolStamp", maxCount: 1 },
  ]),
  UpdateSchoolSettings
);
router.get("/me", protect, GetCurrentUser);

export default router;