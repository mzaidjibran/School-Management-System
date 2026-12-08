import { Fee } from "../models/Fee_Model.js";
import { createNotificationHelper } from "./Notification_Controller.js";
import {
  computeNetFee,
  getStartOfTodayUTC,
  resolveFeeStatus,
  syncFeeStatuses,
} from "../utils/feeStatusHelper.js";

const validBranchHeader = (request) => {
  const b = request.headers["x-branch-id"];
  return b && b !== "all" && b !== "null" && b !== "undefined" && b !== "" ? b : null;
};

const validSectionHeader = (request) => {
  const s = request.headers["x-section"];
  return s === "boys" || s === "girls" ? s : null;
};

// ─── Helper: Receipt Number Generate Karo ────────────────────────
function generateReceiptNumber() {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, "0");
  return `RCP-${timestamp}-${random}`;
}

// ─── Create Fee Record ────────────────────────────────────────────
export const createFee = async (request, response) => {
  try {
    const ownerId = request.user && request.user.role === "teacher" ? request.user.createdBy : request.userId;
    const payload = { ...request.body, createdBy: ownerId };
    const branchId = validBranchHeader(request);
    if (branchId) payload.branch = branchId;
    if (request.user && request.user.role === "teacher") {
      payload.schoolSection = request.user.gender === "female" ? "girls" : "boys";
    } else if (validSectionHeader(request)) {
      payload.schoolSection = validSectionHeader(request);
    }

    const net = computeNetFee(payload);
    const paid = Math.max(0, Number(payload.paidAmount) || 0);
    payload.paidAmount = paid;
    // Allow two-step FeeCollection (createFee then payFee) when net === 0 on creation
    if (net === 0 && paid === 0 && !payload.paidDate && !payload.paymentMethod && !payload.receiptNumber) {
      payload.status =
        payload.dueDate && new Date(payload.dueDate) < getStartOfTodayUTC() ? "overdue" : "pending";
    } else {
      payload.status = resolveFeeStatus(payload);
      if (payload.status === "paid") {
        payload.paidAmount = net;
        payload.paidDate = payload.paidDate ? new Date(payload.paidDate) : new Date();
        if (!payload.receiptNumber) payload.receiptNumber = generateReceiptNumber();
      }
    }

    const fee = await Fee.create(payload);
    await createNotificationHelper(
      "Fee Invoice Created",
      `New Fee Invoice of Rs. ${net} generated for student.`,
      "fee",
      ownerId
    );

    response.status(201).json({
      success: true,
      error: false,
      message: "Fee record created successfully",
      data: fee,
    });
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({
        success: false,
        error: true,
        message: "Fee record for this month already exists.",
      });
    }
    response.status(500).json({
      success: false,
      error: true,
      message: error.message,
    });
  }
};

// ─── Get All Fees Of A Student ────────────────────────────────────
export const getStudentFees = async (request, response) => {
  try {
    const { studentId } = request.params;
    const { status, year } = request.query;

    const ownerId = request.user && request.user.role === "teacher" ? request.user.createdBy : request.userId;
    await syncFeeStatuses(ownerId);

    const filter = { student: studentId, createdBy: ownerId };
    if (status) filter.status = status;
    if (year) filter.year = Number(year);
    const branchId = validBranchHeader(request);
    if (branchId) filter.branch = branchId;
    if (request.user && request.user.role === "teacher") {
      filter.schoolSection = request.user.gender === "female" ? "girls" : "boys";
    } else if (validSectionHeader(request)) {
      filter.schoolSection = validSectionHeader(request);
    }

    const fees = await Fee.find(filter)
      .populate({
        path: "student",
        select: "firstName lastName rollNumber currentClass section guardian phone emergencyPhone siblingDiscountPercent",
        populate: { path: "currentClass", select: "name" },
      })
      .sort({ year: -1, month: -1 });

    const totalAmount = fees.reduce((sum, f) => sum + computeNetFee(f), 0);
    const totalPaid = fees.reduce((sum, f) => sum + (f.paidAmount || 0), 0);
    const totalDue = totalAmount - totalPaid;

    response.status(200).json({
      success: true,
      error: false,
      message: "Fees fetched successfully",
      data: fees,
      summary: { totalAmount, totalPaid, totalDue },
    });
  } catch (error) {
    response.status(500).json({
      success: false,
      error: true,
      message: error.message,
    });
  }
};

