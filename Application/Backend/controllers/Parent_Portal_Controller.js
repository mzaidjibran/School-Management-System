import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { Student } from "../models/Student_Model.js";
import User_Model from "../models/User_Model.js";
import { Attendance } from "../models/Attendence_Model.js";
import { Result } from "../models/Exam_Model.js";
import { Fee } from "../models/Fee_Model.js";
import Homework from "../models/Homework_Model.js";
import TeacherDiary from "../models/Teacher_Diary_Model.js";
import Leave from "../models/Leave_Model.js";
import Notice from "../models/Notice_Model.js";
import { buildPortalNoticeFilter } from "../utils/noticeFilter.js";
import { createNotificationHelper } from "./Notification_Controller.js";
import {
  computeNetFee,
  resolveFeeStatus,
  syncFeeStatuses,
} from "../utils/feeStatusHelper.js";

const normalizePhone = (phone = "") => {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : "";
};

const normalizeCnic = (cnic = "") => {
  const digits = String(cnic || "").replace(/\D/g, "");
  return digits.length === 13 ? digits : "";
};

const buildSeparatorRegex = (digitsStr, anchoredStart = false) => {
  const escaped = digitsStr.split("").join("[\\s\\-()]*");
  return new RegExp((anchoredStart ? "^\\s*" : "") + escaped + "\\s*$");
};

const normalizeAssetUrl = (val) => {
  if (!val) return "";
  if (val.startsWith("http://") || val.startsWith("https://")) return val;
  if (val.startsWith("/image/")) return val;
  return `/image/${val.split(/[\\/]/).pop()}`;
};

const formatChildSelectorItem = (s) => ({
  id: String(s._id),
  name: `${s.firstName || ""} ${s.lastName || ""}`.trim(),
  firstName: s.firstName || "",
  lastName: s.lastName || "",
  rollNumber: s.rollNumber || "N/A",
  admissionNumber: s.admissionNumber || "N/A",
  classId: s.currentClass?._id ? String(s.currentClass._id) : null,
  className: s.currentClass?.name || "Unassigned",
  section: s.section || s.currentClass?.section || "A",
  branchName: s.branch?.name || "",
  familyCode: s.familyCode || null,
  profileImage: s.profileImage ? normalizeAssetUrl(s.profileImage) : null,
});

