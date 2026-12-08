import { Student } from "../models/Student_Model.js";
import { createNotificationHelper } from "./Notification_Controller.js";
import path from "path";

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizePayload(body, file) {
  const data = { ...body };

  // Ensure nested guardian object even if flat bracket keys appear
  if (!data.guardian || typeof data.guardian !== "object") {
    const g = {};
    if (data["guardian[name]"] !== undefined) g.name = data["guardian[name]"];
    if (data["guardian[phone]"] !== undefined) g.phone = data["guardian[phone]"];
    if (data["guardian[cnic]"] !== undefined) g.cnic = data["guardian[cnic]"];
    if (data["guardian[relationship]"] !== undefined) g.relationship = data["guardian[relationship]"];
    if (Object.keys(g).length > 0) data.guardian = g;
  }
  delete data["guardian[name]"];
  delete data["guardian[phone]"];
  delete data["guardian[cnic]"];
  delete data["guardian[relationship]"];

  if (data.guardian && data.guardian.cnic !== undefined) {
    data.guardian.cnic = String(data.guardian.cnic || "").trim();
  }

  if (data.biometricId === undefined || data.biometricId === null || String(data.biometricId).trim() === "") {
    data._unsetBiometric = true;
    delete data.biometricId;
  } else {
    data.biometricId = String(data.biometricId).trim();
  }

  if (data.email !== undefined && String(data.email).trim() === "") {
    delete data.email;
  }

  if (data.Name) {
    const parts = String(data.Name).trim().split(/\s+/);
    data.firstName = parts[0] || "";
    data.lastName = parts.slice(1).join(" ") || parts[0] || "";
    delete data.Name;
  }

  if (data.class) {
    data.currentClass = data.class;
    delete data.class;
  }

  if (data.cnic && !data.CNIC) {
    data.CNIC = data.cnic;
    delete data.cnic;
  }

  if (data.dateofBirth && !data.dateOfBirth) {
    data.dateOfBirth = data.dateofBirth;
    delete data.dateofBirth;
  }

  if (data.gender && typeof data.gender === "string") {
    const g = data.gender.toLowerCase();
    if (["male", "female", "other"].includes(g)) data.gender = g;
  }

  if (data.status && typeof data.status === "string") {
    const s = data.status.toLowerCase();
    const map = {
      active: "active",
      inactive: "inactive",
      graduated: "graduated",
      expelled: "expelled",
      transferred: "transferred",
    };
    if (map[s]) data.status = map[s];
  }

  if (file) {
    data.profileImage = file.path || file.secure_url || file.url || `/image/${file.filename}`;
  }

  return data;
}

function transformStudentDoc(doc) {
  if (!doc) return doc;
  const raw = doc.toObject ? doc.toObject() : { ...doc };

  return {
    ...raw,
    Name: `${raw.firstName || ""} ${raw.lastName || ""}`.trim(),
    cnic: raw.CNIC || raw.cnic || "",
    dateofBirth: raw.dateOfBirth || null,
    dateOfJoining: raw.admissionDate || null,
    class: raw.currentClass
      ? typeof raw.currentClass === "object"
        ? raw.currentClass.name
        : raw.currentClass
      : "",
    profileImage: raw.profileImage
      ? raw.profileImage.startsWith("http://") || raw.profileImage.startsWith("https://")
        ? raw.profileImage
        : raw.profileImage.startsWith("/image/")
        ? raw.profileImage
        : `/image/${path.basename(raw.profileImage)}`
      : "",
  };
}

