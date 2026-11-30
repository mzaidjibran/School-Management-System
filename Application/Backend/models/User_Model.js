import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    Name:     { type: String, required: true },
    email:    { type: String, required: true, unique: true },
    password: { type: String, required: true }, // bcrypt hashed

    // ─── Role ─────────────────────────────────────────────────────
    role: {
      type: String,
      enum: ["admin", "teacher", "student", "parent"],
      default: "admin",
    },
    parentPhone: {
      type: String,
      default: null,
    },
    parentCnic: {
      type: String,
      default: null,
    },
    studentRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      default: null,
    },
    assignedPages: {
      type: [String],
      default: [],
    },
    gender: {
      type: String,
      enum: ["male", "female", "other"],
      default: "male",
    },

    // ─── Profile ──────────────────────────────────────────────────
    profileImage: {
      type: String,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    schoolName: {
      type: String,
      default: "",
    },
    schoolLogo: {
      type: String,
      default: "",
    },
    schoolAddress: {
      type: String,
      default: "",
    },
    schoolPhone: {
      type: String,
      default: "",
    },
    schoolEmail: {
      type: String,
      default: "",
    },
    schoolStamp: {
      type: String,
      default: "",
    },
    schoolBrandColor: {
      type: String,
      default: "#1a446c",
    },
    siblingDiscountPercent: {
      type: Number,
      default: 10,
      min: 0,
      max: 100,
    },

    // Forgot password OTP fields (active OTP ke waqt set hote hain)
    resetOTP:       { type: String, default: null },
    resetOTPExpiry: { type: Date,   default: null },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ studentRef: 1 }, { sparse: true });
userSchema.index({ createdBy: 1, parentPhone: 1 }, { sparse: true });
userSchema.index({ createdBy: 1, parentCnic: 1 }, { sparse: true });

export default mongoose.model("User", userSchema);
