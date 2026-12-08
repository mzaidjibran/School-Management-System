import { Student } from "../models/Student_Model.js";
import { Fee } from "../models/Fee_Model.js";
import User_Model from "../models/User_Model.js";
import {
  computeNetFee,
  resolveFeeStatus,
  syncFeeStatuses,
} from "../utils/feeStatusHelper.js";

const getOwnerAndScope = (req) => {
  const ownerId =
    req.user && req.user.role === "teacher" ? req.user.createdBy : req.userId;
  const branchId = req.headers["x-branch-id"] || null;
  let section = null;
  if (req.user && req.user.role === "teacher") {
    section = req.user.gender === "female" ? "girls" : "boys";
  } else if (req.headers["x-section"] && req.headers["x-section"] !== "all") {
    section = req.headers["x-section"];
  }
  return { ownerId, branchId, section };
};

const normalizePhone = (phone = "") => {
  const digits = String(phone).replace(/\D/g, "");
  if (digits.length >= 10) return digits.slice(-10);
  return digits;
};

const normalizeCnic = (cnic = "") => String(cnic).replace(/\D/g, "");

const generateNextFamilyCode = async (ownerId) => {
  const existing = await Student.distinct("familyCode", {
    createdBy: ownerId,
    familyCode: { $ne: null },
  });
  let maxNum = 1000;
  existing.forEach((code) => {
    const m = /^FAM-(\d+)$/i.exec(String(code || ""));
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  });
  return `FAM-${maxNum + 1}`;
};

// ── GET /api/families ─────────────────────────────────────────────────────────
export const getFamilies = async (req, res) => {
  try {
    const { ownerId, branchId, section } = getOwnerAndScope(req);
    await syncFeeStatuses(ownerId);

    const adminUser = await User_Model.findById(ownerId)
      .select("siblingDiscountPercent schoolName")
      .lean();
    const defaultSiblingDiscountPercent =
      typeof adminUser?.siblingDiscountPercent === "number"
        ? adminUser.siblingDiscountPercent
        : 10;

    const studentFilter = { createdBy: ownerId };
    if (branchId) studentFilter.branch = branchId;
    if (section) studentFilter.schoolSection = section;

    const allStudents = await Student.find(studentFilter)
      .populate("currentClass", "name section")
      .sort({ admissionDate: 1, createdAt: 1 })
      .lean();

    const linkedStudents = allStudents.filter(
      (s) => s.familyCode && String(s.familyCode).trim() !== ""
    );
    const unlinkedStudents = allStudents.filter(
      (s) => !s.familyCode || String(s.familyCode).trim() === ""
    );

    // Fetch fees for linked students in one query
    const linkedIds = linkedStudents.map((s) => s._id);
    const allFees =
      linkedIds.length > 0
        ? await Fee.find({ student: { $in: linkedIds } })
            .sort({ year: -1, month: -1, createdAt: -1 })
            .lean()
        : [];

    const feesByStudent = {};
    allFees.forEach((f) => {
      const sid = String(f.student);
      if (!feesByStudent[sid]) feesByStudent[sid] = [];
      feesByStudent[sid].push(f);
    });

    // Group linked students by familyCode
    const familyMap = {};
    linkedStudents.forEach((s) => {
      const code = String(s.familyCode).trim().toUpperCase();
      if (!familyMap[code]) {
        familyMap[code] = {
          familyCode: code,
          guardianName: s.guardian?.name || "—",
          guardianPhone: s.guardian?.phone || s.phone || "—",
          guardianCnic: s.guardian?.cnic || "",
          students: [],
          totalBilled: 0,
          totalPaid: 0,
          totalDiscount: 0,
          totalPending: 0,
          pendingInvoicesCount: 0,
        };
      }

      const sFees = feesByStudent[String(s._id)] || [];
      let sBilled = 0;
      let sPaid = 0;
      let sDiscount = 0;
      let sPending = 0;
      let sPendingCount = 0;

      sFees.forEach((f) => {
        const net = computeNetFee(f);
        const paid = Number(f.paidAmount) || 0;
        const rem = Math.max(0, net - paid);
        sBilled += net;
        sPaid += paid;
        sDiscount += Number(f.discount) || 0;
        sPending += rem;
        if (rem > 0 && resolveFeeStatus(f) !== "paid") sPendingCount += 1;
      });

      familyMap[code].students.push({
        ...s,
        feeStats: {
          totalBilled: sBilled,
          totalPaid: sPaid,
          totalDiscount: sDiscount,
          totalPending: sPending,
          pendingCount: sPendingCount,
        },
      });
      familyMap[code].totalBilled += sBilled;
      familyMap[code].totalPaid += sPaid;
      familyMap[code].totalDiscount += sDiscount;
      familyMap[code].totalPending += sPending;
      familyMap[code].pendingInvoicesCount += sPendingCount;
    });

    const families = Object.values(familyMap).sort((a, b) =>
      a.familyCode.localeCompare(b.familyCode)
    );

    // Auto-detect suggested sibling groups among unlinked students
    // Match by normalized guardian CNIC (if >= 10 digits) or normalized guardian phone (if >= 9 digits)
    const bucketMap = {};
    unlinkedStudents.forEach((s) => {
      const cnic = normalizeCnic(s.guardian?.cnic);
      const phone = normalizePhone(s.guardian?.phone);
      let key = null;
      let matchType = "";
      let matchValue = "";
      if (cnic.length >= 10) {
        key = `cnic:${cnic}`;
        matchType = "Guardian CNIC";
        matchValue = s.guardian.cnic;
      } else if (phone.length >= 9) {
        key = `phone:${phone}`;
        matchType = "Guardian Phone";
        matchValue = s.guardian.phone;
      }
      if (!key) return;
      if (!bucketMap[key]) {
        bucketMap[key] = {
          matchKey: key,
          matchType,
          matchValue,
          guardianName: s.guardian?.name || "—",
          guardianPhone: s.guardian?.phone || "—",
          students: [],
        };
      }
      bucketMap[key].students.push(s);
    });

    const suggestedGroups = Object.values(bucketMap).filter(
      (g) => g.students.length >= 2
    );

    return res.json({
      success: true,
      error: false,
      data: {
        families,
        suggestedGroups,
        unlinkedStudentsCount: unlinkedStudents.length,
        defaultSiblingDiscountPercent,
      },
    });
  } catch (err) {
    return res
      .status(500)
      .json({ success: false, error: true, message: err.message });
  }
};