export const createStudent = async (request, response) => {
  try {
    const studentData = normalizePayload(request.body, request.file);
    delete studentData._unsetBiometric;

    const guardianCnicDigits = String(studentData.guardian?.cnic || "").replace(/\D/g, "");
    if (guardianCnicDigits.length !== 13) {
      return response.status(400).json({
        success: false,
        error: true,
        message: "Parent / Guardian ID Card (CNIC) is mandatory and must be 13 digits.",
      });
    }

    const ownerId =
      request.user && request.user.role === "teacher"
        ? request.user.createdBy
        : request.userId;
    studentData.createdBy = ownerId;

    const branchHeader = request.headers["x-branch-id"];
    if (branchHeader && branchHeader !== "null" && branchHeader !== "undefined" && branchHeader !== "") {
      studentData.branch = branchHeader;
    }
    studentData.schoolSection =
      studentData.schoolSection || request.headers["x-section"];

    if (!studentData.admissionNumber) {
      studentData.admissionNumber = `ADM-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    // Pre-check: Ensure rollNumber uniqueness is strictly scoped to THIS principal's records
    if (studentData.rollNumber) {
      const existingStudent = await Student.findOne({
        rollNumber: String(studentData.rollNumber).trim(),
        createdBy: ownerId,
      });

      if (existingStudent) {
        return response.status(400).json({
          success: false,
          error: true,
          message: `A student with roll number "${studentData.rollNumber}" already exists in your school records.`,
        });
      }
    }

    const student = await Student.create(studentData);
    await createNotificationHelper(
      "New Student Registered",
      `${studentData.firstName} ${studentData.lastName || ""} was admitted under admission number ${studentData.admissionNumber}.`,
      "student",
      studentData.createdBy,
    );
    const populated = await Student.findById(student._id).populate(
      "currentClass",
    );
    response.status(201).json({
      success: true,
      error: false,
      message: "Student created successfully",
      data: transformStudentDoc(populated),
    });
  } catch (error) {
    console.log("Validation error:", error.message);
    let userMsg = error.message;
    if (error.code === 11000) {
      if (error.keyPattern?.rollNumber) {
        userMsg = `A student with roll number "${request.body?.rollNumber || ""}" already exists in your school records.`;
      } else if (error.keyPattern?.admissionNumber) {
        userMsg = `A student with this admission number already exists in your school records.`;
      } else if (error.keyPattern?.email) {
        userMsg = `A student with this email address already exists.`;
      } else if (error.keyPattern?.biometricId) {
        userMsg = `A student with this biometric ID already exists in your school.`;
      } else {
        userMsg = `Duplicate entry error: this record already exists in your school.`;
      }
    }
    response.status(400).json({
      success: false,
      error: true,
      message: userMsg,
    });
  }
};

export const getAllStudents = async (request, response) => {
  try {
    const ownerId =
      request.user && request.user.role === "teacher"
        ? request.user.createdBy
        : request.userId;
    const query = { createdBy: ownerId };
    const { rollNumber, name, search } = request.query;

    if (request.query.currentClass) {
      query.currentClass = request.query.currentClass;
    }
    if (rollNumber) {
      query.rollNumber = String(rollNumber).trim();
    }
    const searchTerm = String(name || search || "").trim();
    if (searchTerm) {
      const regex = new RegExp(escapeRegExp(searchTerm), "i");
      const words = searchTerm.split(/\s+/);
      if (words.length > 1) {
        const firstRegex = new RegExp(escapeRegExp(words[0]), "i");
        const lastRegex = new RegExp(
          escapeRegExp(words.slice(1).join(" ")),
          "i",
        );
        query.$or = [
          {
            $and: [{ firstName: firstRegex }, { lastName: lastRegex }],
          },
          {
            $and: [{ firstName: lastRegex }, { lastName: firstRegex }],
          },
        ];
      } else {
        query.$or = [{ firstName: regex }, { lastName: regex }];
      }
    }
    if (request.user && request.user.role === "teacher") {
      query.schoolSection = request.user.gender === "female" ? "girls" : "boys";
    } else {
      const secParam = request.query.section || request.query.schoolSection;
      const headerSec = request.headers["x-section"];
      if (secParam && secParam !== "all" && secParam !== "null" && secParam !== "undefined") {
        query.schoolSection = secParam;
      } else if (!secParam && headerSec && headerSec !== "all" && headerSec !== "null" && headerSec !== "undefined") {
        query.schoolSection = headerSec;
      }
    }
    const branchHeader = request.headers["x-branch-id"];
    if (branchHeader && branchHeader !== "null" && branchHeader !== "undefined" && branchHeader !== "") {
      query.branch = branchHeader;
    }
    const students = await Student.find(query).populate("currentClass");
    response.status(200).json({
      success: true,
      error: false,
      message: "Students fetched successfully",
      data: students.map(transformStudentDoc),
    });
  } catch (error) {
    response.status(500).json({
      success: false,
      error: true,
      message: error.message,
    });
  }
};

export const getSingleStudent = async (request, response) => {
  try {
    const ownerId =
      request.user && request.user.role === "teacher"
        ? request.user.createdBy
        : request.userId;
    const query = { _id: request.params.id, createdBy: ownerId };
    const branchHeader = request.headers["x-branch-id"];
    if (branchHeader && branchHeader !== "null" && branchHeader !== "undefined" && branchHeader !== "") {
      query.branch = branchHeader;
    }
    if (request.headers["x-section"])
      query.schoolSection = request.headers["x-section"];

    const student = await Student.findOne(query).populate("currentClass");
    if (!student) {
      return response.status(404).json({
        success: false,
        error: true,
        message: "Student not found",
      });
    }
    response.status(200).json({
      success: true,
      error: false,
      message: "Student fetched successfully",
      data: transformStudentDoc(student),
    });
  } catch (error) {
    response.status(500).json({
      success: false,
      error: true,
      message: error.message,
    });
  }
};

export const updateStudent = async (request, response) => {
  try {
    const updateData = normalizePayload(request.body, request.file);
    const unsetBiometric = Boolean(updateData._unsetBiometric);
    delete updateData._unsetBiometric;

    if (updateData.guardian !== undefined) {
      const guardianCnicDigits = String(updateData.guardian?.cnic || "").replace(/\D/g, "");
      if (guardianCnicDigits.length !== 13) {
        return response.status(400).json({
          success: false,
          error: true,
          message: "Parent / Guardian ID Card (CNIC) is mandatory and must be 13 digits.",
        });
      }
    }

    const ownerId =
      request.user && request.user.role === "teacher"
        ? request.user.createdBy
        : request.userId;

    const query = { _id: request.params.id, createdBy: ownerId };
    const branchHeader = request.headers["x-branch-id"];
    if (branchHeader && branchHeader !== "null" && branchHeader !== "undefined" && branchHeader !== "") {
      query.branch = branchHeader;
    }
    if (request.headers["x-section"])
      query.schoolSection = request.headers["x-section"];

    // Check duplicate rollNumber if changed
    if (updateData.rollNumber) {
      const duplicate = await Student.findOne({
        _id: { $ne: request.params.id },
        rollNumber: String(updateData.rollNumber).trim(),
        createdBy: ownerId,
      });
      if (duplicate) {
        return response.status(400).json({
          success: false,
          error: true,
          message: `A student with roll number "${updateData.rollNumber}" already exists in your school records.`,
        });
      }
    }

    const updateOp = unsetBiometric
      ? { $set: updateData, $unset: { biometricId: 1 } }
      : updateData;

    const updatedStudent = await Student.findOneAndUpdate(query, updateOp, {
      new: true,
      runValidators: true,
    }).populate("currentClass");

    if (!updatedStudent) {
      return response.status(404).json({
        success: false,
        error: true,
        message: "Student not found",
      });
    }

    response.status(200).json({
      success: true,
      error: false,
      message: "Student updated successfully",
      data: transformStudentDoc(updatedStudent),
    });
  } catch (error) {
    let userMsg = error.message;
    if (error.code === 11000) {
      if (error.keyPattern?.rollNumber) {
        userMsg = `A student with this roll number already exists in your school records.`;
      } else if (error.keyPattern?.biometricId) {
        userMsg = `A student with this biometric ID already exists in your school records.`;
      } else if (error.keyPattern?.email) {
        userMsg = `A student with this email address already exists.`;
      } else {
        userMsg = `Duplicate entry error: this record already exists in your school.`;
      }
    }
    response.status(400).json({
      success: false,
      error: true,
      message: userMsg,
    });
  }
};

export const deleteStudent = async (request, response) => {
  try {
    const ownerId =
      request.user && request.user.role === "teacher"
        ? request.user.createdBy
        : request.userId;
    const query = { _id: request.params.id, createdBy: ownerId };
    const branchHeader = request.headers["x-branch-id"];
    if (branchHeader && branchHeader !== "null" && branchHeader !== "undefined" && branchHeader !== "") {
      query.branch = branchHeader;
    }
    if (request.headers["x-section"])
      query.schoolSection = request.headers["x-section"];

    const deletedStudent = await Student.findOneAndDelete(query);

    if (!deletedStudent) {
      return response.status(404).json({
        success: false,
        error: true,
        message: "Student not found",
      });
    }

    response.status(200).json({
      success: true,
      error: false,
      message: "Student deleted successfully",
      data: transformStudentDoc(deletedStudent),
    });
  } catch (error) {
    response.status(500).json({
      success: false,
      error: true,
      message: error.message,
    });
  }
};