// Strictly resolves the authenticated parent's linked children inside ONE school owner
const resolveParentContext = async (req) => {
  if (!req.user) {
    return { errorStatus: 401, errorMessage: "Authentication required." };
  }
  if (req.user.role !== "parent" && req.user.role !== "admin") {
    return {
      errorStatus: 403,
      errorMessage: "Access denied. Parent Portal is restricted to guardian accounts.",
    };
  }

  let schoolOwnerId = req.user.createdBy || null;
  let phoneKey = normalizePhone(req.user.parentPhone);
  let cnicKey = normalizeCnic(req.user.parentCnic);

  // Admin preview support when testing with ?schoolId=&phone=
  if (req.user.role === "admin") {
    schoolOwnerId = req.userId;
    if (req.query.phone) phoneKey = normalizePhone(req.query.phone);
    if (req.query.cnic) cnicKey = normalizeCnic(req.query.cnic);
  }

  if (!schoolOwnerId) {
    return {
      errorStatus: 403,
      errorMessage: "Parent account is not linked to a school institution.",
    };
  }

  const orClauses = [];
  if (cnicKey) {
    orClauses.push({ "guardian.cnic": buildSeparatorRegex(cnicKey, true) });
  } else if (phoneKey) {
    orClauses.push({ "guardian.phone": buildSeparatorRegex(phoneKey, false) });
  }

  if (orClauses.length === 0) {
    return {
      errorStatus: 404,
      errorMessage: "No guardian ID Card (CNIC) linked to this account.",
    };
  }

  const [adminUser, rawCandidates] = await Promise.all([
    User_Model.findById(schoolOwnerId)
      .select(
        "schoolName schoolLogo schoolAddress schoolPhone schoolEmail schoolStamp schoolBrandColor siblingDiscountPercent Name"
      )
      .lean(),
    Student.find({
      createdBy: schoolOwnerId,
      status: { $nin: ["transferred", "expelled"] },
      $or: orClauses,
    })
      .populate("currentClass", "name section")
      .populate("branch", "name code")
      .sort({ admissionDate: 1, createdAt: 1 })
      .lean(),
  ]);

  const directChildren = rawCandidates.filter((s) => {
    if (cnicKey) return normalizeCnic(s.guardian?.cnic) === cnicKey;
    return phoneKey && normalizePhone(s.guardian?.phone) === phoneKey;
  });

  // Expand by explicit familyCode links within the SAME school only
  const familyCodes = [
    ...new Set(
      directChildren
        .map((s) => (s.familyCode ? String(s.familyCode).trim().toUpperCase() : ""))
        .filter(Boolean)
    ),
  ];

  let children = [...directChildren];
  if (familyCodes.length > 0) {
    const siblings = await Student.find({
      createdBy: schoolOwnerId,
      familyCode: { $in: familyCodes },
      status: { $nin: ["transferred", "expelled"] },
    })
      .populate("currentClass", "name section")
      .populate("branch", "name code")
      .sort({ admissionDate: 1, createdAt: 1 })
      .lean();

    const seen = new Set(children.map((c) => String(c._id)));
    siblings.forEach((sib) => {
      if (!seen.has(String(sib._id))) {
        children.push(sib);
        seen.add(String(sib._id));
      }
    });
  }

  children.sort(
    (a, b) =>
      new Date(a.admissionDate || a.createdAt) - new Date(b.admissionDate || b.createdAt)
  );

  const branding = {
    schoolName: adminUser?.schoolName || adminUser?.Name || "EasySMS School",
    schoolLogo: normalizeAssetUrl(adminUser?.schoolLogo || ""),
    schoolAddress: adminUser?.schoolAddress || "",
    schoolPhone: adminUser?.schoolPhone || "",
    schoolEmail: adminUser?.schoolEmail || "",
    schoolStamp: normalizeAssetUrl(adminUser?.schoolStamp || ""),
    schoolBrandColor: adminUser?.schoolBrandColor || "#1a446c",
    siblingDiscountPercent:
      typeof adminUser?.siblingDiscountPercent === "number"
        ? adminUser.siblingDiscountPercent
        : 10,
  };

  return {
    schoolOwnerId,
    phoneKey,
    cnicKey,
    familyCodes,
    branding,
    children,
  };
};

// Validates that an explicitly requested studentId strictly belongs to this parent
const pickVerifiedChild = (children, requestedId) => {
  if (!children || children.length === 0) {
    return {
      errorStatus: 404,
      errorMessage: "No active enrolled children found linked to your guardian details.",
    };
  }
  if (!requestedId) {
    return { child: children[0] };
  }
  const found = children.find((c) => String(c._id) === String(requestedId));
  if (!found) {
    return {
      errorStatus: 403,
      errorMessage: "Access denied: Student is not linked to your guardian account.",
    };
  }
  return { child: found };
};

const buildSchoolNoticesFilter = (schoolOwnerId, children) => {
  const branchIds = [
    ...new Set(
      children
        .map((c) => c.branch?._id || c.branch)
        .filter(Boolean)
        .map(String)
    ),
  ];
  const classIds = [
    ...new Set(
      children
        .map((c) => c.currentClass?._id || c.currentClass)
        .filter(Boolean)
        .map(String)
    ),
  ];
  const sections = [
    ...new Set(children.map((c) => c.schoolSection).filter(Boolean)),
  ];

  return buildPortalNoticeFilter({
    ownerId: schoolOwnerId,
    audiences: ["all", "parents"],
    branchIds,
    classIds,
    sections,
  });
};

