import { useState, useEffect } from "react";
import {
  PieChart,
  TrendingDown,
  Calendar,
  Building2,
  DollarSign,
  Receipt,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import { getExpenseStats } from "../../Api/Expense_Api.js";
import { CATEGORY_CONFIG } from "./ExpenseList.jsx";

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export default function ExpenseAnalytics() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const res = await getExpenseStats();
        if (res.success) {
          setStats(res);
        }
      } catch (err) {
        console.error(err);
        toast.error("Failed to load expense analytics");
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const categoryDistribution = stats?.categoryDistribution || [];
  const monthlyTrends = stats?.monthlyTrends || [];

  const totalAllCategories = categoryDistribution.reduce((acc, c) => acc + (c.total || 0), 0);
  const maxMonthTotal = Math.max(...monthlyTrends.map((m) => m.total || 0), 1);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-28 bg-slate-200 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-64 bg-slate-200 rounded-xl" />
          <div className="h-64 bg-slate-200 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-12">
      {/* ── Banner ── */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-200">
            <PieChart size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              Expense Insights & Cost Distribution
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Visualize spending trends, operational cost proportions, and category breakdowns.
            </p>
          </div>
        </div>
      </div>

      {/* ── Two Column Layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Category Breakdown */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                <TrendingDown size={14} />
              </div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Category Cost Breakdown
              </h3>
            </div>
            <span className="text-xs font-extrabold text-slate-900">
              Total: Rs. {totalAllCategories.toLocaleString()}
            </span>
          </div>

          {categoryDistribution.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No expenses recorded yet.</p>
          ) : (
            <div className="space-y-3.5">
              {categoryDistribution.map((item) => {
                const cfg = CATEGORY_CONFIG[item._id] || CATEGORY_CONFIG.miscellaneous;
                const percentage = totalAllCategories > 0 ? ((item.total / totalAllCategories) * 100).toFixed(1) : 0;

                return (
                  <div key={item._id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 font-bold text-slate-800">
                        <span className="p-1 rounded bg-slate-100 text-slate-600">{cfg.icon}</span>
                        <span>{cfg.label}</span>
                        <span className="text-[10px] text-slate-400 font-normal">({item.count} items)</span>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-slate-900">Rs. {item.total?.toLocaleString()}</span>
                        <span className="text-[10px] text-slate-400 font-semibold ml-1.5">({percentage}%)</span>
                      </div>
                    </div>
                    {/* Visual Progress Bar */}
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-slate-900 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: 6-Month Expenditure Timeline */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Calendar size={14} />
              </div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Monthly Spending Trend
              </h3>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">Last 6 Months</span>
          </div>

          {monthlyTrends.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No trend data available.</p>
          ) : (
            <div className="space-y-3">
              {monthlyTrends.map((m, idx) => {
                const monthLabel = `${MONTH_NAMES[(m._id?.month || 1) - 1]} ${m._id?.year}`;
                const barWidth = Math.max(5, Math.round((m.total / maxMonthTotal) * 100));

                return (
                  <div key={idx} className="p-3 rounded-lg border border-slate-100 bg-slate-50/50 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">{monthLabel}</span>
                      <span className="font-extrabold text-slate-900">Rs. {m.total?.toLocaleString()}</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-rose-500 rounded-full transition-all duration-500"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                    <div className="text-[10px] text-slate-400 text-right">
                      {m.count} voucher{m.count !== 1 ? "s" : ""}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