// ── POST /api/families/link ───────────────────────────────────────────────────
export const linkFamily = async (req, res) => {
  try {
    const { ownerId } = getOwnerAndScope(req);
    const { studentIds = [], familyCode, discountPercent } = req.body;

    if (!Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "Please select students to link.",
      });
    }

    const cleanCode = familyCode
      ? String(familyCode).trim().toUpperCase()
      : await generateNextFamilyCode(ownerId);

    // Check existing students already in this familyCode
    const existingMembers = await Student.find({
      createdBy: ownerId,
      familyCode: cleanCode,
    })
      .select("_id admissionDate createdAt")
      .lean();

    const combinedIds = [
      ...new Set([
        ...existingMembers.map((m) => String(m._id)),
        ...studentIds.map((id) => String(id)),
      ]),
    ];

    if (combinedIds.length < 2) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "At least 2 students are required to form a family group.",
      });
    }

    const adminUser = await User_Model.findById(ownerId)
      .select("siblingDiscountPercent")
      .lean();
    const appliedDiscount =
      discountPercent !== undefined && !Number.isNaN(Number(discountPercent))
        ? Math.max(0, Math.min(100, Number(discountPercent)))
        : typeof adminUser?.siblingDiscountPercent === "number"
          ? adminUser.siblingDiscountPercent
          : 10;

    // Sort all members chronologically (1st enrolled child gets 0%, 2nd+ get sibling discount)
    const members = await Student.find({
      _id: { $in: combinedIds },
      createdBy: ownerId,
    }).sort({ admissionDate: 1, createdAt: 1 });

    await Promise.all(
      members.map((member, idx) => {
        member.familyCode = cleanCode;
        member.siblingDiscountPercent = idx === 0 ? 0 : appliedDiscount;
        return member.save();
      })
    );

    return res.json({
      success: true,
      error: false,
      message: `Linked ${members.length} siblings under ${cleanCode}`,
      data: { familyCode: cleanCode, count: members.length },
    });
  } catch (err) {
    return res
      .status(500)
      .json({ success: false, error: true, message: err.message });
  }
};

