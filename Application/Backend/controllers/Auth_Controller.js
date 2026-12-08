import mongoose from "mongoose";
import { Student } from "../models/Student_Model.js";
import Teacher from "../models/Teacher_Model.js";
import { Class } from "../models/Class_Model.js";
import Subject from "../models/Subject_Model.js";
import { Fee } from "../models/Fee_Model.js";
import { Exam, Result } from "../models/Exam_Model.js";
import { Attendance } from "../models/Attendence_Model.js";
import { StaffAttendance } from "../models/Staff_Attendence_Model.js";
import { Payroll } from "../models/Payroll_Model.js";
import Notice from "../models/Notice_Model.js";
import TimeTable from "../models/TimeTable_model.js";
import Homework from "../models/Homework_Model.js";
import TeacherDiary from "../models/Teacher_Diary_Model.js";
import Leave from "../models/Leave_Model.js";
import Certificate from "../models/Certificate_Model.js";
import { Expense } from "../models/Expense_Model.js";
import { Notification } from "../models/Notification_Model.js";
import { Branch } from "../models/Branch_Model.js";
import User_Model from "../models/User_Model.js";
import RefreshToken from "../models/refreshToken.js";
import otpModel from "../models/otpModel.js";
import { toSafeUser } from "../utils/userHelpers.js";
import { sendOtpEmail } from "../utils/sendEmail.js";
import {
  generateAccessToken,
  generateRefreshToken,
} from "../utils/generateToken.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

