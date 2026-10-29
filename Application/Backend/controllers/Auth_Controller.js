import { Student } from "../models/Student_Model.js";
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

const getSafeUserWithSchool = async (user) => {
  if (!user) return null;
  const safeUser = toSafeUser(user);
  if ((user.role === "teacher" || user.role === "student") && user.createdBy) {
    const admin = await User_Model.findById(user.createdBy);
    if (admin) {
      safeUser.schoolName = admin.schoolName || "";
      safeUser.schoolLogo = admin.schoolLogo
        ? admin.schoolLogo.startsWith("http://") ||
          admin.schoolLogo.startsWith("https://")
          ? admin.schoolLogo
          : admin.schoolLogo.startsWith("/image/")
            ? admin.schoolLogo
            : `/image/${admin.schoolLogo.split(/[\\/]/).pop()}`
        : "";
    }
  } else if (user.role === "admin") {
    safeUser.schoolName = user.schoolName || "";
    safeUser.schoolLogo = user.schoolLogo
      ? user.schoolLogo.startsWith("http://") ||
        user.schoolLogo.startsWith("https://")
        ? user.schoolLogo
        : user.schoolLogo.startsWith("/image/")
          ? user.schoolLogo
          : `/image/${user.schoolLogo.split(/[\\/]/).pop()}`
      : "";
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

// ── Sign In
export const SignIn = async (request, response) => {
  try {
    const { email, password } = request.body;

    if (!email || !password)
      return response
        .status(400)
        .json({
          success: false,
          error: true,
          message: "Email or Roll Number and password are required!",
        });

    const identifier = String(email).trim();
    let user = await User_Model.findOne({
      email: identifier.toLowerCase(),
    });

    // If not found in User_Model, check if it is a student identifier (roll number, admission number, or email)
    if (!user) {
      const student = await Student.findOne({
        $or: [
          { rollNumber: identifier },
          { admissionNumber: identifier },
          { email: identifier.toLowerCase() },
        ],
        status: { $ne: "transferred" },
      }).populate("createdBy");

      if (student) {
        user = await User_Model.findOne({ studentRef: student._id });
        if (!user) {
          const hashedPassword = await bcrypt.hash("123456", 10);
          const studentEmail = student.email
            ? student.email.toLowerCase().trim()
            : `${String(student.rollNumber || student.admissionNumber).replace(/[^a-zA-Z0-9]/g, "")}@student.portal`;

          user = await User_Model.create({
            Name: `${student.firstName} ${student.lastName || ""}`.trim(),
            email: studentEmail,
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
          message: "Invalid email, roll number, or password!",
        });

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

    const { schoolName } = request.body;
    const updateData = {};
    if (schoolName !== undefined) {
      updateData.schoolName = schoolName.trim();
    }

    if (request.file) {
      updateData.schoolLogo =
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

    await User_Model.findByIdAndDelete(id);
    await RefreshToken.deleteMany({ userId: id });

    return response.status(200).json({
      success: true,
      error: false,
      message: "Principal deleted successfully!",
    });
  } catch (error) {
    return response
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};