// ─── Get Pending Fees ─────────────────────────────────────────────
export const getPendingFees = async (request, response) => {
  try {
    const ownerId = request.user && request.user.role === "teacher" ? request.user.createdBy : request.userId;
    await syncFeeStatuses(ownerId);

    const filter = {
      createdBy: ownerId,
      status: { $in: ["pending", "partial", "overdue"] },
    };
    const branchId = validBranchHeader(request);
    if (branchId) filter.branch = branchId;
    if (request.user && request.user.role === "teacher") {
      filter.schoolSection = request.user.gender === "female" ? "girls" : "boys";
    } else if (validSectionHeader(request)) {
      filter.schoolSection = validSectionHeader(request);
    }

    const fees = await Fee.find(filter)
      .populate({
        path: "student",
        select: "firstName lastName rollNumber currentClass section guardian phone emergencyPhone",
        populate: { path: "currentClass", select: "name" }
      })
      .sort({ dueDate: 1 });

    response.status(200).json({
      success: true,
      error: false,
      message: "Pending fees fetched successfully",
      data: fees,
      total: fees.length,
    });
  } catch (error) {
    response.status(500).json({
      success: false,
      error: true,
      message: error.message,
    });
  }
};

// ─── Get All Fee Records ──────────────────────────────────────────
export const getAllFees = async (request, response) => {
  try {
    const { status, month, year } = request.query;

    const ownerId = request.user && request.user.role === "teacher" ? request.user.createdBy : request.userId;
    await syncFeeStatuses(ownerId);

    const filter = { createdBy: ownerId };
    if (status) filter.status = status;
    if (month) filter.month = Number(month);
    if (year) filter.year = Number(year);
    const branchId = validBranchHeader(request);
    if (branchId) filter.branch = branchId;
    if (request.user && request.user.role === "teacher") {
      filter.schoolSection = request.user.gender === "female" ? "girls" : "boys";
    } else if (validSectionHeader(request)) {
      filter.schoolSection = validSectionHeader(request);
    }

    const fees = await Fee.find(filter)
      .populate({
        path: "student",
        select: "firstName lastName rollNumber currentClass section guardian phone emergencyPhone",
        populate: {
          path: "currentClass",
          select: "name",
        },
      })
      .sort({ year: -1, month: -1, dueDate: 1 });

    response.status(200).json({
      success: true,
      error: false,
      message: "All fees fetched successfully",
      data: fees,
      total: fees.length,
    });
  } catch (error) {
    response.status(500).json({
      success: false,
      error: true,
      message: error.message,
    });
  }
};

