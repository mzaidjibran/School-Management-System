import mongoose from "mongoose";

const LeaveSchema = new mongoose.Schema(
  {
    applicantType: {
      type: String,
      enum: ["teacher", "student", "staff"],
      required: true,
    },
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: "applicantModel",
    },
    applicantModel: {
      type: String,
      enum: ["Teacher", "Student", "User"],
      required: true,
    },
    applicantName: { type: String, required: true },
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      default: null,
    },
    className: { type: String, default: "" },
    leaveType: {
      type: String,
      enum: ["sick", "casual", "emergency", "maternity", "other"],
      default: "casual",
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    totalDays: { type: Number, default: 1 },
    reason: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewerRemarks: { type: String, default: "" },
    reviewedAt: { type: Date, default: null },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      default: null,
    },
    schoolSection: {
      type: String,
      enum: ["girls", "boys"],
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

const Leave = mongoose.models.Leave || mongoose.model("Leave", LeaveSchema);
export default Leave;