// ── POST /api/families/unlink ─────────────────────────────────────────────────
export const unlinkStudent = async (req, res) => {
  try {
    const { ownerId } = getOwnerAndScope(req);
    const { studentId } = req.body;

    const student = await Student.findOne({ _id: studentId, createdBy: ownerId });
    if (!student) {
      return res
        .status(404)
        .json({ success: false, error: true, message: "Student not found" });
    }

    const oldCode = student.familyCode;
    student.familyCode = null;
    student.siblingDiscountPercent = 0;
    await student.save();

    if (oldCode) {
      const remaining = await Student.find({
        createdBy: ownerId,
        familyCode: oldCode,
      }).sort({ admissionDate: 1, createdAt: 1 });

      if (remaining.length === 1) {
        remaining[0].familyCode = null;
        remaining[0].siblingDiscountPercent = 0;
        await remaining[0].save();
      } else if (remaining.length >= 2) {
        // Ensure first child has 0% discount
        remaining[0].siblingDiscountPercent = 0;
        await remaining[0].save();
      }
    }

    return res.json({
      success: true,
      error: false,
      message: "Student unlinked from family group.",
    });
  } catch (err) {
    return res
      .status(500)
      .json({ success: false, error: true, message: err.message });
  }
};

// ── POST /api/families/auto-link ──────────────────────────────────────────────
export const autoLinkMatches = async (req, res) => {
  try {
    const { ownerId, branchId, section } = getOwnerAndScope(req);
    const { discountPercent } = req.body || {};

    const adminUser = await User_Model.findById(ownerId)
      .select("siblingDiscountPercent")
      .lean();
    const appliedDiscount =
      discountPercent !== undefined && !Number.isNaN(Number(discountPercent))
        ? Math.max(0, Math.min(100, Number(discountPercent)))
        : typeof adminUser?.siblingDiscountPercent === "number"
          ? adminUser.siblingDiscountPercent
          : 10;

    const filter = {
      createdBy: ownerId,
      $or: [{ familyCode: null }, { familyCode: "" }],
    };
    if (branchId) filter.branch = branchId;
    if (section) filter.schoolSection = section;

    const unlinked = await Student.find(filter).sort({
      admissionDate: 1,
      createdAt: 1,
    });

    const buckets = {};
    unlinked.forEach((s) => {
      const cnic = normalizeCnic(s.guardian?.cnic);
      const phone = normalizePhone(s.guardian?.phone);
      const key =
        cnic.length >= 10
          ? `cnic:${cnic}`
          : phone.length >= 9
            ? `phone:${phone}`
            : null;
      if (!key) return;
      if (!buckets[key]) buckets[key] = [];
      buckets[key].push(s);
    });

    const groupsToLink = Object.values(buckets).filter((g) => g.length >= 2);
    let linkedFamilies = 0;
    let linkedStudents = 0;

    for (const group of groupsToLink) {
      const code = await generateNextFamilyCode(ownerId);
      for (let i = 0; i < group.length; i++) {
        group[i].familyCode = code;
        group[i].siblingDiscountPercent = i === 0 ? 0 : appliedDiscount;
        await group[i].save();
        linkedStudents += 1;
      }
      linkedFamilies += 1;
    }

    return res.json({
      success: true,
      error: false,
      message:
        linkedFamilies > 0
          ? `Auto-linked ${linkedStudents} students into ${linkedFamilies} families.`
          : "No matching unlinked sibling groups found.",
      data: { linkedFamilies, linkedStudents },
    });
  } catch (err) {
    return res
      .status(500)
      .json({ success: false, error: true, message: err.message });
  }
};