// ─── Pay Fee ─────────────────────────────────────────────────────
export const payFee = async (request, response) => {
  try {
    const { id } = request.params;
    const { payingAmount, paymentMethod } = request.body;

    const ownerId = request.user && request.user.role === "teacher" ? request.user.createdBy : request.userId;
    const query = { _id: id, createdBy: ownerId };
    const branchId = validBranchHeader(request);
    if (branchId) query.branch = branchId;
    if (request.user && request.user.role === "teacher") {
      query.schoolSection = request.user.gender === "female" ? "girls" : "boys";
    } else if (validSectionHeader(request)) {
      query.schoolSection = validSectionHeader(request);
    }

    const fee = await Fee.findOne(query);
    if (!fee) {
      return response.status(404).json({
        success: false,
        error: true,
        message: "Fee record not found",
      });
    }

    const netPayable = computeNetFee(fee);
    const currentPaid = Math.max(0, Number(fee.paidAmount) || 0);
    const currentRemaining = Math.max(0, netPayable - currentPaid);
    const amountToPay = Number(request.body.payingAmount ?? request.body.paidAmount ?? 0);

    if (Number.isNaN(amountToPay) || amountToPay < 0) {
      return response.status(400).json({
        success: false,
        error: true,
        message: "Invalid payment amount.",
      });
    }

    if (currentRemaining <= 0 && (amountToPay > 0 || fee.receiptNumber || fee.paidDate)) {
      return response.status(400).json({
        success: false,
        error: true,
        message: "This fee is already paid.",
      });
    }

    fee.paidAmount = currentPaid + amountToPay;
    if (paymentMethod) fee.paymentMethod = paymentMethod;
    fee.paidDate = request.body.paidDate ? new Date(request.body.paidDate) : new Date();

    fee.status = resolveFeeStatus(fee);
    if (fee.status === "paid") {
      fee.paidAmount = netPayable;
      fee.receiptNumber = fee.receiptNumber || generateReceiptNumber();
    }

    await fee.save();
    await fee.populate({
      path: "student",
      select: "firstName lastName rollNumber currentClass section guardian phone emergencyPhone",
      populate: { path: "currentClass", select: "name" },
    });
    await createNotificationHelper(
      "Fee Payment Received",
      `Payment of Rs. ${amountToPay} received for Student Fee (Status: ${fee.status.toUpperCase()}).`,
      "fee",
      ownerId
    );

    response.status(200).json({
      success: true,
      error: false,
      message:
        fee.status === "paid"
          ? "Fee fully paid! Receipt generated."
          : "Partial payment recorded",
      data: fee,
    });
  } catch (error) {
    response.status(500).json({
      success: false,
      error: true,
      message: error.message,
    });
  }
};

// ─── Update Fee Record ────────────────────────────────────────────
export const updateFee = async (request, response) => {
  try {
    const ownerId = request.user && request.user.role === "teacher" ? request.user.createdBy : request.userId;
    const query = { _id: request.params.id, createdBy: ownerId };
    const branchId = validBranchHeader(request);
    if (branchId) query.branch = branchId;
    if (request.user && request.user.role === "teacher") {
      query.schoolSection = request.user.gender === "female" ? "girls" : "boys";
    } else if (validSectionHeader(request)) {
      query.schoolSection = validSectionHeader(request);
    }

    const existingFee = await Fee.findOne(query);
    if (!existingFee) {
      return response.status(404).json({
        success: false,
        error: true,
        message: "Fee record not found",
      });
    }

    Object.assign(existingFee, request.body);
    const updatedNet = computeNetFee(existingFee);
    existingFee.paidAmount = Math.max(0, Number(existingFee.paidAmount) || 0);
    existingFee.status = resolveFeeStatus(existingFee);
    if (existingFee.status === "paid") {
      existingFee.paidAmount = updatedNet;
      if (!existingFee.receiptNumber) existingFee.receiptNumber = generateReceiptNumber();
      if (!existingFee.paidDate) existingFee.paidDate = new Date();
    }
    const updated = await existingFee.save();
    await updated.populate({
      path: "student",
      select: "firstName lastName rollNumber currentClass section guardian phone emergencyPhone",
      populate: { path: "currentClass", select: "name" },
    });

    response.status(200).json({
      success: true,
      error: false,
      message: "Fee updated successfully",
      data: updated,
    });
  } catch (error) {
    response.status(500).json({
      success: false,
      error: true,
      message: error.message,
    });
  }
};

// ─── Delete Fee Record ────────────────────────────────────────────
export const deleteFee = async (request, response) => {
  try {
    const ownerId = request.user && request.user.role === "teacher" ? request.user.createdBy : request.userId;
    const query = { _id: request.params.id, createdBy: ownerId };
    if (request.headers["x-branch-id"]) query.branch = request.headers["x-branch-id"];
    if (request.user && request.user.role === "teacher") {
      query.schoolSection = request.user.gender === "female" ? "girls" : "boys";
    } else if (request.headers["x-section"]) {
      query.schoolSection = request.headers["x-section"];
    }

    const deleted = await Fee.findOneAndDelete(query);

    if (!deleted) {
      return response.status(404).json({
        success: false,
        error: true,
        message: "Fee record not found",
      });
    }

    response.status(200).json({
      success: true,
      error: false,
      message: "Fee record deleted successfully",
      data: deleted,
    });
  } catch (error) {
    response.status(500).json({
      success: false,
      error: true,
      message: error.message,
    });
  }
};