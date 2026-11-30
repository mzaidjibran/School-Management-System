import mongoose from "mongoose";

const TeacherDiarySchema = new mongoose.Schema(
  {
    date: { type: Date, default: Date.now, required: true },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Teacher",
      required: true,
    },
    teacherName: { type: String, trim: true },
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: true,
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
    },
    subjectName: { type: String, trim: true },
    topicsCovered: { type: String, required: true, trim: true },
    classWorkNotes: { type: String, default: "" },
    homeworkAssigned: { type: String, default: "" },
    disciplineRemarks: { type: String, default: "" },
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
    },
  },
  { timestamps: true }
);

const TeacherDiary =
  mongoose.models.TeacherDiary || mongoose.model("TeacherDiary", TeacherDiarySchema);
export default TeacherDiary;