// ── POST /api/families/:familyCode/generate-fees ──────────────────────────────
export const generateFamilyFees = async (req, res) => {
  try {
    const { ownerId, branchId, section } = getOwnerAndScope(req);
    const familyCode = String(req.params.familyCode || "").trim().toUpperCase();
    const {
      feeType = "tuition",
      month,
      year,
      dueDate,
      defaultAmount,
      customAmounts = {},
      discountPercent,
    } = req.body;

    if (!year || !dueDate) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "Year and Due Date are required.",
      });
    }

    const siblings = await Student.find({
      createdBy: ownerId,
      familyCode,
    })
      .populate("currentClass", "name section")
      .sort({ admissionDate: 1, createdAt: 1 });

    if (siblings.length === 0) {
      return res.status(404).json({
        success: false,
        error: true,
        message: "No students found in this family group.",
      });
    }

    const adminUser = await User_Model.findById(ownerId)
      .select("siblingDiscountPercent")
      .lean();
    const fallbackPct =
      typeof adminUser?.siblingDiscountPercent === "number"
        ? adminUser.siblingDiscountPercent
        : 10;

    const created = [];
    const skipped = [];

    for (let i = 0; i < siblings.length; i++) {
      const s = siblings[i];
      const baseAmount = Number(customAmounts[String(s._id)] ?? defaultAmount);
      if (Number.isNaN(baseAmount) || baseAmount < 0) {
        skipped.push({
          studentId: s._id,
          name: `${s.firstName} ${s.lastName}`,
          reason: "Invalid fee amount",
        });
        continue;
      }

      const monthNum = month ? Number(month) : null;
      const yearNum = Number(year);

      // Avoid duplicate fee invoice for the same student/type/month/year
      if (monthNum !== null) {
        const exists = await Fee.findOne({
          student: s._id,
          feeType,
          month: monthNum,
          year: yearNum,
        });
        if (exists) {
          skipped.push({
            studentId: s._id,
            name: `${s.firstName} ${s.lastName}`,
            reason: "Already generated for this month",
          });
          continue;
        }
      }

      // 1st sibling pays full fee; 2nd+ get automatic sibling discount
      let pct = 0;
      if (i > 0) {
        if (discountPercent !== undefined && !Number.isNaN(Number(discountPercent))) {
          pct = Math.max(0, Math.min(100, Number(discountPercent)));
        } else if (s.siblingDiscountPercent > 0) {
          pct = s.siblingDiscountPercent;
        } else {
          pct = fallbackPct;
        }
      }

      const discountAmt = Math.round((baseAmount * pct) / 100);
      const doc = await Fee.create({
        student: s._id,
        feeType,
        amount: baseAmount,
        paidAmount: 0,
        discount: discountAmt,
        fine: 0,
        month: monthNum,
        year: yearNum,
        dueDate: new Date(dueDate),
        status: "pending",
        remarks:
          discountAmt > 0
            ? `Sibling Discount (${pct}%) — Family ${familyCode}`
            : `Family Challan — ${familyCode}`,
        createdBy: ownerId,
        branch: s.branch || branchId || null,
        schoolSection: s.schoolSection || section || null,
      });
      created.push(doc);
    }

    return res.status(201).json({
      success: true,
      error: false,
      message: `Generated ${created.length} fee invoice(s) for ${familyCode}${
        skipped.length > 0 ? ` (${skipped.length} skipped)` : ""
      }.`,
      data: { created, skipped },
    });
  } catch (err) {
    return res
      .status(500)
      .json({ success: false, error: true, message: err.message });
  }
};

