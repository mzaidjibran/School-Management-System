import Expense from "../models/Expense_Model.js";
import mongoose from "mongoose";

// Helper to escape regex search terms
const escapeRegex = (text) => text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");

// Helper to generate unique voucher number: e.g. EXP-2026-0001
const generateVoucherNumber = async (userId) => {
  const currentYear = new Date().getFullYear();
  const prefix = `EXP-${currentYear}-`;
  const last = await Expense.findOne({
    createdBy: userId,
    voucherNumber: { $regex: `^${prefix}\\d+$` },
  })
    .sort({ voucherNumber: -1 })
    .select("voucherNumber")
    .lean();
  const lastSeq = last?.voucherNumber ? parseInt(last.voucherNumber.split("-").pop(), 10) || 0 : 0;
  return `${prefix}${String(lastSeq + 1).padStart(4, "0")}`;
};

// ─── 1. Create New Expense ─────────────────────────────────────────
export const createExpense = async (req, res) => {
  try {
    const {
      title,
      category,
      amount,
      date,
      paymentMethod,
      paidTo,
      notes,
      receiptImage,
      schoolSection,
      status,
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: "Expense title is mandatory" });
    }
    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({ success: false, message: "Valid expense amount is mandatory" });
    }

    const voucherNumber = req.body.voucherNumber?.trim() || (await generateVoucherNumber(req.userId));

    const expense = new Expense({
      title: title.trim(),
      category: category || "miscellaneous",
      amount: Number(amount),
      date: date ? new Date(date) : new Date(),
      paymentMethod: paymentMethod || "cash",
      voucherNumber,
      paidTo: paidTo?.trim() || "",
      notes: notes?.trim() || "",
      receiptImage: receiptImage || null,
      schoolSection: schoolSection || "all",
      status: status || "approved",
      createdBy: req.userId,
      branch: req.headers["x-branch-id"] || null,
    });

    await expense.save();

    res.status(201).json({
      success: true,
      message: "Expense recorded successfully",
      data: expense,
    });
  } catch (err) {
    console.error("Create expense error:", err);
    res.status(500).json({ success: false, message: err.message || "Failed to record expense" });
  }
};

// ─── 2. Get All Expenses (with Filters, Search & Summary KPIs) ─────
export const getAllExpenses = async (req, res) => {
  try {
    const {
      search,
      category,
      paymentMethod,
      startDate,
      endDate,
      preset,
      page = 1,
      limit = 20,
    } = req.query;

    const query = { createdBy: req.userId };
    const branchHeader = req.headers["x-branch-id"];
    const validBranch =
      branchHeader &&
      branchHeader !== "all" &&
      branchHeader !== "null" &&
      branchHeader !== "undefined"
        ? branchHeader
        : null;

    if (validBranch) {
      query.branch = validBranch;
    }

    // Category filter
    if (category && category !== "all") {
      query.category = category;
    }

    // Payment method filter
    if (paymentMethod && paymentMethod !== "all") {
      query.paymentMethod = paymentMethod;
    }

    // Date range filtering
    const now = new Date();
    if (preset === "today") {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      query.date = { $gte: start, $lte: end };
    } else if (preset === "this_week") {
      const start = new Date(now);
      const day = start.getDay() || 7;
      start.setDate(start.getDate() - day + 1);
      start.setHours(0, 0, 0, 0);
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      query.date = { $gte: start, $lte: end };
    } else if (preset === "this_month") {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      query.date = { $gte: start, $lte: end };
    } else if (preset === "last_month") {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      query.date = { $gte: start, $lte: end };
    } else if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        const s = new Date(startDate);
        s.setHours(0, 0, 0, 0);
        query.date.$gte = s;
      }
      if (endDate) {
        const e = new Date(endDate);
        e.setHours(23, 59, 59, 999);
        query.date.$lte = e;
      }
    }

    // Text search (Title, PaidTo, VoucherNumber, Notes)
    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), "i");
      query.$or = [
        { title: regex },
        { paidTo: regex },
        { voucherNumber: regex },
        { notes: regex },
      ];
    }

    // Pagination
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    // Fetch records
    const [expenses, totalCount] = await Promise.all([
      Expense.find(query).sort({ date: -1, createdAt: -1 }).skip(skip).limit(limitNum),
      Expense.countDocuments(query),
    ]);

    // Aggregate summary metrics across school context
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);

    const baseMetricMatch = { createdBy: new mongoose.Types.ObjectId(req.userId) };
    if (validBranch) {
      baseMetricMatch.branch = new mongoose.Types.ObjectId(validBranch);
    }

    const filteredAggMatch = { ...query, createdBy: new mongoose.Types.ObjectId(req.userId) };
    if (validBranch) {
      filteredAggMatch.branch = new mongoose.Types.ObjectId(validBranch);
    }

    const [metricAgg, categoryAgg, filteredTotalResult] = await Promise.all([
      Expense.aggregate([
        { $match: baseMetricMatch },
        {
          $group: {
            _id: null,
            totalOverall: { $sum: "$amount" },
            thisMonthTotal: {
              $sum: {
                $cond: [
                  { $and: [{ $gte: ["$date", monthStart] }, { $lte: ["$date", monthEnd] }] },
                  "$amount",
                  0,
                ],
              },
            },
            todayTotal: {
              $sum: {
                $cond: [
                  { $and: [{ $gte: ["$date", todayStart] }, { $lte: ["$date", todayEnd] }] },
                  "$amount",
                  0,
                ],
              },
            },
            totalCount: { $sum: 1 },
          },
        },
      ]),
      Expense.aggregate([
        { $match: { ...baseMetricMatch, date: { $gte: monthStart, $lte: monthEnd } } },
        {
          $group: {
            _id: "$category",
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1 } },
      ]),
      Expense.aggregate([
        { $match: filteredAggMatch },
        { $group: { _id: null, sum: { $sum: "$amount" } } },
      ]),
    ]);

    const metrics = metricAgg[0] || {
      totalOverall: 0,
      thisMonthTotal: 0,
      todayTotal: 0,
      totalCount: 0,
    };

    const filteredTotalAmount = filteredTotalResult[0]?.sum || 0;

    res.status(200).json({
      success: true,
      data: expenses,
      pagination: {
        total: totalCount,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(totalCount / limitNum),
      },
      summary: {
        totalOverall: metrics.totalOverall,
        thisMonthTotal: metrics.thisMonthTotal,
        todayTotal: metrics.todayTotal,
        filteredTotal: filteredTotalAmount,
        categoryBreakdown: categoryAgg,
      },
    });
  } catch (err) {
    console.error("Get all expenses error:", err);
    res.status(500).json({ success: false, message: err.message || "Failed to fetch expenses" });
  }
};