const toPktDateKey = (d) => {
  if (!d) return "";
  const dt = new Date(d);
  // Shift +5h for PKT consistency with noon-normalized attendance dates
  return new Date(dt.getTime() + 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
};

// ── GET /api/parent-portal/overview ───────────────────────────────────────────
export const getParentOverview = async (req, res) => {
  try {
    const ctx = await resolveParentContext(req);
    if (ctx.errorStatus) {
      return res.status(ctx.errorStatus).json({
        success: false,
        error: true,
        message: ctx.errorMessage,
      });
    }

    const { schoolOwnerId, phoneKey, cnicKey, familyCodes, branding, children } = ctx;
    const childIds = children.map((c) => c._id);
    const classIds = [
      ...new Set(children.map((c) => c.currentClass?._id || c.currentClass).filter(Boolean)),
    ];

    await syncFeeStatuses(schoolOwnerId);

    const [attendanceAll, resultsAll, feesAll, homeworkAll, noticesList] =
      childIds.length > 0
        ? await Promise.all([
            Attendance.find({ student: { $in: childIds } }).sort({ date: -1 }).lean(),
            Result.find({ student: { $in: childIds } })
              .populate("exam", "name subject totalMarks passingMarks examDate")
              .sort({ createdAt: -1 })
              .lean(),
            Fee.find({ student: { $in: childIds } })
              .sort({ year: -1, month: -1, createdAt: -1 })
              .lean(),
            classIds.length > 0
              ? Homework.find({
                  class: { $in: classIds },
                  $or: [{ schoolOwner: schoolOwnerId }, { schoolOwner: null }],
                })
                  .sort({ dueDate: 1 })
                  .lean()
              : [],
            Notice.find(buildSchoolNoticesFilter(schoolOwnerId, children))
              .sort({ publishDate: -1, createdAt: -1 })
              .limit(6)
              .lean(),
          ])
        : [[], [], [], [], []];

    const todayKey = toPktDateKey(new Date());
    const todayMid = new Date();
    todayMid.setHours(0, 0, 0, 0);

    let combinedTotalFee = 0;
    let combinedPaidFee = 0;
    let combinedPendingFee = 0;
    let pendingInvoicesCount = 0;
    let totalDiscounts = 0;
    let attendancePctSum = 0;
    let activeHomeworkCount = 0;

    const childLookup = {};

    const childrenSummaries = children.map((c) => {
      const cid = String(c._id);
      const classIdStr = c.currentClass?._id ? String(c.currentClass._id) : null;

      const cAtt = attendanceAll.filter((a) => String(a.student) === cid);
      const totalDays = cAtt.length;
      const presentDays = cAtt.filter((a) => a.status === "present").length;
      const lateDays = cAtt.filter((a) => a.status === "late").length;
      const absentDays = cAtt.filter((a) => a.status === "absent").length;
      const leaveDays = cAtt.filter((a) => a.status === "leave").length;
      const pct = totalDays > 0 ? Math.round(((presentDays + lateDays) / totalDays) * 100) : 100;
      const todayRec = cAtt.find((a) => toPktDateKey(a.date) === todayKey);
      attendancePctSum += pct;

      const cFees = feesAll.filter((f) => String(f.student) === cid);
      let cTotal = 0;
      let cPaid = 0;
      let cPending = 0;
      let cPendingCount = 0;
      let cDiscount = 0;
      cFees.forEach((f) => {
        const net = computeNetFee(f);
        const paid = Number(f.paidAmount) || 0;
        const rem = Math.max(0, net - paid);
        cTotal += net;
        cPaid += paid;
        cPending += rem;
        cDiscount += Number(f.discount) || 0;
        if (rem > 0 && resolveFeeStatus(f) !== "paid") cPendingCount += 1;
      });
      combinedTotalFee += cTotal;
      combinedPaidFee += cPaid;
      combinedPendingFee += cPending;
      pendingInvoicesCount += cPendingCount;
      totalDiscounts += cDiscount;

      const cResults = resultsAll.filter((r) => String(r.student) === cid);
      let pctSum = 0;
      let graded = 0;
      cResults.forEach((r) => {
        if (r.exam?.totalMarks) {
          pctSum += (r.obtainedMarks / r.exam.totalMarks) * 100;
          graded += 1;
        }
      });
      const avgScore = graded > 0 ? Math.round(pctSum / graded) : 0;
      const passedExams = cResults.filter((r) => r.status === "pass").length;
      const latestR = cResults[0];

      const cHomework = homeworkAll.filter((hw) => {
        if (!classIdStr || String(hw.class) !== classIdStr) return false;
        if (c.branch && hw.branch && String(hw.branch) !== String(c.branch?._id || c.branch)) {
          return false;
        }
        return new Date(hw.dueDate) >= todayMid;
      });
      activeHomeworkCount += cHomework.length;

      const base = formatChildSelectorItem(c);
      childLookup[cid] = base;

      return {
        ...base,
        guardianName: c.guardian?.name || "",
        guardianPhone: c.guardian?.phone || "",
        siblingDiscountPercent: c.siblingDiscountPercent || 0,
        attendance: {
          totalDays,
          presentDays,
          lateDays,
          absentDays,
          leaveDays,
          percentage: pct,
          todayStatus: todayRec ? todayRec.status : "unmarked",
        },
        fees: {
          totalFee: cTotal,
          paidFee: cPaid,
          pendingBalance: cPending,
          pendingCount: cPendingCount,
          discount: cDiscount,
          status: cPending === 0 ? "paid" : "pending",
        },
        exams: {
          totalExams: cResults.length,
          passedExams,
          averageScore: avgScore,
          latestResult: latestR
            ? {
                examName: latestR.exam?.name || "Exam",
                subject: latestR.exam?.subject || "",
                obtainedMarks: latestR.obtainedMarks,
                totalMarks: latestR.exam?.totalMarks || 100,
                grade: latestR.grade || "",
                status: latestR.status || "",
              }
            : null,
        },
        activeHomeworkCount: cHomework.length,
      };
    });

    const recentFees = feesAll.slice(0, 8).map((f) => {
      const childInfo = childLookup[String(f.student)] || {};
      const net = computeNetFee(f);
      const paid = Number(f.paidAmount) || 0;
      return {
        ...f,
        status: resolveFeeStatus(f),
        netAmount: net,
        balance: Math.max(0, net - paid),
        childName: childInfo.name || "Student",
        childRoll: childInfo.rollNumber || "—",
        childClass: childInfo.className || "—",
      };
    });

    const guardianPrimary =
      children.find((c) => c.guardian?.name?.trim())?.guardian || {};

    return res.status(200).json({
      success: true,
      error: false,
      data: {
        parent: {
          id: req.userId,
          name: req.user.Name || guardianPrimary.name || "Parent / Guardian",
          phone: guardianPrimary.phone || (phoneKey ? `0${phoneKey}` : ""),
          cnic: guardianPrimary.cnic || cnicKey || "",
          familyCodes,
          ...branding,
        },
        children: childrenSummaries,
        aggregateStats: {
          totalChildren: childrenSummaries.length,
          combinedAttendanceRate:
            childrenSummaries.length > 0
              ? Math.round(attendancePctSum / childrenSummaries.length)
              : 100,
          combinedTotalFee,
          combinedPaidFee,
          combinedPendingFee,
          pendingInvoicesCount,
          totalDiscounts,
          activeHomeworkCount,
          noticesCount: noticesList.length,
        },
        recentFees,
        notices: noticesList,
      },
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── GET /api/parent-portal/attendance?studentId= ──────────────────────────────
export const getParentChildAttendance = async (req, res) => {
  try {
    const ctx = await resolveParentContext(req);
    if (ctx.errorStatus) {
      return res
        .status(ctx.errorStatus)
        .json({ success: false, error: true, message: ctx.errorMessage });
    }

    const picked = pickVerifiedChild(ctx.children, req.query.studentId || req.query.childId);
    if (picked.errorStatus) {
      return res
        .status(picked.errorStatus)
        .json({ success: false, error: true, message: picked.errorMessage });
    }

    const child = picked.child;
    const records = await Attendance.find({ student: child._id })
      .sort({ date: -1 })
      .lean();

    const totalDays = records.length;
    const presentDays = records.filter((r) => r.status === "present").length;
    const lateDays = records.filter((r) => r.status === "late").length;
    const absentDays = records.filter((r) => r.status === "absent").length;
    const leaveDays = records.filter((r) => r.status === "leave").length;
    const percentage =
      totalDays > 0 ? Math.round(((presentDays + lateDays) / totalDays) * 100) : 100;

    return res.status(200).json({
      success: true,
      error: false,
      data: {
        child: formatChildSelectorItem(child),
        children: ctx.children.map(formatChildSelectorItem),
        summary: { totalDays, presentDays, lateDays, absentDays, leaveDays, percentage },
        records,
      },
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── GET /api/parent-portal/homework?studentId= ────────────────────────────────
export const getParentChildHomeworkAndDiary = async (req, res) => {
  try {
    const ctx = await resolveParentContext(req);
    if (ctx.errorStatus) {
      return res
        .status(ctx.errorStatus)
        .json({ success: false, error: true, message: ctx.errorMessage });
    }

    const picked = pickVerifiedChild(ctx.children, req.query.studentId || req.query.childId);
    if (picked.errorStatus) {
      return res
        .status(picked.errorStatus)
        .json({ success: false, error: true, message: picked.errorMessage });
    }

    const child = picked.child;
    const classId = child.currentClass?._id || child.currentClass;

    if (!classId) {
      return res.status(200).json({
        success: true,
        error: false,
        data: {
          child: formatChildSelectorItem(child),
          children: ctx.children.map(formatChildSelectorItem),
          homework: [],
          diary: [],
        },
      });
    }

    const hwFilter = {
      class: classId,
      $or: [{ schoolOwner: ctx.schoolOwnerId }, { schoolOwner: null }],
    };
    const diaryFilter = { class: classId };

    if (child.branch) {
      const branchId = child.branch._id || child.branch;
      hwFilter.branch = { $in: [branchId, null] };
      diaryFilter.branch = { $in: [branchId, null] };
    }

    const [homework, diary] = await Promise.all([
      Homework.find(hwFilter)
        .populate("subject", "subject_name name code")
        .populate("teacher", "name")
        .populate("class", "name section")
        .sort({ dueDate: 1, createdAt: -1 })
        .lean(),
      TeacherDiary.find(diaryFilter)
        .populate("subject", "subject_name name code")
        .populate("teacher", "name")
        .populate("class", "name section")
        .sort({ date: -1, createdAt: -1 })
        .limit(30)
        .lean(),
    ]);

    return res.status(200).json({
      success: true,
      error: false,
      data: {
        child: formatChildSelectorItem(child),
        children: ctx.children.map(formatChildSelectorItem),
        homework,
        diary,
      },
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── GET /api/parent-portal/results?studentId= ─────────────────────────────────
export const getParentChildResults = async (req, res) => {
  try {
    const ctx = await resolveParentContext(req);
    if (ctx.errorStatus) {
      return res
        .status(ctx.errorStatus)
        .json({ success: false, error: true, message: ctx.errorMessage });
    }

    const picked = pickVerifiedChild(ctx.children, req.query.studentId || req.query.childId);
    if (picked.errorStatus) {
      return res
        .status(picked.errorStatus)
        .json({ success: false, error: true, message: picked.errorMessage });
    }

    const child = picked.child;
    const results = await Result.find({ student: child._id })
      .populate({
        path: "exam",
        populate: { path: "class", select: "name section" },
      })
      .sort({ createdAt: -1 })
      .lean();

    const totalExams = results.length;
    const passedExams = results.filter((r) => r.status === "pass").length;
    let pctSum = 0;
    let graded = 0;
    results.forEach((r) => {
      if (r.exam?.totalMarks) {
        pctSum += (r.obtainedMarks / r.exam.totalMarks) * 100;
        graded += 1;
      }
    });
    const averageScore = graded > 0 ? Math.round(pctSum / graded) : 0;

    return res.status(200).json({
      success: true,
      error: false,
      data: {
        child: formatChildSelectorItem(child),
        children: ctx.children.map(formatChildSelectorItem),
        branding: ctx.branding,
        summary: {
          totalExams,
          passedExams,
          failedExams: totalExams - passedExams,
          averageScore,
        },
        results,
      },
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── GET /api/parent-portal/fees?studentId=all|<id> ────────────────────────────
export const getParentFees = async (req, res) => {
  try {
    const ctx = await resolveParentContext(req);
    if (ctx.errorStatus) {
      return res
        .status(ctx.errorStatus)
        .json({ success: false, error: true, message: ctx.errorMessage });
    }

    const { schoolOwnerId, children, branding, familyCodes } = ctx;
    const requested = req.query.studentId || req.query.childId;

    await syncFeeStatuses(schoolOwnerId);

    let targetChildren = children;
    if (requested && requested !== "all") {
      const picked = pickVerifiedChild(children, requested);
      if (picked.errorStatus) {
        return res
          .status(picked.errorStatus)
          .json({ success: false, error: true, message: picked.errorMessage });
      }
      targetChildren = [picked.child];
    }

    const targetIds = targetChildren.map((c) => c._id);
    const childLookup = {};
    children.forEach((c) => {
      childLookup[String(c._id)] = formatChildSelectorItem(c);
    });

    const fees =
      targetIds.length > 0
        ? await Fee.find({ student: { $in: targetIds } })
            .sort({ year: -1, month: -1, createdAt: -1 })
            .lean()
        : [];

    let grossAmount = 0;
    let totalDiscount = 0;
    let totalFine = 0;
    let totalPaid = 0;
    let netPayable = 0;

    const enrichedFees = fees.map((f) => {
      const amt = Number(f.amount) || 0;
      const disc = Number(f.discount) || 0;
      const fine = Number(f.fine) || 0;
      const paid = Number(f.paidAmount) || 0;
      const net = computeNetFee(f);
      const balance = Math.max(0, net - paid);

      grossAmount += amt;
      totalDiscount += disc;
      totalFine += fine;
      totalPaid += paid;
      netPayable += balance;

      const cInfo = childLookup[String(f.student)] || {};
      return {
        ...f,
        status: resolveFeeStatus(f),
        netAmount: net,
        balance,
        studentName: cInfo.name || "Student",
        studentRoll: cInfo.rollNumber || "N/A",
        studentAdmission: cInfo.admissionNumber || "N/A",
        className: cInfo.className || "—",
        section: cInfo.section || "A",
      };
    });

    const unpaidItems = enrichedFees.filter(
      (f) => f.balance > 0 && f.status !== "paid"
    );
    const unpaidTotals = unpaidItems.reduce(
      (acc, f) => {
        acc.grossAmount += Number(f.amount) || 0;
        acc.totalDiscount += Number(f.discount) || 0;
        acc.totalFine += Number(f.fine) || 0;
        acc.totalPaid += Number(f.paidAmount) || 0;
        acc.netPayable += f.balance;
        return acc;
      },
      { grossAmount: 0, totalDiscount: 0, totalFine: 0, totalPaid: 0, netPayable: 0 }
    );

    const guardianPrimary =
      children.find((c) => c.guardian?.name?.trim())?.guardian || {};

    return res.status(200).json({
      success: true,
      error: false,
      data: {
        selectedStudentId: requested || "all",
        children: children.map(formatChildSelectorItem),
        branding,
        guardian: {
          name: req.user.Name || guardianPrimary.name || "Guardian",
          phone: guardianPrimary.phone || "",
          cnic: guardianPrimary.cnic || "",
        },
        familyCode: familyCodes[0] || "FAMILY",
        summary: { grossAmount, totalDiscount, totalFine, totalPaid, netPayable },
        fees: enrichedFees,
        combinedPendingChallan: {
          items: unpaidItems,
          summary: unpaidTotals,
        },
      },
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── GET /api/parent-portal/leaves ─────────────────────────────────────────────
export const getParentChildLeaves = async (req, res) => {
  try {
    const ctx = await resolveParentContext(req);
    if (ctx.errorStatus) {
      return res
        .status(ctx.errorStatus)
        .json({ success: false, error: true, message: ctx.errorMessage });
    }

    const childIds = ctx.children.map((c) => c._id);
    const filter = {
      applicantType: "student",
      applicant: { $in: childIds },
      createdBy: ctx.schoolOwnerId,
    };
    const reqStudentId = req.query.studentId || req.query.childId;
    if (reqStudentId && reqStudentId !== "all") {
      const picked = pickVerifiedChild(ctx.children, reqStudentId);
      if (picked.errorStatus) {
        return res
          .status(picked.errorStatus)
          .json({ success: false, error: true, message: picked.errorMessage });
      }
      filter.applicant = picked.child._id;
    }

    const leaves = await Leave.find(filter).sort({ createdAt: -1 }).lean();

    return res.status(200).json({
      success: true,
      error: false,
      data: {
        children: ctx.children.map(formatChildSelectorItem),
        leaves,
      },
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── POST /api/parent-portal/leaves ────────────────────────────────────────────
export const applyParentChildLeave = async (req, res) => {
  try {
    const ctx = await resolveParentContext(req);
    if (ctx.errorStatus) {
      return res
        .status(ctx.errorStatus)
        .json({ success: false, error: true, message: ctx.errorMessage });
    }

    const { studentId, leaveType, startDate, endDate, reason } = req.body;
    const picked = pickVerifiedChild(ctx.children, studentId);
    if (picked.errorStatus) {
      return res
        .status(picked.errorStatus)
        .json({ success: false, error: true, message: picked.errorMessage });
    }

    if (!startDate || !endDate || !reason || !String(reason).trim()) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "Start date, end date, and reason are required.",
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end < start) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "End date cannot be earlier than start date.",
      });
    }

    const totalDays = Math.max(
      1,
      Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1
    );

    const child = picked.child;
    const assignedClass = child.currentClass;
    const className = assignedClass
      ? `${assignedClass.name}${assignedClass.section ? ` (${assignedClass.section})` : ""}`
      : "";
    const studentName = `${child.firstName || ""} ${child.lastName || ""}`.trim();

    const leave = await Leave.create({
      applicantType: "student",
      applicant: child._id,
      applicantModel: "Student",
      applicantName: studentName,
      class: assignedClass?._id || null,
      className,
      leaveType: leaveType || "sick",
      startDate: start,
      endDate: end,
      totalDays,
      reason: String(reason).trim(),
      status: "pending",
      branch: child.branch?._id || child.branch || null,
      schoolSection: child.schoolSection || null,
      createdBy: ctx.schoolOwnerId,
    });

    try {
      await createNotificationHelper(
        "Parent Leave Request",
        `Guardian of ${studentName} (${className || "Student"}) requested ${totalDays} day(s) leave from ${start.toLocaleDateString("en-PK")}.`,
        "leave",
        ctx.schoolOwnerId
      );
    } catch (e) {
      console.error("Parent leave notification failed:", e.message);
    }

    return res.status(201).json({
      success: true,
      error: false,
      message: `Leave application submitted for ${studentName}!`,
      data: leave,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── GET /api/parent-portal/notices ────────────────────────────────────────────
export const getParentNotices = async (req, res) => {
  try {
    const ctx = await resolveParentContext(req);
    if (ctx.errorStatus) {
      return res
        .status(ctx.errorStatus)
        .json({ success: false, error: true, message: ctx.errorMessage });
    }

    const notices = await Notice.find(
      buildSchoolNoticesFilter(ctx.schoolOwnerId, ctx.children)
    )
      .sort({ publishDate: -1, createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      error: false,
      data: notices,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};

// ── PUT /api/parent-portal/change-password ────────────────────────────────────
export const changeParentPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "Current password and new password are required.",
      });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "New password must be at least 6 characters.",
      });
    }

    const user = await User_Model.findById(req.userId);
    if (!user || user.role !== "parent") {
      return res
        .status(404)
        .json({ success: false, error: true, message: "Parent account not found." });
    }

    const matches = await bcrypt.compare(currentPassword, user.password);
    if (!matches) {
      return res.status(400).json({
        success: false,
        error: true,
        message: "Current password does not match.",
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    return res.status(200).json({
      success: true,
      error: false,
      message: "Password updated successfully!",
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, error: true, message: error.message });
  }
};
