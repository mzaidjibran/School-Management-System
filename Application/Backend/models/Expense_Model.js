import mongoose from "mongoose";

const expenseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Expense title is mandatory"],
      trim: true,
    },
    category: {
      type: String,
      enum: [
        "utilities",
        "rent",
        "salaries",
        "stationery",
        "maintenance",
        "events",
        "lab_supplies",
        "transport",
        "refreshment",
        "miscellaneous",
      ],
      default: "miscellaneous",
      required: [true, "Expense category is mandatory"],
    },
    amount: {
      type: Number,
      required: [true, "Amount is mandatory"],
      min: [1, "Amount must be at least 1 PKR"],
    },
    date: {
      type: Date,
      required: [true, "Expense date is mandatory"],
      default: Date.now,
    },
    paymentMethod: {
      type: String,
      enum: ["cash", "bank_transfer", "cheque", "online", "easypaisa_jazzcash"],
      default: "cash",
    },
    voucherNumber: {
      type: String,
      trim: true,
    },
    paidTo: {
      type: String,
      trim: true,
      default: "",
    },
    receiptImage: {
      type: String,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      default: null,
    },
    schoolSection: {
      type: String,
      enum: ["girls", "boys", "all"],
      default: "all",
    },
    status: {
      type: String,
      enum: ["approved", "pending"],
      default: "approved",
    },
  },
  {
    timestamps: true,
  }
);

expenseSchema.index({ createdBy: 1, date: -1 });
expenseSchema.index({ createdBy: 1, category: 1 });
expenseSchema.index({ branch: 1 });
expenseSchema.index(
  { voucherNumber: 1, createdBy: 1 },
  { unique: true, partialFilterExpression: { voucherNumber: { $type: "string" } } }
);

export const Expense = mongoose.model("Expense", expenseSchema);
export default Expense;
