import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

// Drop legacy global indexes so multi-tenant accounts (different principals) don't collide
const dropLegacyGlobalIndexes = async (db) => {
  const legacyIndexes = [
    { coll: "students", index: "rollNumber_1" },
    { coll: "students", index: "admissionNumber_1" },
    { coll: "teachers", index: "employeeId_1" },
    { coll: "classes", index: "name_1_section_1_academicYear_1" },
    { coll: "subjects", index: "code_1" },
  ];

  for (const item of legacyIndexes) {
    try {
      await db.collection(item.coll).dropIndex(item.index);
      console.log(`[DB Migration] Dropped legacy global index "${item.index}" from ${item.coll}`);
    } catch {
      // Index already dropped or doesn't exist — safe to ignore
    }
  }
};

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error("MONGO_URI not set in environment");
    return;
  }

  try {
    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB Connected: ${conn.connection.name}`);
    await dropLegacyGlobalIndexes(conn.connection.db);
  } catch (error) {
    console.error("MongoDB connection error:", error.message || error);
  }
};

export default connectDB;