// ── Helper
const saveRefreshToken = (userId, token) =>
  RefreshToken.create({
    userId,
    token,
    expiresIn: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

// ── Sign Up
export const SignUp = async (request, response) => {
  try {
    const { Name, email, password, schoolName } = request.body;

    if (!Name || !email || !password)
      return response
        .status(400)
        .json({
          success: false,
          error: true,
          message: "Name, email and password are required!",
        });

    if (password.length < 6)
      return response
        .status(400)
        .json({
          success: false,
          error: true,
          message: "Password must be at least 6 characters!",
        });

    const existing = await User_Model.findOne({
      email: email.toLowerCase().trim(),
    });
    if (existing)
      return response
        .status(400)
        .json({
          success: false,
          error: true,
          message: "This email is already registered!",
        });

    let profileImage = null;
    if (request.file) {
      profileImage = request.file.path || request.file.secure_url;
    }

    const newUser = await User_Model.create({
      Name: Name.trim(),
      email: email.toLowerCase().trim(),
      password: await bcrypt.hash(password, 10),
      schoolName: schoolName ? schoolName.trim() : "",
      profileImage,
      role: "admin",
      createdBy: null,
    });

    return response.status(201).json({
      success: true,
      error: false,
      message: "Account created. Please login!",
      data: toSafeUser(newUser),
    });
  } catch (error) {
    response
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

const normalizeAssetUrl = (val) => {
  if (!val) return "";
  if (val.startsWith("http://") || val.startsWith("https://")) return val;
  if (val.startsWith("/image/")) return val;
  return `/image/${val.split(/[\\/]/).pop()}`;
};

const attachSchoolBranding = (target, source) => {
  if (!source) return;
  target.schoolName = source.schoolName || "";
  target.schoolLogo = normalizeAssetUrl(source.schoolLogo);
  target.schoolAddress = source.schoolAddress || "";
  target.schoolPhone = source.schoolPhone || "";
  target.schoolEmail = source.schoolEmail || "";
  target.schoolStamp = normalizeAssetUrl(source.schoolStamp);
  target.schoolBrandColor = source.schoolBrandColor || "#1a446c";
  target.siblingDiscountPercent =
    typeof source.siblingDiscountPercent === "number"
      ? source.siblingDiscountPercent
      : 10;
};

const getSafeUserWithSchool = async (user) => {
  if (!user) return null;
  const safeUser = toSafeUser(user);
  if (
    (user.role === "teacher" || user.role === "student" || user.role === "parent") &&
    user.createdBy
  ) {
    const admin = await User_Model.findById(user.createdBy);
    attachSchoolBranding(safeUser, admin);
  } else if (user.role === "admin") {
    attachSchoolBranding(safeUser, user);
  }

  if (user.role === "student" && user.studentRef) {
    try {
      const studentDoc = await Student.findById(user.studentRef).populate("currentClass");
      if (studentDoc) {
        safeUser.studentInfo = {
          studentId: studentDoc._id,
          firstName: studentDoc.firstName,
          lastName: studentDoc.lastName,
          rollNumber: studentDoc.rollNumber,
          admissionNumber: studentDoc.admissionNumber,
          className: studentDoc.currentClass?.name || "",
          section: studentDoc.section || "",
          profileImage: studentDoc.profileImage || safeUser.profileImage,
        };
      }
    } catch (e) {
      console.error("Error populating studentInfo in auth:", e.message);
    }
  }
  return safeUser;
};

// ── Parent / Guardian Helpers & Sign In ─────────────────────────────────────
const normalizeGuardianPhone = (phone = "") => {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : "";
};

const normalizeGuardianCnic = (cnic = "") => {
  const digits = String(cnic || "").replace(/\D/g, "");
  return digits.length === 13 ? digits : "";
};

const buildSeparatorRegex = (digitsStr, anchoredStart = false) => {
  const escaped = digitsStr.split("").join("[\\s\\-()]*");
  return new RegExp((anchoredStart ? "^\\s*" : "") + escaped + "\\s*$");
};

export const ParentSignIn = async (request, response) => {
  try {
    const { identifier, cnic, email, password } = request.body;
    const rawInput = String(identifier || cnic || email || "").trim();

    if (!rawInput || !password) {
      return response.status(400).json({
        success: false,
        error: true,
        message: "Guardian ID Card (CNIC) and password are required!",
      });
    }

    const cnicKey = normalizeGuardianCnic(rawInput);
    if (!cnicKey) {
      return response.status(400).json({
        success: false,
        error: true,
        message: "Please enter a valid 13-digit Guardian ID Card (CNIC).",
      });
    }

    const candidates = await Student.find({
      status: { $nin: ["transferred", "expelled"] },
      "guardian.cnic": buildSeparatorRegex(cnicKey, true),
    })
      .populate("createdBy", "schoolName schoolLogo schoolBrandColor Name")
      .lean();

    // Strict normalized 13-digit CNIC match
    const verifiedMatches = candidates.filter(
      (s) => normalizeGuardianCnic(s.guardian?.cnic) === cnicKey
    );

    if (verifiedMatches.length === 0) {
      return response.status(401).json({
        success: false,
        error: true,
        message:
          "No active student record found with this Guardian ID Card (CNIC). Please ensure Guardian CNIC is registered with the school.",
      });
    }

    // Group strictly by school owner (multi-tenant isolation)
    const schoolGroups = {};
    verifiedMatches.forEach((s) => {
      const sid = String(s.createdBy?._id || s.createdBy || "");
      if (!sid) return;
      if (!schoolGroups[sid]) {
        schoolGroups[sid] = {
          schoolId: sid,
          schoolName:
            s.createdBy?.schoolName || s.createdBy?.Name || "School Institution",
          schoolLogo: normalizeAssetUrl(s.createdBy?.schoolLogo || ""),
          students: [],
        };
      }
      schoolGroups[sid].students.push(s);
    });

    const distinctSchools = Object.values(schoolGroups);
    if (distinctSchools.length === 0) {
      return response.status(401).json({
        success: false,
        error: true,
        message: "Student institution configuration is missing.",
      });
    }

    // Direct match without school selection popup
    let chosenGroup = distinctSchools[0];
    if (distinctSchools.length > 1) {
      for (const grp of distinctSchools) {
        const existingUser = await User_Model.findOne({
          role: "parent",
          createdBy: grp.schoolId,
          parentCnic: cnicKey,
        });
        if (existingUser && (await bcrypt.compare(password, existingUser.password))) {
          chosenGroup = grp;
          break;
        }
      }
    }

    const targetSchoolId = chosenGroup.schoolId;

    // Expand siblings sharing familyCode within the SAME school only
    const familyCodes = [
      ...new Set(
        chosenGroup.students
          .map((s) => (s.familyCode ? String(s.familyCode).trim().toUpperCase() : ""))
          .filter(Boolean)
      ),
    ];

    let allSchoolChildren = [...chosenGroup.students];
    if (familyCodes.length > 0) {
      const siblingDocs = await Student.find({
        createdBy: targetSchoolId,
        familyCode: { $in: familyCodes },
        status: { $nin: ["transferred", "expelled"] },
      }).lean();
      const seenIds = new Set(allSchoolChildren.map((s) => String(s._id)));
      siblingDocs.forEach((sib) => {
        if (!seenIds.has(String(sib._id))) {
          allSchoolChildren.push(sib);
          seenIds.add(String(sib._id));
        }
      });
    }

    const primaryPhone =
      allSchoolChildren
        .map((s) => normalizeGuardianPhone(s.guardian?.phone))
        .find(Boolean) || null;
    const guardianName =
      chosenGroup.students.find((s) => s.guardian?.name?.trim())?.guardian?.name?.trim() ||
      "Parent / Guardian";

    let parentUser = await User_Model.findOne({
      role: "parent",
      createdBy: targetSchoolId,
      parentCnic: cnicKey,
    });

    if (!parentUser) {
      const syntheticEmail = `parent.${targetSchoolId}.${cnicKey}@parent.easysms.internal`;
      const existingByEmail = await User_Model.findOne({ email: syntheticEmail });

      if (existingByEmail && existingByEmail.role === "parent") {
        parentUser = existingByEmail;
      } else {
        const finalEmail = existingByEmail
          ? `parent.${targetSchoolId}.${cnicKey}.${Date.now()}@parent.easysms.internal`
          : syntheticEmail;
        const defaultHashed = await bcrypt.hash("123456", 10);
        parentUser = await User_Model.create({
          Name: guardianName,
          email: finalEmail,
          password: defaultHashed,
          role: "parent",
          parentPhone: primaryPhone,
          parentCnic: cnicKey,
          createdBy: targetSchoolId,
          schoolName: chosenGroup.schoolName || "",
          schoolLogo: chosenGroup.schoolLogo || "",
        });
      }
    }

    const passwordMatches = await bcrypt.compare(password, parentUser.password);
    if (!passwordMatches) {
      return response.status(401).json({
        success: false,
        error: true,
        message: "Invalid Guardian ID Card (CNIC) or password.",
      });
    }

    let dirty = false;
    if (!parentUser.parentCnic) {
      parentUser.parentCnic = cnicKey;
      dirty = true;
    }
    if (!parentUser.parentPhone && primaryPhone) {
      parentUser.parentPhone = primaryPhone;
      dirty = true;
    }
    if ((!parentUser.Name || parentUser.Name === "Parent / Guardian") && guardianName) {
      parentUser.Name = guardianName;
      dirty = true;
    }
    if (dirty) await parentUser.save();

    const accessToken = generateAccessToken(parentUser._id, parentUser.role, parentUser.email);
    const refreshToken = generateRefreshToken(parentUser._id);
    await saveRefreshToken(parentUser._id, refreshToken);

    const safeUser = await getSafeUserWithSchool(parentUser);

    return response.status(200).json({
      success: true,
      error: false,
      message: `Welcome ${parentUser.Name}!`,
      data: { user: safeUser, accessToken, refreshToken },
    });
  } catch (error) {
    return response
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── Sign In
export const SignIn = async (request, response) => {
  try {
    if (request.body?.loginType === "parent") {
      return ParentSignIn(request, response);
    }
    const { email, password, expectedRole } = request.body;

    if (!email || !password)
      return response
        .status(400)
        .json({
          success: false,
          error: true,
          message: "Registered email address and password are required!",
        });

    const normalizedEmail = String(email).trim().toLowerCase();

    // 1. Direct User_Model lookup (Admin, Teacher, or existing Student account)
    let user = await User_Model.findOne({ email: normalizedEmail });

    // 2. If not found in User_Model, check if it matches a registered student by email
    if (!user) {
      const student = await Student.findOne({
        email: normalizedEmail,
        status: { $ne: "transferred" },
      }).populate("createdBy");

      if (student) {
        user = await User_Model.findOne({ studentRef: student._id });
        if (!user) {
          const hashedPassword = await bcrypt.hash("123456", 10);
          user = await User_Model.create({
            Name: `${student.firstName} ${student.lastName || ""}`.trim(),
            email: student.email.toLowerCase().trim(),
            password: hashedPassword,
            role: "student",
            studentRef: student._id,
            gender: student.gender || "male",
            createdBy: student.createdBy?._id || student.createdBy,
            schoolName: student.createdBy?.schoolName || "",
            schoolLogo: student.createdBy?.schoolLogo || "",
            profileImage: student.profileImage || null,
          });
        }
      }
    }

    if (!user || !(await bcrypt.compare(password, user.password)))
      return response
        .status(401)
        .json({
          success: false,
          error: true,
          message: "Invalid email or password. Please use your registered email address.",
        });

    if (expectedRole && expectedRole !== "all" && user.role !== expectedRole) {
      return response.status(403).json({
        success: false,
        error: true,
        message: `This account belongs to the ${user.role.toUpperCase()} portal. Please switch to the ${user.role.toUpperCase()} or All Portals tab to sign in.`,
      });
    }

    const accessToken = generateAccessToken(user._id, user.role, user.email);
    const refreshToken = generateRefreshToken(user._id);
    await saveRefreshToken(user._id, refreshToken);

    const safeUser = await getSafeUserWithSchool(user);

    return response.status(200).json({
      success: true,
      error: false,
      message: `Welcome ${user.Name}!`,
      data: { user: safeUser, accessToken, refreshToken },
    });
  } catch (error) {
    response
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── Refresh Access Token ──────────────────────────────────────────────────────
export const RefreshAccessToken = async (request, response) => {
  try {
    const { refreshToken } = request.body;

    if (!refreshToken)
      return response
        .status(400)
        .json({
          success: false,
          error: true,
          message: "Refresh token is required!",
        });

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch {
      await RefreshToken.deleteOne({ token: refreshToken });
      return response
        .status(401)
        .json({
          success: false,
          error: true,
          message: "Refresh token is invalid or expired!",
        });
    }

    const storedToken = await RefreshToken.findOne({
      token: refreshToken,
      userId: decoded.userId,
    }).populate("userId");

    if (!storedToken)
      return response
        .status(401)
        .json({
          success: false,
          error: true,
          message: "Refresh token not recognised!",
        });

    await RefreshToken.deleteOne({ token: refreshToken });

    const user = storedToken.userId;
    const newAccessToken = generateAccessToken(user._id, user.role, user.email);
    const newRefreshToken = generateRefreshToken(user._id);
    await saveRefreshToken(user._id, newRefreshToken);

    return response.status(200).json({
      success: true,
      error: false,
      data: { accessToken: newAccessToken, refreshToken: newRefreshToken },
    });
  } catch (error) {
    response
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── Logout ────────────────────────────────────────────────────────────────────
export const LogOut = async (request, response) => {
  try {
    const { refreshToken } = request.body;
    if (refreshToken) await RefreshToken.deleteOne({ token: refreshToken });

    return response
      .status(200)
      .json({
        success: true,
        error: false,
        message: "Logged out successfully!",
      });
  } catch (error) {
    response
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── Get Current User Profile ──────────────────────────────────────────────────
export const GetCurrentUser = async (request, response) => {
  try {
    const user = await User_Model.findById(request.userId);
    if (!user)
      return response
        .status(404)
        .json({ success: false, error: true, message: "User not found!" });

    const safeUser = await getSafeUserWithSchool(user);
    return response
      .status(200)
      .json({ success: true, error: false, data: safeUser });
  } catch (error) {
    response
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── Update My Profile ─────────────────────────────────────────────────────────
export const UpdateMyProfile = async (request, response) => {
  try {
    const updateData = { ...request.body };
    delete updateData.password;
    delete updateData.role;

    if (request.file) {
      updateData.profileImage =
        request.file.path ||
        request.file.secure_url ||
        request.file.url ||
        `/image/${request.file.filename}`;
    }

    const updated = await User_Model.findByIdAndUpdate(
      request.userId,
      updateData,
      { new: true },
    );
    if (!updated)
      return response
        .status(404)
        .json({ success: false, error: true, message: "User not found!" });

    const safeUser = await getSafeUserWithSchool(updated);
    return response.status(200).json({
      success: true,
      error: false,
      message: "Profile updated successfully.",
      data: safeUser,
    });
  } catch (error) {
    response
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── Update School Settings ──────────────────────────────────────────────────
export const UpdateSchoolSettings = async (request, response) => {
  try {
    const user = await User_Model.findById(request.userId);
    if (!user) {
      return response
        .status(404)
        .json({ success: false, error: true, message: "User not found!" });
    }

    if (user.role !== "admin") {
      return response.status(403).json({
        success: false,
        error: true,
        message: "Only admins are allowed to update school settings.",
      });
    }

    const {
      schoolName,
      schoolAddress,
      schoolPhone,
      schoolEmail,
      schoolBrandColor,
      siblingDiscountPercent,
      removeLogo,
      removeStamp,
    } = request.body;

    const updateData = {};
    if (schoolName !== undefined) updateData.schoolName = String(schoolName).trim();
    if (schoolAddress !== undefined) updateData.schoolAddress = String(schoolAddress).trim();
    if (schoolPhone !== undefined) updateData.schoolPhone = String(schoolPhone).trim();
    if (schoolEmail !== undefined) updateData.schoolEmail = String(schoolEmail).trim();
    if (schoolBrandColor !== undefined && /^#[0-9A-Fa-f]{3,8}$/.test(String(schoolBrandColor).trim())) {
      updateData.schoolBrandColor = String(schoolBrandColor).trim();
    }
    if (siblingDiscountPercent !== undefined && !Number.isNaN(Number(siblingDiscountPercent))) {
      updateData.siblingDiscountPercent = Math.max(0, Math.min(100, Number(siblingDiscountPercent)));
    }

    const extractFileUrl = (fileObj) =>
      fileObj.path || fileObj.secure_url || fileObj.url || `/image/${fileObj.filename}`;

    const logoFile = request.files?.schoolLogo?.[0] || request.file;
    const stampFile = request.files?.schoolStamp?.[0];

    if (logoFile) {
      updateData.schoolLogo = extractFileUrl(logoFile);
    } else if (removeLogo === "true" || removeLogo === true) {
      updateData.schoolLogo = "";
    }

    if (stampFile) {
      updateData.schoolStamp = extractFileUrl(stampFile);
    } else if (removeStamp === "true" || removeStamp === true) {
      updateData.schoolStamp = "";
    }

    const updated = await User_Model.findByIdAndUpdate(
      request.userId,
      updateData,
      { new: true },
    );
    const safeUser = await getSafeUserWithSchool(updated);

    return response.status(200).json({
      success: true,
      error: false,
      message: "School settings updated successfully.",
      data: safeUser,
    });
  } catch (error) {
    response
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── Forgot Password ───────────────────────────────────────────────────────────
export const ForgotPassword = async (request, response) => {
  try {
    const { email } = request.body;
    const user = await User_Model.findOne({
      email: email?.toLowerCase().trim(),
    });

    if (user) {
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      await otpModel.deleteMany({ email: user.email });
      await otpModel.create({
        email: user.email,
        otp,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      });
      await sendOtpEmail(user.email, otp);
    }

    return response.status(200).json({
      success: true,
      error: false,
      message: "If this email is registered, an OTP has been sent.",
    });
  } catch (error) {
    response
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── Verify OTP ────────────────────────────────────────────────────────────────
export const VerifyOtp = async (request, response) => {
  try {
    const { email, otp } = request.body;

    if (!email || !otp)
      return response
        .status(400)
        .json({
          success: false,
          error: true,
          message: "Email and OTP are required!",
        });

    const otpRecord = await otpModel.findOne({
      email: email.toLowerCase().trim(),
    });

    if (!otpRecord)
      return response
        .status(400)
        .json({
          success: false,
          error: true,
          message: "OTP not found. Please request again!",
        });

    if (new Date() > otpRecord.expiresAt) {
      await otpModel.deleteOne({ email });
      return response
        .status(400)
        .json({
          success: false,
          error: true,
          message: "OTP has expired. Please request again!",
        });
    }

    if (otpRecord.otp !== otp)
      return response
        .status(400)
        .json({ success: false, error: true, message: "Wrong OTP!" });

    const resetToken = jwt.sign(
      { email: email.toLowerCase().trim() },
      process.env.JWT_RESET_SECRET || process.env.JWT_ACCESS_SECRET,
      { expiresIn: "15m" },
    );

    await otpModel.deleteOne({ email });

    return response
      .status(200)
      .json({
        success: true,
        error: false,
        message: "OTP verified!",
        resetToken,
      });
  } catch (error) {
    response
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── Reset Password ────────────────────────────────────────────────────────────
export const ResetPassword = async (request, response) => {
  try {
    const { resetToken, newPassword } = request.body;

    if (!resetToken || !newPassword)
      return response
        .status(400)
        .json({
          success: false,
          error: true,
          message: "Reset token and new password are required!",
        });

    if (newPassword.length < 6)
      return response
        .status(400)
        .json({
          success: false,
          error: true,
          message: "Password must be at least 6 characters!",
        });

    let payload;
    try {
      payload = jwt.verify(
        resetToken,
        process.env.JWT_RESET_SECRET || process.env.JWT_ACCESS_SECRET,
      );
    } catch {
      return response
        .status(400)
        .json({
          success: false,
          error: true,
          message: "Reset token is invalid or expired!",
        });
    }

    const user = await User_Model.findOne({ email: payload.email });
    if (!user)
      return response
        .status(404)
        .json({ success: false, error: true, message: "User not found!" });

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    await RefreshToken.deleteMany({ userId: user._id });

    return response
      .status(200)
      .json({
        success: true,
        error: false,
        message: "Password reset successfully. Please login again!",
      });
  } catch (error) {
    response
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── Get All Principals (Admins) ───────────────────────────────────────────────
export const GetPrincipals = async (request, response) => {
  try {
    const principals = await User_Model.find({ role: "admin" }).select(
      "-password",
    );
    const safePrincipals = principals.map((p) => toSafeUser(p));
    return response.status(200).json({
      success: true,
      error: false,
      data: safePrincipals,
    });
  } catch (error) {
    response
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── Update Principal (Admin) ──────────────────────────────────────────────────
export const UpdatePrincipal = async (request, response) => {
  try {
    const { id } = request.params;
    const { Name, email, password, schoolName } = request.body;

    const user = await User_Model.findOne({ _id: id, role: "admin" });
    if (!user) {
      return response
        .status(404)
        .json({
          success: false,
          error: true,
          message: "Principal account not found!",
        });
    }

    if (Name) user.Name = Name.trim();
    if (schoolName !== undefined) user.schoolName = schoolName.trim();
    if (email) {
      const emailLower = email.toLowerCase().trim();
      if (emailLower !== user.email) {
        const existing = await User_Model.findOne({
          email: emailLower,
          _id: { $ne: id },
        });
        if (existing) {
          return response
            .status(400)
            .json({
              success: false,
              error: true,
              message: "Email is already taken by another account!",
            });
        }
        user.email = emailLower;
      }
    }
    if (password && password.trim().length >= 6) {
      user.password = await bcrypt.hash(password.trim(), 10);
    }
    if (request.file) {
      user.profileImage = request.file.path || request.file.secure_url;
    }

    await user.save();

    return response.status(200).json({
      success: true,
      error: false,
      message: "Principal updated successfully!",
      data: toSafeUser(user),
    });
  } catch (error) {
    return response
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── Delete Principal (Admin) ──────────────────────────────────────────────────
export const DeletePrincipal = async (request, response) => {
  try {
    const { id } = request.params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return response.status(400).json({
        success: false,
        error: true,
        message: "Invalid Principal ID provided!",
      });
    }

    const principal = await User_Model.findOne({ _id: id, role: "admin" });
    if (!principal) {
      return response.status(404).json({
        success: false,
        error: true,
        message: "Principal account not found!",
      });
    }

    const principalId = principal._id;

    // 1. Strictly find all students created by this specific principal
    const studentDocs = await Student.find({ createdBy: principalId }).select("_id").lean();
    const studentIds = studentDocs.map((s) => s._id);

    // 2. Strictly find all classes created by this specific principal
    const classDocs = await Class.find({ createdBy: principalId }).select("_id").lean();
    const classIds = classDocs.map((c) => c._id);

    // 3. Strictly find all teachers created by this specific principal
    const teacherDocs = await Teacher.find({ userId: principalId }).select("_id email").lean();
    const teacherIds = teacherDocs.map((t) => t._id);
    const teacherEmails = teacherDocs
      .map((t) => t.email?.toLowerCase().trim())
      .filter(Boolean);

    // 4. Strictly find all exams created by this specific principal
    const examDocs = await Exam.find({ createdBy: principalId }).select("_id").lean();
    const examIds = examDocs.map((e) => e._id);

    // 5. Cascade Delete: ONLY entities belonging strictly to this principal
    await Promise.all([
      // Results (only for exams or students of this principal)
      Result.deleteMany({
        $or: [
          { exam: { $in: examIds } },
          { student: { $in: studentIds } },
        ],
      }),
      // Student Attendance
      Attendance.deleteMany({ student: { $in: studentIds } }),
      // Staff Attendance
      StaffAttendance.deleteMany({ teacher: { $in: teacherIds } }),
      // Fees
      Fee.deleteMany({
        $or: [
          { createdBy: principalId },
          { student: { $in: studentIds } },
        ],
      }),
      // Payroll
      Payroll.deleteMany({
        $or: [
          { createdBy: principalId },
          { teacher: { $in: teacherIds } },
        ],
      }),
      // Homework
      Homework.deleteMany({
        $or: [
          { createdBy: principalId },
          { class: { $in: classIds } },
          { teacher: { $in: teacherIds } },
        ],
      }),
      // Teacher Diary
      TeacherDiary.deleteMany({
        $or: [
          { createdBy: principalId },
          { class: { $in: classIds } },
          { teacher: { $in: teacherIds } },
        ],
      }),
      // Leaves
      Leave.deleteMany({
        $or: [
          { createdBy: principalId },
          { applicant: { $in: [...studentIds, ...teacherIds] } },
        ],
      }),
      // Certificates
      Certificate.deleteMany({
        $or: [
          { createdBy: principalId },
          { student: { $in: studentIds } },
        ],
      }),
      // Notices
      Notice.deleteMany({ createdBy: principalId }),
      // Timetable
      TimeTable.deleteMany({
        $or: [
          { createdBy: principalId },
          { class: { $in: classIds } },
        ],
      }),
      // Expenses
      Expense.deleteMany({ createdBy: principalId }),
      // Notifications
      Notification.deleteMany({
        $or: [
          { createdBy: principalId },
          { user: principalId },
        ],
      }),
      // Exams
      Exam.deleteMany({ createdBy: principalId }),
      // Subjects
      Subject.deleteMany({ createdBy: principalId }),
      // Classes
      Class.deleteMany({ createdBy: principalId }),
      // Branches
      Branch.deleteMany({ createdBy: principalId }),
      // Students
      Student.deleteMany({ createdBy: principalId }),
      // Teachers
      Teacher.deleteMany({ userId: principalId }),
      // Student, Teacher & Parent login accounts in User_Model
      User_Model.deleteMany({
        $or: [
          { createdBy: principalId, role: { $in: ["student", "teacher", "parent"] } },
          { studentRef: { $in: studentIds } },
          { email: { $in: teacherEmails }, role: "teacher" },
        ],
      }),
      // Refresh Tokens of this principal
      RefreshToken.deleteMany({ userId: principalId }),
    ]);

    // Finally delete the Principal User document itself
    await User_Model.findByIdAndDelete(principalId);

    return response.status(200).json({
      success: true,
      error: false,
      message: `Principal "${principal.Name}" (${principal.email}) and all associated school records were safely and completely deleted.`,
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      error: true,
      message: error.message,
    });
  }
};