// ─── 3. Get Single Expense ─────────────────────────────────────────
export const getSingleExpense = async (req, res) => {
  try {
    const expense = await Expense.findOne({ _id: req.params.id, createdBy: req.userId });
    if (!expense) {
      return res.status(404).json({ success: false, message: "Expense record not found" });
    }
    res.status(200).json({ success: true, data: expense });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── 4. Update Expense ─────────────────────────────────────────────
export const updateExpense = async (req, res) => {
  try {
    const {
      title,
      category,
      amount,
      date,
      paymentMethod,
      paidTo,
      notes,
      receiptImage,
      schoolSection,
      status,
      voucherNumber,
    } = req.body;

    const expense = await Expense.findOne({ _id: req.params.id, createdBy: req.userId });
    if (!expense) {
      return res.status(404).json({ success: false, message: "Expense record not found" });
    }

    if (title !== undefined) expense.title = title.trim();
    if (category !== undefined) expense.category = category;
    if (amount !== undefined) expense.amount = Number(amount);
    if (date !== undefined) expense.date = new Date(date);
    if (paymentMethod !== undefined) expense.paymentMethod = paymentMethod;
    if (paidTo !== undefined) expense.paidTo = paidTo?.trim() || "";
    if (notes !== undefined) expense.notes = notes?.trim() || "";
    if (receiptImage !== undefined) expense.receiptImage = receiptImage;
    if (schoolSection !== undefined) expense.schoolSection = schoolSection;
    if (status !== undefined) expense.status = status;
    if (voucherNumber !== undefined && voucherNumber.trim()) {
      expense.voucherNumber = voucherNumber.trim();
    }

    await expense.save();

    res.status(200).json({
      success: true,
      message: "Expense updated successfully",
      data: expense,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || "Failed to update expense" });
  }
};

// ─── 5. Delete Expense ─────────────────────────────────────────────
export const deleteExpense = async (req, res) => {
  try {
    const deleted = await Expense.findOneAndDelete({ _id: req.params.id, createdBy: req.userId });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Expense record not found" });
    }
    res.status(200).json({ success: true, message: "Expense deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || "Failed to delete expense" });
  }
};

// ─── 6. Expense Analytics & 6-Month Trends ─────────────────────────
export const getExpenseStats = async (req, res) => {
  try {
    const baseMatch = { createdBy: new mongoose.Types.ObjectId(req.userId) };
    if (req.headers["x-branch-id"]) {
      baseMatch.branch = new mongoose.Types.ObjectId(req.headers["x-branch-id"]);
    }

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const [monthlyTrends, categoryDistribution] = await Promise.all([
      Expense.aggregate([
        { $match: { ...baseMatch, date: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              year: { $year: "$date" },
              month: { $month: "$date" },
            },
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
      ]),
      Expense.aggregate([
        { $match: baseMatch },
        {
          $group: {
            _id: "$category",
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1 } },
      ]),
    ]);

    res.status(200).json({
      success: true,
      monthlyTrends,
      categoryDistribution,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || "Failed to fetch stats" });
  }
};
