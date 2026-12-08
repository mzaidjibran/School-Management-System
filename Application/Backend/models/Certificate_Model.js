import mongoose from "mongoose";

const CertificateSchema = new mongoose.Schema(
  {
    certificateType: {
      type: String,
      enum: ["slc", "character", "bonafide"],
      required: true,
    },
    certificateNo: {
      type: String,
      required: true,
      trim: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    studentName: { type: String, required: true },
    fatherName: { type: String, default: "" },
    admissionNo: { type: String, default: "" },
    rollNumber: { type: String, default: "" },
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
    },
    className: { type: String, default: "" },
    dob: { type: Date },
    admissionDate: { type: Date },
    leavingDate: { type: Date },
    reasonForLeaving: { type: String, default: "At Parent's Request" },
    conduct: { type: String, default: "Good" },
    academicPerformance: { type: String, default: "Satisfactory" },
    duesStatus: { type: String, default: "All dues paid up to date" },
    remarks: { type: String, default: "" },
    issueDate: { type: Date, default: Date.now },
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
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
  },
  { timestamps: true }
);

CertificateSchema.index({ certificateNo: 1, issuedBy: 1 }, { unique: true });

const Certificate =
  mongoose.models.Certificate || mongoose.model("Certificate", CertificateSchema);
export default Certificate;
