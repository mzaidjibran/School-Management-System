import { useState, useEffect, useMemo, useRef } from "react";
import {
  Wallet,
  Plus,
  Search,
  Filter,
  Calendar,
  DollarSign,
  FileText,
  Printer,
  Download,
  Edit2,
  Trash2,
  Eye,
  X,
  CheckCircle2,
  AlertCircle,
  Building2,
  Zap,
  BookOpen,
  Wrench,
  Sparkles,
  FlaskConical,
  Bus,
  Coffee,
  Tag,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  TrendingDown,
  Receipt,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  getAllExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
} from "../../Api/Expense_Api.js";
import { useAuth } from "../auth/useAuth.js";

// Category configurations with distinct styling and icons
export const CATEGORY_CONFIG = {
  utilities: {
    label: "Utilities & Bills",
    icon: <Zap size={13} />,
    badgeCls: "bg-amber-50 text-amber-700 border-amber-200",
  },
  rent: {
    label: "Campus Rent",
    icon: <Building2 size={13} />,
    badgeCls: "bg-purple-50 text-purple-700 border-purple-200",
  },
  salaries: {
    label: "Salaries & Wages",
    icon: <Wallet size={13} />,
    badgeCls: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  stationery: {
    label: "Stationery & Printing",
    icon: <BookOpen size={13} />,
    badgeCls: "bg-blue-50 text-blue-700 border-blue-200",
  },
  maintenance: {
    label: "Repair & Maintenance",
    icon: <Wrench size={13} />,
    badgeCls: "bg-rose-50 text-rose-700 border-rose-200",
  },
  events: {
    label: "Events & Functions",
    icon: <Sparkles size={13} />,
    badgeCls: "bg-pink-50 text-pink-700 border-pink-200",
  },
  lab_supplies: {
    label: "Lab Supplies & Science",
    icon: <FlaskConical size={13} />,
    badgeCls: "bg-cyan-50 text-cyan-700 border-cyan-200",
  },
  transport: {
    label: "Fuel & Transportation",
    icon: <Bus size={13} />,
    badgeCls: "bg-orange-50 text-orange-700 border-orange-200",
  },
  refreshment: {
    label: "Staff Tea & Refreshment",
    icon: <Coffee size={13} />,
    badgeCls: "bg-lime-50 text-lime-700 border-lime-200",
  },
  miscellaneous: {
    label: "Miscellaneous",
    icon: <Tag size={13} />,
    badgeCls: "bg-slate-50 text-slate-700 border-slate-200",
  },
};

export const PAYMENT_METHODS = [
  { value: "cash", label: "Cash on Hand" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "cheque", label: "Cheque" },
  { value: "online", label: "Online Banking" },
  { value: "easypaisa_jazzcash", label: "EasyPaisa / JazzCash" },
];

export default function ExpenseList() {
  const { schoolName, schoolLogo } = useAuth();
  const activeBranchName = localStorage.getItem("activeBranchName") || "";

  // State
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState({
    totalOverall: 0,
    thisMonthTotal: 0,
    todayTotal: 0,
    filteredTotal: 0,
  });
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });

  // Filters
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [preset, setPreset] = useState("this_month");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [activeVoucher, setActiveVoucher] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    category: "miscellaneous",
    amount: "",
    date: new Date().toISOString().split("T")[0],
    paymentMethod: "cash",
    paidTo: "",
    voucherNumber: "",
    notes: "",
  });
  const [formSubmitting, setFormSubmitting] = useState(false);

  // Fetch expenses
  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        limit: pagination.limit,
      };

      if (search.trim()) params.search = search.trim();
      if (categoryFilter !== "all") params.category = categoryFilter;
      if (paymentFilter !== "all") params.paymentMethod = paymentFilter;

      if (preset === "custom") {
        if (customStart) params.startDate = customStart;
        if (customEnd) params.endDate = customEnd;
      } else if (preset !== "all") {
        params.preset = preset;
      }

      const res = await getAllExpenses(params);
      if (res.success) {
        setExpenses(res.data || []);
        if (res.summary) setSummary(res.summary);
        if (res.pagination) setPagination(res.pagination);
      }
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to load expenses");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, [pagination.page, categoryFilter, paymentFilter, preset]);

  // Handle Search Debounce or submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPagination((prev) => ({ ...prev, page: 1 }));
    fetchExpenses();
  };

  // Reset all filters
  const resetFilters = () => {
    setSearch("");
    setCategoryFilter("all");
    setPaymentFilter("all");
    setPreset("this_month");
    setCustomStart("");
    setCustomEnd("");
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  // Open Add Modal
  const openAddModal = () => {
    setEditingExpense(null);
    setFormData({
      title: "",
      category: "utilities",
      amount: "",
      date: new Date().toISOString().split("T")[0],
      paymentMethod: "cash",
      paidTo: "",
      voucherNumber: "",
      notes: "",
    });
    setModalOpen(true);
  };

  // Open Edit Modal
  const openEditModal = (expense) => {
    setEditingExpense(expense);
    setFormData({
      title: expense.title,
      category: expense.category,
      amount: expense.amount,
      date: expense.date ? new Date(expense.date).toISOString().split("T")[0] : "",
      paymentMethod: expense.paymentMethod || "cash",
      paidTo: expense.paidTo || "",
      voucherNumber: expense.voucherNumber || "",
      notes: expense.notes || "",
    });
    setModalOpen(true);
  };

  // Save Expense (Create or Update)
  const handleSaveExpense = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error("Please enter expense title");
      return;
    }
    if (!formData.amount || Number(formData.amount) <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    try {
      setFormSubmitting(true);
      if (editingExpense) {
        await updateExpense(editingExpense._id, formData);
        toast.success("Expense updated successfully!");
      } else {
        await createExpense(formData);
        toast.success("Expense recorded successfully!");
      }
      setModalOpen(false);
      fetchExpenses();
    } catch (err) {
      toast.error(err.message || "Failed to save expense");
    } finally {
      setFormSubmitting(false);
    }
  };

  // Delete Expense Confirmation
  const confirmDeleteExpense = async () => {
    if (!expenseToDelete) return;
    try {
      await deleteExpense(expenseToDelete._id);
      toast.success("Expense deleted successfully");
      setDeleteConfirmOpen(false);
      setExpenseToDelete(null);
      fetchExpenses();
    } catch (err) {
      toast.error(err.message || "Failed to delete expense");
    }
  };

  // Keyboard Escape listener to close any open modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setModalOpen(false);
        setViewModalOpen(false);
        setVoucherModalOpen(false);
        setDeleteConfirmOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Open View Details Modal
  const openViewModal = (expense) => {
    setSelectedExpense(expense);
    setViewModalOpen(true);
  };

  // View Printable Voucher
  const handleViewVoucher = (expense) => {
    setActiveVoucher(expense);
    setVoucherModalOpen(true);
  };

  // Export to CSV
  const exportToCSV = () => {
    if (expenses.length === 0) {
      toast.error("No expenses to export");
      return;
    }
    const headers = ["Voucher Number,Date,Title,Category,Amount (PKR),Payment Method,Paid To,Notes"];
    const rows = expenses.map((exp) => [
      `"${exp.voucherNumber || ""}"`,
      `"${new Date(exp.date).toLocaleDateString()}"`,
      `"${exp.title.replace(/"/g, '""')}"`,
      `"${CATEGORY_CONFIG[exp.category]?.label || exp.category}"`,
      exp.amount,
      `"${exp.paymentMethod || "cash"}"`,
      `"${(exp.paidTo || "").replace(/"/g, '""')}"`,
      `"${(exp.notes || "").replace(/"/g, '""')}"`,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `School_Expenses_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Expenses exported as CSV!");
  };

  // Number to Words converter helper for Voucher
  const amountToWords = (num) => {
    if (!num) return "Zero Rupees Only";
    const a = [
      "", "One ", "Two ", "Three ", "Four ", "Five ", "Six ", "Seven ", "Eight ", "Nine ",
      "Ten ", "Eleven ", "Twelve ", "Thirteen ", "Fourteen ", "Fifteen ", "Sixteen ", "Seventeen ", "Eighteen ", "Nineteen "
    ];
    const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

    const inWords = (n) => {
      let str = "";
      if (n > 99999) {
        str += inWords(Math.floor(n / 100000)) + "Lakh ";
        n %= 100000;
      }
      if (n > 999) {
        str += inWords(Math.floor(n / 1000)) + "Thousand ";
        n %= 1000;
      }
      if (n > 99) {
        str += inWords(Math.floor(n / 100)) + "Hundred ";
        n %= 100;
      }
      if (n > 0) {
        if (str !== "") str += "and ";
        if (n < 20) str += a[n];
        else {
          str += b[Math.floor(n / 10)] + (n % 10 !== 0 ? " " + a[n % 10] : " ");
        }
      }
      return str;
    };
    return (inWords(Math.floor(num)) + "Rupees Only").trim();
  };

  return (
    <div className="space-y-5 pb-12">
      {/* ── Header ── */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200 shrink-0">
                <TrendingDown size={18} />
              </div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                School Expense Management
              </h1>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Track school expenditures, monthly bills, campus rent, maintenance, and generate official payment vouchers.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={exportToCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-2xs transition cursor-pointer"
              title="Download CSV"
            >
              <Download size={14} className="text-slate-500" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-sm transition cursor-pointer"
            >
              <Plus size={14} className="text-emerald-400" />
              <span>Record Expense</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── KPI Summary Strip ── */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden mb-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          {/* Selected Period */}
          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <DollarSign size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Selected Period</span>
            </div>
            <div className="text-[24px] sm:text-[26px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              Rs. {(summary.filteredTotal || 0).toLocaleString()}
            </div>
            <div className="text-xs font-normal text-slate-500">
              Matching current filters
            </div>
          </div>

          {/* This Month */}
          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <Calendar size={15} className="text-slate-500 stroke-[1.75]" />
              <span>This Month</span>
            </div>
            <div className="text-[24px] sm:text-[26px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              Rs. {(summary.thisMonthTotal || 0).toLocaleString()}
            </div>
            <div className="text-xs font-semibold text-rose-600">
              {new Date().toLocaleString("en-US", { month: "long", year: "numeric" })}
            </div>
          </div>

          {/* Today's Expense */}
          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <Wallet size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Today's Expenses</span>
            </div>
            <div className="text-[24px] sm:text-[26px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              Rs. {(summary.todayTotal || 0).toLocaleString()}
            </div>
            <div className="text-xs font-normal text-slate-500">
              {new Date().toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" })}
            </div>
          </div>

          {/* All Time Recorded Total */}
          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <Receipt size={15} className="text-slate-500 stroke-[1.75]" />
              <span>Total Overall</span>
            </div>
            <div className="text-[24px] sm:text-[26px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              Rs. {(summary.totalOverall || 0).toLocaleString()}
            </div>
            <div className="text-xs font-semibold text-emerald-600">
              Across {pagination.total || 0} recorded vouchers
            </div>
          </div>
        </div>
      </div>

      {/* ── Filters & Search Toolbar ── */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs space-y-3">
        {/* Preset Date Range Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-100 text-xs">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mr-1">
            Period:
          </span>
          {[
            { id: "today", label: "Today" },
            { id: "this_week", label: "This Week" },
            { id: "this_month", label: "This Month" },
            { id: "last_month", label: "Last Month" },
            { id: "all", label: "All Time" },
            { id: "custom", label: "Custom Range" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setPreset(item.id);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                preset === item.id
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Custom Date Inputs if selected */}
        {preset === "custom" && (
          <div className="flex flex-wrap items-center gap-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200">
            <span className="text-xs font-medium text-slate-600">From:</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-md outline-none"
            />
            <span className="text-xs font-medium text-slate-600">To:</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-md outline-none"
            />
            <button
              onClick={() => {
                setPagination((prev) => ({ ...prev, page: 1 }));
                fetchExpenses();
              }}
              className="px-3 py-1 bg-slate-900 text-white text-xs font-bold rounded-md hover:bg-slate-800 transition cursor-pointer"
            >
              Apply Dates
            </button>
          </div>
        )}

        {/* Search & Dropdowns Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          {/* Search Box */}
          <form onSubmit={handleSearchSubmit} className="sm:col-span-5 relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search title, vendor, voucher #..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50/50 hover:bg-white focus:bg-white outline-none focus:ring-1 focus:ring-slate-900 transition"
            />
          </form>

          {/* Category Dropdown */}
          <div className="sm:col-span-4">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white outline-none focus:ring-1 focus:ring-slate-900 cursor-pointer font-medium text-slate-700"
            >
              <option value="all">All Categories</option>
              {Object.entries(CATEGORY_CONFIG).map(([key, cfg]) => (
                <option key={key} value={key}>
                  {cfg.label}
                </option>
              ))}
            </select>
          </div>

          {/* Payment Method Dropdown */}
          <div className="sm:col-span-3">
            <select
              value={paymentFilter}
              onChange={(e) => {
                setPaymentFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white outline-none focus:ring-1 focus:ring-slate-900 cursor-pointer font-medium text-slate-700"
            >
              <option value="all">All Methods</option>
              {PAYMENT_METHODS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ── Main Data View ── */}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center animate-pulse space-y-3">
          <div className="h-4 bg-slate-200 rounded w-1/4 mx-auto" />
          <div className="h-32 bg-slate-100 rounded-lg" />
        </div>
      ) : expenses.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 p-12 text-center">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <Wallet size={24} />
          </div>
          <h3 className="text-sm font-bold text-slate-800">No Expenses Found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            No expense records matched your selected filters. Click "Record Expense" to record a new school payment.
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <button
              onClick={resetFilters}
              className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
            >
              Clear Filters
            </button>
            <button
              onClick={openAddModal}
              className="px-3.5 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition"
            >
              Record First Expense
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* ── Desktop Table View ── */}
          <div className="hidden lg:block bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50/80 text-slate-500 font-bold border-b border-slate-200/80">
                    <th className="py-3 px-3.5">Voucher #</th>
                    <th className="py-3 px-3">Title & Purpose</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Paid To (Vendor)</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Method</th>
                    <th className="py-3 px-3 text-right">Amount</th>
                    <th className="py-3 px-3.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {expenses.map((item) => {
                    const catCfg = CATEGORY_CONFIG[item.category] || CATEGORY_CONFIG.miscellaneous;
                    return (
                      <tr key={item._id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-3.5 font-mono text-[11px] font-bold text-slate-700 whitespace-nowrap">
                          {item.voucherNumber || "—"}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">{item.title}</div>
                          {item.notes && (
                            <div className="text-[10px] text-slate-400 line-clamp-1 max-w-[220px]">
                              {item.notes}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${catCfg.badgeCls}`}
                          >
                            {catCfg.icon}
                            {catCfg.label}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-700">
                          {item.paidTo || <span className="text-slate-300">Unspecified</span>}
                        </td>
                        <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                          {new Date(item.date).toLocaleDateString("en-US", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="py-3 px-3 text-slate-600 capitalize whitespace-nowrap">
                          {item.paymentMethod?.replace("_", " ") || "Cash"}
                        </td>
                        <td className="py-3 px-3 text-right font-extrabold text-slate-900 whitespace-nowrap">
                          Rs. {item.amount?.toLocaleString()}
                        </td>
                        <td className="py-3 px-3.5 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => openViewModal(item)}
                              title="View Expense Details"
                              className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition cursor-pointer"
                            >
                              <Eye size={14} />
                            </button>
                            <button
                              onClick={() => handleViewVoucher(item)}
                              title="Print Official Voucher"
                              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md transition cursor-pointer"
                            >
                              <Printer size={14} />
                            </button>
                            <button
                              onClick={() => openEditModal(item)}
                              title="Edit Expense"
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition cursor-pointer"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => {
                                setExpenseToDelete(item);
                                setDeleteConfirmOpen(true);
                              }}
                              title="Delete Expense"
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── Mobile Responsive Card View (Phones & Tablets) ── */}
          <div className="lg:hidden space-y-2.5">
            {expenses.map((item) => {
              const catCfg = CATEGORY_CONFIG[item.category] || CATEGORY_CONFIG.miscellaneous;
              return (
                <div
                  key={item._id}
                  className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-2xs space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                        {item.voucherNumber || "EXP"}
                      </span>
                      <h4 className="text-xs font-bold text-slate-900 mt-1">{item.title}</h4>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-extrabold text-slate-900">
                        Rs. {item.amount?.toLocaleString()}
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {new Date(item.date).toLocaleDateString("en-US", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${catCfg.badgeCls}`}
                    >
                      {catCfg.icon}
                      {catCfg.label}
                    </span>
                    {item.paidTo && (
                      <span className="text-[10px] text-slate-500 bg-slate-50 border border-slate-200/60 px-2 py-0.5 rounded-full">
                        Vendor: <strong>{item.paidTo}</strong>
                      </span>
                    )}
                    <span className="text-[10px] text-slate-400 bg-slate-50 border border-slate-200/60 px-1.5 py-0.5 rounded-full capitalize">
                      {item.paymentMethod?.replace("_", " ")}
                    </span>
                  </div>

                  {item.notes && (
                    <p className="text-[11px] text-slate-500 bg-slate-50/60 p-2 rounded-lg border border-slate-100">
                      {item.notes}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <button
                      onClick={() => openViewModal(item)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                    >
                      <Eye size={13} /> View Details
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleViewVoucher(item)}
                        title="Print Voucher"
                        className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-md transition cursor-pointer"
                      >
                        <Printer size={13} />
                      </button>
                      <button
                        onClick={() => openEditModal(item)}
                        title="Edit Expense"
                        className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md transition cursor-pointer"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => {
                          setExpenseToDelete(item);
                          setDeleteConfirmOpen(true);
                        }}
                        title="Delete Expense"
                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-md transition cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── Pagination ── */}
          {pagination.totalPages > 1 && (
            <div className="bg-white rounded-xl border border-slate-200/80 p-3 flex items-center justify-between text-xs text-slate-600">
              <div>
                Showing Page <strong>{pagination.page}</strong> of{" "}
                <strong>{pagination.totalPages}</strong> ({pagination.total} records)
              </div>
              <div className="flex items-center gap-1">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
                  className="p-1.5 rounded border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
                  className="p-1.5 rounded border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Add / Edit Expense Modal Popup ── */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div
            className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-h-[90vh] flex flex-col overflow-hidden animate-scaleIn mx-auto"
            style={{ maxWidth: "560px", width: "100%" }}
          >
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200">
                  <Wallet size={16} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                    {editingExpense ? "Edit School Expense" : "Record New School Expense"}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {editingExpense ? `Updating Voucher: ${editingExpense.voucherNumber}` : "Enter expenditure details to update financial accounts"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 rounded-lg transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form id="expense-popup-form" onSubmit={handleSaveExpense} className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Expense Title / Purpose <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Monthly Electricity Bill (WAPDA/IESCO)"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-slate-900 transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Expense Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-slate-900 cursor-pointer bg-white"
                  >
                    {Object.entries(CATEGORY_CONFIG).map(([key, cfg]) => (
                      <option key={key} value={key}>
                        {cfg.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Amount (PKR) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      Rs.
                    </span>
                    <input
                      type="number"
                      required
                      min="1"
                      step="any"
                      placeholder="0.00"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-slate-900 font-bold text-slate-900 transition"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Expense Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Method <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.paymentMethod}
                    onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-slate-900 cursor-pointer bg-white"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Paid To / Vendor / Receiver
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Al-Madina Printers, Mr. Bilal"
                    value={formData.paidTo}
                    onChange={(e) => setFormData({ ...formData, paidTo: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Voucher / Receipt # (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Auto-generated if left blank"
                    value={formData.voucherNumber}
                    onChange={(e) => setFormData({ ...formData, voucherNumber: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-slate-900 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description / Remarks / Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Additional remarks, cheque number, or reference info..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>
            </form>

            <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/80 flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="expense-popup-form"
                disabled={formSubmitting}
                className="px-5 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg shadow-2xs transition cursor-pointer flex items-center gap-1.5"
              >
                {formSubmitting ? "Saving..." : editingExpense ? "Update Expense" : "Save Expense Voucher"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── View Expense Details Popup ── */}
      {viewModalOpen && selectedExpense && (
        <div
          className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewModalOpen(false);
          }}
        >
          <div
            className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-h-[90vh] flex flex-col overflow-hidden animate-scaleIn mx-auto"
            style={{ maxWidth: "560px", width: "100%" }}
          >
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-200">
                  <FileText size={16} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                    Expense Details
                  </h3>
                  <span className="text-[11px] font-mono font-bold text-rose-600">
                    Voucher: {selectedExpense.voucherNumber || "EXP-0001"}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 rounded-lg transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              <div className="p-4 rounded-xl bg-white border border-slate-200 text-slate-900 flex items-center justify-between shadow-xs">
                <div>
                  <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                    Total Amount Paid
                  </p>
                  <p className="text-2xl font-black mt-0.5 tracking-tight text-slate-900">
                    Rs. {selectedExpense.amount?.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-emerald-700 font-mono mt-0.5">
                    {amountToWords(selectedExpense.amount)}
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
                      CATEGORY_CONFIG[selectedExpense.category]?.badgeCls || "bg-slate-800 text-white border-slate-700"
                    }`}
                  >
                    {CATEGORY_CONFIG[selectedExpense.category]?.icon}
                    {CATEGORY_CONFIG[selectedExpense.category]?.label || selectedExpense.category}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Title / Purpose</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{selectedExpense.title}</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Paid To / Vendor</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{selectedExpense.paidTo || "Unspecified"}</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Payment Date</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {new Date(selectedExpense.date).toLocaleDateString("en-US", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Payment Method</p>
                  <p className="font-semibold text-slate-900 mt-0.5 capitalize">
                    {selectedExpense.paymentMethod?.replace("_", " ") || "Cash"}
                  </p>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Recorded By</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{selectedExpense.createdBy?.name || "Admin Officer"}</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Branch / Campus</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{selectedExpense.branch?.name || activeBranchName || "Main Campus"}</p>
                </div>
              </div>

              {selectedExpense.notes && (
                <div className="p-3 bg-amber-50/60 rounded-lg border border-amber-200/70">
                  <p className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Description / Notes</p>
                  <p className="text-xs text-amber-950 mt-1 whitespace-pre-wrap">{selectedExpense.notes}</p>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => {
                  const exp = selectedExpense;
                  setViewModalOpen(false);
                  handleViewVoucher(exp);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition cursor-pointer shadow-2xs"
              >
                <Printer size={13} /> Printable Paper Voucher
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const exp = selectedExpense;
                    setViewModalOpen(false);
                    openEditModal(exp);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer flex items-center gap-1"
                >
                  <Edit2 size={13} /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setViewModalOpen(false)}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition cursor-pointer shadow-2xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Official Printable Voucher Modal Popup ── */}
      {voucherModalOpen && activeVoucher && (
        <div
          className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) setVoucherModalOpen(false);
          }}
        >
          <div
            className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-h-[92vh] flex flex-col overflow-hidden animate-scaleIn mx-auto"
            style={{ maxWidth: "720px", width: "100%" }}
          >
            {/* Top Toolbar */}
            <div className="p-3 sm:p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Receipt size={14} className="text-rose-600" /> Official Expense Payment Voucher
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition shadow-2xs cursor-pointer"
                >
                  <Printer size={13} /> Print Voucher
                </button>
                <button
                  type="button"
                  onClick={() => setVoucherModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 rounded-lg transition cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Scrollable Printable Voucher Paper */}
            <div className="overflow-y-auto flex-1 p-4 sm:p-6 bg-slate-100/50">
              <div id="expense-voucher-print" className="p-6 sm:p-8 bg-white text-slate-800 space-y-6 rounded-xl border border-slate-200 shadow-sm">
              {/* Header */}
              <div className="flex items-start justify-between border-b-2 border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-900 text-white font-bold text-sm flex items-center justify-center shrink-0 border border-slate-800">
                    {schoolLogo ? (
                      <img src={schoolLogo} alt="Logo" className="w-full h-full object-cover rounded-xl" />
                    ) : (
                      "PB"
                    )}
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900 uppercase">
                      {schoolName || "School Administration"}
                    </h2>
                    <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest">
                      Official Expense Payment Voucher
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs font-bold uppercase text-slate-400">Voucher No.</div>
                  <div className="text-sm sm:text-base font-mono font-extrabold text-rose-600">
                    {activeVoucher.voucherNumber || "EXP-0001"}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Date: {new Date(activeVoucher.date).toLocaleDateString()}
                  </div>
                </div>
              </div>

              {/* Voucher Details Table */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-xs">
                  <tbody>
                    <tr className="border-b border-slate-100 bg-slate-50/50">
                      <td className="py-2.5 px-4 font-bold text-slate-500 w-1/3">Paid To / Recipient:</td>
                      <td className="py-2.5 px-4 font-extrabold text-slate-900">
                        {activeVoucher.paidTo || "Cash Purchase / General"}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="py-2.5 px-4 font-bold text-slate-500">Expense Head / Category:</td>
                      <td className="py-2.5 px-4 font-semibold text-slate-800">
                        {CATEGORY_CONFIG[activeVoucher.category]?.label || activeVoucher.category}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-100 bg-slate-50/50">
                      <td className="py-2.5 px-4 font-bold text-slate-500">Particulars / Purpose:</td>
                      <td className="py-2.5 px-4 font-medium text-slate-800">
                        {activeVoucher.title}
                        {activeVoucher.notes && (
                          <span className="block text-[11px] text-slate-500 mt-0.5 italic">
                            ({activeVoucher.notes})
                          </span>
                        )}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="py-2.5 px-4 font-bold text-slate-500">Mode of Payment:</td>
                      <td className="py-2.5 px-4 font-semibold text-slate-800 capitalize">
                        {activeVoucher.paymentMethod?.replace("_", " ")}
                      </td>
                    </tr>
                    <tr className="bg-rose-50/60">
                      <td className="py-3 px-4 font-black text-slate-900 text-sm">Total Paid Amount:</td>
                      <td className="py-3 px-4 font-black text-rose-600 text-base">
                        Rs. {activeVoucher.amount?.toLocaleString()} /-
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Amount in words */}
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                <span className="font-bold text-slate-500">Amount in Words: </span>
                <span className="font-bold text-slate-900 italic">
                  {amountToWords(activeVoucher.amount)}
                </span>
              </div>

              {/* Signature Blocks */}
              <div className="grid grid-cols-3 gap-6 pt-12 text-center text-xs">
                <div>
                  <div className="border-t border-slate-400 pt-1.5 font-bold text-slate-700">
                    Prepared By
                  </div>
                  <div className="text-[10px] text-slate-400">Accountant / Clerk</div>
                </div>
                <div>
                  <div className="border-t border-slate-400 pt-1.5 font-bold text-slate-700">
                    Checked & Verified
                  </div>
                  <div className="text-[10px] text-slate-400">Admin Officer</div>
                </div>
                <div>
                  <div className="border-t border-slate-400 pt-1.5 font-bold text-slate-700">
                    Approved By
                  </div>
                  <div className="text-[10px] text-slate-400">Principal / Director</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* ── Delete Confirmation Modal Popup ── */}
      {deleteConfirmOpen && expenseToDelete && (
        <div
          className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteConfirmOpen(false);
          }}
        >
          <div
            className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full p-6 text-center space-y-4 animate-scaleIn mx-auto"
            style={{ maxWidth: "420px", width: "100%" }}
          >
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-100">
              <AlertCircle size={24} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Delete Expense Record?</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Are you sure you want to delete <strong>&ldquo;{expenseToDelete.title}&rdquo;</strong> of Rs.{" "}
                <span className="font-extrabold text-slate-800">{expenseToDelete.amount?.toLocaleString()}</span>? This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteExpense}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition shadow-2xs cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 size={13} /> Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Animations & Print Styles ── */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.15s ease-out forwards;
        }
        .animate-scaleIn {
          animation: scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @media print {
          body * {
            visibility: hidden;
          }
          #expense-voucher-print, #expense-voucher-print * {
            visibility: visible;
          }
          #expense-voucher-print {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 24px;
            box-shadow: none;
            border: none;
          }
        }
      `}</style>
    </div>
  );
}
