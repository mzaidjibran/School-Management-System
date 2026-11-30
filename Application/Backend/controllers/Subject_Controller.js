import Subject from "../models/Subject_Model.js";

export const getAllSubjects = async (req, res) => {
  try {
    const { classId, status, search } = req.query;
    const ownerId =
      req.user && req.user.role !== "admin" && req.user.createdBy
        ? req.user.createdBy
        : req.userId;

    const conditions = [{ createdBy: ownerId }];

    if (classId) conditions.push({ class: classId });
    if (status) conditions.push({ status: status });
    if (search) conditions.push({ name: { $regex: search, $options: "i" } });

    const branchHeader = req.headers["x-branch-id"];
    if (
      branchHeader &&
      branchHeader !== "null" &&
      branchHeader !== "undefined" &&
      branchHeader !== "" &&
      branchHeader !== "all"
    ) {
      conditions.push({
        $or: [
          { branch: branchHeader },
          { branch: null },
          { branch: { $exists: false } },
        ],
      });
    }

    let targetSection = null;
    if (req.user && req.user.role === "teacher") {
      targetSection = req.user.gender === "female" ? "girls" : "boys";
    } else if (
      req.headers["x-section"] &&
      req.headers["x-section"] !== "all" &&
      req.headers["x-section"] !== "null" &&
      req.headers["x-section"] !== "undefined" &&
      req.headers["x-section"] !== ""
    ) {
      targetSection = req.headers["x-section"];
    }

    if (targetSection) {
      conditions.push({
        $or: [
          { schoolSection: targetSection },
          { schoolSection: "all" },
          { schoolSection: null },
          { schoolSection: { $exists: false } },
          { schoolSection: "" },
        ],
      });
    }

    const finalFilter = conditions.length === 1 ? conditions[0] : { $and: conditions };

    const subjects = await Subject.find(finalFilter)
      .populate("class", "name section")
      .populate("teacher", "name")
      .sort({ name: 1 });

    res.json({
      success: true,
      error: false,
      message: "Subjects fetched successfully",
      total: subjects.length,
      data: subjects,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: true, message: err.message });
  }
};

export const getSubjectById = async (req, res) => {
  try {
    const ownerId =
      req.user && req.user.role !== "admin" && req.user.createdBy
        ? req.user.createdBy
        : req.userId;
    const query = { _id: req.params.id, createdBy: ownerId };
    const subject = await Subject.findOne(query)
      .populate("class", "name section")
      .populate("teacher", "name");
    if (!subject)
      return res.status(404).json({ success: false, error: true, message: "Subject not found" });
    res.json({ success: true, error: false, message: "Subject fetched", data: subject });
  } catch (err) {
    res.status(500).json({ success: false, error: true, message: err.message });
  }
};

export const addSubject = async (req, res) => {
  try {
    req.body.createdBy = req.userId;
    if (req.headers["x-branch-id"]) req.body.branch = req.headers["x-branch-id"];
    req.body.schoolSection = req.body.schoolSection || req.headers["x-section"];
    const subject = new Subject(req.body);
    await subject.save();
    const populated = await Subject.findOne({ _id: subject._id, createdBy: req.userId })
      .populate("class", "name section")
      .populate("teacher", "name");
    res.status(201).json({
      success: true,
      error: false,
      message: "Subject added successfully",
      data: populated,
    });
  } catch (err) {
    // Duplicate code check
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        error: true,
        message: "This subject code already exists",
      });
    }
    res.status(400).json({ success: false, error: true, message: err.message });
  }
};

export const updateSubject = async (req, res) => {
  try {
    const query = { _id: req.params.id, createdBy: req.userId };
    if (req.headers["x-branch-id"]) query.branch = req.headers["x-branch-id"];
    if (req.headers["x-section"]) query.schoolSection = req.headers["x-section"];
    const subject = await Subject.findOneAndUpdate(query, req.body, {
      new: true,
      runValidators: true,
    })
      .populate("class", "name section")
      .populate("teacher", "name");
    if (!subject)
      return res.status(404).json({ success: false, error: true, message: "Subject not found" });
    res.json({
      success: true,
      error: false,
      message: "Subject updated successfully",
      data: subject,
    });
  } catch (err) {
    res.status(400).json({ success: false, error: true, message: err.message });
  }
};

export const deleteSubject = async (req, res) => {
  try {
    const query = { _id: req.params.id, createdBy: req.userId };
    if (req.headers["x-branch-id"]) query.branch = req.headers["x-branch-id"];
    if (req.headers["x-section"]) query.schoolSection = req.headers["x-section"];
    const deleted = await Subject.findOneAndDelete(query);
    if (!deleted)
      return res.status(404).json({ success: false, error: true, message: "Subject not found" });
    res.json({
      success: true,
      error: false,
      message: "Subject deleted successfully",
      data: deleted,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: true, message: err.message });
  }
};
