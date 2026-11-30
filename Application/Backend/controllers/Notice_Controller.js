import Notice from "../models/Notice_Model.js";
import { createNotificationHelper } from "./Notification_Controller.js";

const validSectionHeader = (req) => {
  const sec = req.headers["x-section"];
  return sec && sec !== "all" && sec !== "null" && sec !== "undefined" ? sec : null;
};

const validBranchHeader = (req) => {
  const b = req.headers["x-branch-id"];
  return b && b !== "null" && b !== "undefined" && b !== "all" && b !== "" ? b : null;
};

const applyScopeOrConditions = (andConditions, req) => {
  const branchId = validBranchHeader(req);
  if (branchId) {
    andConditions.push({
      $or: [{ branch: branchId }, { branch: null }, { branch: { $exists: false } }],
    });
  }

  if (req.user && req.user.role === "teacher") {
    const section = req.user.gender === "female" ? "girls" : "boys";
    andConditions.push({
      $or: [
        { schoolSection: section },
        { schoolSection: null },
        { schoolSection: { $exists: false } },
      ],
    });
  } else if (validSectionHeader(req)) {
    const section = validSectionHeader(req);
    andConditions.push({
      $or: [
        { schoolSection: section },
        { schoolSection: null },
        { schoolSection: { $exists: false } },
      ],
    });
  }
};

export const getAllNotices = async (req, res) => {
  try {
    const { status, priority, targetAudience, page = 1, limit = 20 } = req.query;
    const ownerId = req.user && req.user.role === "teacher" ? req.user.createdBy : req.userId;
    const conditions = [{ createdBy: ownerId }];
    if (status) conditions.push({ status });
    if (priority) conditions.push({ priority });
    if (targetAudience) conditions.push({ targetAudience });
    applyScopeOrConditions(conditions, req);

    const filter = conditions.length === 1 ? conditions[0] : { $and: conditions };

    const total = await Notice.countDocuments(filter);
    const notices = await Notice.find(filter)
      .populate("createdBy", "Name")
      .populate("targetClass", "name section")
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .sort({ publishDate: -1, createdAt: -1 });

    res.json({ success: true, total, notices });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getNoticeById = async (req, res) => {
  try {
    const ownerId = req.user && req.user.role === "teacher" ? req.user.createdBy : req.userId;
    const conditions = [{ _id: req.params.id, createdBy: ownerId }];
    applyScopeOrConditions(conditions, req);
    const query = conditions.length === 1 ? conditions[0] : { $and: conditions };

    const notice = await Notice.findOneAndUpdate(
      query,
      { $inc: { views: 1 } },
      { new: true }
    ).populate("createdBy", "Name");
    if (!notice) return res.status(404).json({ success: false, message: "Notice not found" });
    res.json({ success: true, notice });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const createNotice = async (req, res) => {
  try {
    const ownerId = req.user && req.user.role === "teacher" ? req.user.createdBy : req.userId;
    const scopeAll = Boolean(req.body.scopeAll);
    const payload = { ...req.body, createdBy: ownerId };
    delete payload.scopeAll;

    if (req.user && req.user.role === "teacher") {
      if (validBranchHeader(req)) payload.branch = validBranchHeader(req);
      payload.schoolSection = req.user.gender === "female" ? "girls" : "boys";
    } else if (scopeAll) {
      // School-wide circular reaches every branch and wing of this school
      payload.branch = null;
      payload.schoolSection = null;
    } else {
      payload.branch = validBranchHeader(req) || null;
      payload.schoolSection = validSectionHeader(req) || null;
    }

    const notice = new Notice(payload);
    await notice.save();
    if (notice.status === "published") {
      await createNotificationHelper(
        "New Notice Circular",
        `Notice "${notice.title}" has been published for ${notice.targetAudience || "everyone"}.`,
        "notice",
        ownerId
      );
    }
    const populated = await Notice.findById(notice._id).populate("createdBy", "Name");
    res.status(201).json({ success: true, message: "Notice created", notice: populated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

export const updateNotice = async (req, res) => {
  try {
    const ownerId = req.user && req.user.role === "teacher" ? req.user.createdBy : req.userId;
    const conditions = [{ _id: req.params.id, createdBy: ownerId }];
    if (req.user && req.user.role === "teacher") {
      const section = req.user.gender === "female" ? "girls" : "boys";
      conditions.push({ schoolSection: section });
    } else {
      applyScopeOrConditions(conditions, req);
    }
    const query = conditions.length === 1 ? conditions[0] : { $and: conditions };

    const updatePayload = { ...req.body };
    delete updatePayload.createdBy;
    const hasScopeAllFlag = typeof updatePayload.scopeAll === "boolean";
    const scopeAll = updatePayload.scopeAll;
    delete updatePayload.scopeAll;

    if (req.user?.role !== "teacher" && hasScopeAllFlag) {
      if (scopeAll) {
        updatePayload.branch = null;
        updatePayload.schoolSection = null;
      } else {
        updatePayload.branch = validBranchHeader(req) || null;
        updatePayload.schoolSection = validSectionHeader(req) || null;
      }
    }

    const notice = await Notice.findOneAndUpdate(query, updatePayload, {
      new: true, runValidators: true,
    }).populate("createdBy", "Name");
    if (!notice) return res.status(404).json({ success: false, message: "Notice not found" });
    if (updatePayload.status === "published" && notice.status === "published") {
      await createNotificationHelper(
        "Notice Published",
        `Notice "${notice.title}" is now live for ${notice.targetAudience || "everyone"}.`,
        "notice",
        ownerId
      );
    }
    res.json({ success: true, message: "Notice updated", notice });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

export const deleteNotice = async (req, res) => {
  try {
    const ownerId = req.user && req.user.role === "teacher" ? req.user.createdBy : req.userId;
    const conditions = [{ _id: req.params.id, createdBy: ownerId }];
    if (req.user && req.user.role === "teacher") {
      conditions.push({ schoolSection: req.user.gender === "female" ? "girls" : "boys" });
    } else {
      applyScopeOrConditions(conditions, req);
    }
    const query = conditions.length === 1 ? conditions[0] : { $and: conditions };

    const deleted = await Notice.findOneAndDelete(query);
    if (!deleted) return res.status(404).json({ success: false, message: "Notice not found" });
    res.json({ success: true, message: "Notice deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getActiveNotices = async (req, res) => {
  try {
    const startOfToday = new Date();
    startOfToday.setUTCHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setUTCHours(23, 59, 59, 999);

    const ownerId = req.user && req.user.role === "teacher" ? req.user.createdBy : req.userId;
    const conditions = [
      { createdBy: ownerId },
      { status: "published" },
      { publishDate: { $lte: endOfToday } },
      { $or: [{ expiryDate: { $gte: startOfToday } }, { expiryDate: null }] },
    ];
    applyScopeOrConditions(conditions, req);
    const filter = { $and: conditions };

    const notices = await Notice.find(filter).sort({ priority: 1, publishDate: -1 }).limit(10);
    res.json({ success: true, notices });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};