// ── GET /api/families/:familyCode/challan ─────────────────────────────────────
export const getFamilyChallan = async (req, res) => {
  try {
    const { ownerId } = getOwnerAndScope(req);
    await syncFeeStatuses(ownerId);
    const familyCode = String(req.params.familyCode || "").trim().toUpperCase();
    const { month, year, includePaid } = req.query;

    const siblings = await Student.find({
      createdBy: ownerId,
      familyCode,
    })
      .populate("currentClass", "name section")
      .sort({ admissionDate: 1, createdAt: 1 })
      .lean();

    if (siblings.length === 0) {
      return res.status(404).json({
        success: false,
        error: true,
        message: "Family group not found.",
      });
    }

    const feeFilter = {
      student: { $in: siblings.map((s) => s._id) },
    };
    if (month) feeFilter.month = Number(month);
    if (year) feeFilter.year = Number(year);
    if (includePaid !== "true") {
      feeFilter.status = { $in: ["pending", "partial", "overdue"] };
    }

    const fees = await Fee.find(feeFilter)
      .populate({
        path: "student",
        select: "firstName lastName rollNumber currentClass section siblingDiscountPercent",
        populate: { path: "currentClass", select: "name section" },
      })
      .sort({ year: -1, month: -1, createdAt: 1 })
      .lean();

    let grossAmount = 0;
    let totalDiscount = 0;
    let totalFine = 0;
    let totalPaid = 0;
    let netPayable = 0;

    const items = fees.map((f) => {
      const amount = Number(f.amount) || 0;
      const discount = Number(f.discount) || 0;
      const fine = Number(f.fine) || 0;
      const paid = Number(f.paidAmount) || 0;
      const net = Math.max(0, amount + fine - discount);
      const balance = Math.max(0, net - paid);

      grossAmount += amount;
      totalDiscount += discount;
      totalFine += fine;
      totalPaid += paid;
      netPayable += balance;

      return {
        ...f,
        status: resolveFeeStatus(f),
        netAmount: net,
        balance,
      };
    });

    return res.json({
      success: true,
      error: false,
      data: {
        familyCode,
        guardian: {
          name: siblings[0]?.guardian?.name || "—",
          phone: siblings[0]?.guardian?.phone || siblings[0]?.phone || "—",
          cnic: siblings[0]?.guardian?.cnic || "",
        },
        siblings,
        items,
        summary: {
          grossAmount,
          totalDiscount,
          totalFine,
          totalPaid,
          netPayable,
        },
      },
    });
  } catch (err) {
    return res
      .status(500)
      .json({ success: false, error: true, message: err.message });
  }
};

// ── POST /api/families/:familyCode/collect ────────────────────────────────────
export const collectFamilyFees = async (req, res) => {
  try {
    const { ownerId } = getOwnerAndScope(req);
    const familyCode = String(req.params.familyCode || "").trim().toUpperCase();
    const { feeIds = [], paymentMethod = "cash", paidDate } = req.body;

    if (!Array.isArray(feeIds) || feeIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "Please select at least one invoice to collect.",
      });
    }

    const siblings = await Student.find({
      createdBy: ownerId,
      familyCode,
    })
      .select("_id")
      .lean();
    const siblingIdSet = new Set(siblings.map((s) => String(s._id)));

    const fees = await Fee.find({ _id: { $in: feeIds } });
    const now = paidDate ? new Date(paidDate) : new Date();
    const batchTag = Date.now().toString().slice(-6);
    const updated = [];

    for (let i = 0; i < fees.length; i++) {
      const f = fees[i];
      if (!siblingIdSet.has(String(f.student))) continue;
      const net = computeNetFee(f);
      f.paidAmount = net;
      f.status = "paid";
      f.paidDate = now;
      f.paymentMethod = paymentMethod;
      if (!f.receiptNumber) {
        f.receiptNumber = `FAM-${batchTag}-${i + 1}`;
      }
      await f.save();
      updated.push(f);
    }

    return res.json({
      success: true,
      error: false,
      message: `Collected ${updated.length} fee invoice(s) for family ${familyCode}.`,
      data: { collectedCount: updated.length, receiptBatch: `FAM-${batchTag}` },
    });
  } catch (err) {
    return res
      .status(500)
      .json({ success: false, error: true, message: err.message });
  }
};
