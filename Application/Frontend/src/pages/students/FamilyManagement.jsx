import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Users,
  Link2,
  Unlink,
  Sparkles,
  Printer,
  DollarSign,
  Plus,
  Search,
  X,
  CheckCircle2,
  Loader2,
  Phone,
  Receipt,
  CreditCard,
} from "lucide-react";
import {
  getFamilies,
  linkFamily,
  unlinkStudent,
  autoLinkMatches,
  generateFamilyFees,
  getFamilyChallan,
  collectFamilyFees,
} from "../../Api/Family_Api.js";
import { useAuth } from "../auth/useAuth.js";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

const MONTHS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];

const resolveAsset = (val) => {
  if (!val) return "";
  if (val.startsWith("http://") || val.startsWith("https://")) return val;
  return `${API_BASE}${val.startsWith("/") ? "" : "/"}${val}`;
};

const printCombinedFamilyChallan = (challan, branding) => {
  const {
    schoolName,
    schoolLogo,
    schoolAddress,
    schoolPhone,
    schoolStamp,
    schoolBrandColor,
  } = branding;
  const brand = schoolBrandColor || "#1a446c";
  const logoUrl = resolveAsset(schoolLogo);
  const stampUrl = resolveAsset(schoolStamp);
  const issueDate = new Date().toLocaleDateString("en-PK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const copies = ["Bank Copy", "School Copy", "Parent Copy"];

  const rowsHtml = challan.items
    .map((item) => {
      const s = item.student || {};
      const mLabel = item.month ? MONTHS[item.month - 1]?.label?.slice(0, 3) : "";
      const period = mLabel ? `${mLabel} ${item.year}` : `${item.year}`;
      return `
        <tr>
          <td>
            <strong>${s.firstName || ""} ${s.lastName || ""}</strong>
            <div class="sub">${s.currentClass?.name || "—"} ${s.rollNumber ? `· #${s.rollNumber}` : ""}</div>
          </td>
          <td style="text-transform:capitalize;">${item.feeType} <div class="sub">${period}</div></td>
          <td class="num">Rs ${Number(item.amount || 0).toLocaleString()}</td>
          <td class="num disc">${item.discount > 0 ? `-Rs ${Number(item.discount).toLocaleString()}` : "—"}</td>
          <td class="num"><strong>Rs ${Number(item.balance || 0).toLocaleString()}</strong></td>
        </tr>
      `;
    })
    .join("");

  const copyCard = (copyLabel) => `
    <div class="challan-copy">
      <div class="copy-banner" style="background:${brand};">
        <div class="header-left">
          ${
            logoUrl
              ? `<img src="${logoUrl}" class="logo" alt="Logo" />`
              : `<div class="logo-fallback">${(schoolName || "S")[0].toUpperCase()}</div>`
          }
          <div>
            <div class="school-name">${schoolName || "EasySMS School"}</div>
            ${schoolAddress ? `<div class="school-meta">${schoolAddress}</div>` : ""}
            ${schoolPhone ? `<div class="school-meta">${schoolPhone}</div>` : ""}
          </div>
        </div>
        <div class="copy-tag">${copyLabel}</div>
      </div>

      <div class="meta-grid">
        <div><span>Family Code:</span> <strong>${challan.familyCode}</strong></div>
        <div><span>Issue Date:</span> <strong>${issueDate}</strong></div>
        <div><span>Guardian:</span> <strong>${challan.guardian?.name || "—"}</strong></div>
        <div><span>Phone:</span> <strong>${challan.guardian?.phone || "—"}</strong></div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Student</th>
            <th>Fee / Period</th>
            <th class="num">Fee</th>
            <th class="num">Sibling Disc.</th>
            <th class="num">Payable</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>

      <div class="totals">
        <div class="t-row"><span>Gross Fee:</span><span>Rs ${Number(challan.summary.grossAmount).toLocaleString()}</span></div>
        <div class="t-row disc"><span>Total Sibling Discount:</span><span>-Rs ${Number(challan.summary.totalDiscount).toLocaleString()}</span></div>
        ${challan.summary.totalFine > 0 ? `<div class="t-row"><span>Fine:</span><span>Rs ${Number(challan.summary.totalFine).toLocaleString()}</span></div>` : ""}
        ${challan.summary.totalPaid > 0 ? `<div class="t-row"><span>Already Paid:</span><span>Rs ${Number(challan.summary.totalPaid).toLocaleString()}</span></div>` : ""}
        <div class="t-row grand" style="color:${brand};">
          <span>Net Combined Payable:</span>
          <span>Rs ${Number(challan.summary.netPayable).toLocaleString()}</span>
        </div>
      </div>

      <div class="sig-row">
        <div>
          <div class="sig-line"></div>
          <div class="sig-label">Cashier / Bank Stamp</div>
        </div>
        <div style="text-align:center;">
          ${stampUrl ? `<img src="${stampUrl}" class="stamp" alt="Principal Stamp" />` : `<div class="sig-line"></div>`}
          <div class="sig-label">Principal / Accounts</div>
        </div>
      </div>
    </div>
  `;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Combined Family Challan - ${challan.familyCode}</title>
        <style>
          @page { size: A4 landscape; margin: 8mm; }
          * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
          body { margin: 0; color: #0f172a; background: #fff; }
          .sheet { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
          .challan-copy { border: 1.5px solid #cbd5e1; border-radius: 8px; overflow: hidden; display: flex; flex-direction: column; justify-content: space-between; min-height: 185mm; }
          .copy-banner { color: #fff; padding: 10px; display: flex; justify-content: space-between; align-items: flex-start; gap: 6px; }
          .header-left { display: flex; align-items: center; gap: 8px; }
          .logo { width: 32px; height: 32px; object-fit: contain; background: #fff; border-radius: 6px; padding: 2px; }
          .logo-fallback { width: 32px; height: 32px; border-radius: 6px; background: rgba(255,255,255,0.2); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 14px; }
          .school-name { font-weight: 700; font-size: 11px; line-height: 1.2; }
          .school-meta { font-size: 8.5px; opacity: 0.85; margin-top: 1px; }
          .copy-tag { background: rgba(255,255,255,0.2); border: 1px solid rgba(255,255,255,0.35); padding: 2px 6px; border-radius: 4px; font-size: 8.5px; font-weight: 700; white-space: nowrap; }
          .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 8px; padding: 8px 10px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; font-size: 9.5px; }
          .meta-grid span { color: #64748b; }
          table { width: 100%; border-collapse: collapse; font-size: 9.5px; }
          th { text-align: left; background: #f1f5f9; padding: 5px 6px; font-size: 8.5px; text-transform: uppercase; color: #475569; border-bottom: 1px solid #cbd5e1; }
          td { padding: 5px 6px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
          .sub { font-size: 8px; color: #64748b; }
          .num { text-align: right; white-space: nowrap; }
          .disc { color: #059669; }
          .totals { padding: 8px 10px; background: #f8fafc; border-top: 1px solid #cbd5e1; margin-top: auto; }
          .t-row { display: flex; justify-content: space-between; font-size: 9.5px; padding: 2px 0; }
          .t-row.grand { font-size: 11.5px; font-weight: 800; border-top: 1px dashed #94a3b8; margin-top: 4px; padding-top: 5px; }
          .sig-row { display: flex; justify-content: space-between; align-items: flex-end; padding: 14px 10px 10px; }
          .sig-line { width: 95px; border-bottom: 1px solid #64748b; margin-bottom: 3px; }
          .stamp { height: 34px; object-fit: contain; display: block; margin: 0 auto 2px; }
          .sig-label { font-size: 8px; color: #64748b; font-weight: 600; text-transform: uppercase; }
        </style>
      </head>
      <body>
        <div class="sheet">
          ${copies.map(copyCard).join("")}
        </div>
      </body>
    </html>
  `;

  const w = window.open("", "_blank");
  if (!w) {
    toast.error("Please allow popups to print the combined family challan");
    return;
  }
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => {
    w.print();
  }, 350);
};

export default function FamilyManagement() {
  const [searchParams] = useSearchParams();
  const branding = useAuth();

  const [loading, setLoading] = useState(true);
  const [families, setFamilies] = useState([]);
  const [suggestedGroups, setSuggestedGroups] = useState([]);
  const [defaultDiscount, setDefaultDiscount] = useState(10);
  const [search, setSearch] = useState(searchParams.get("family") || "");

  // Manual Link Modal
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [allStudents, setAllStudents] = useState([]);
  const [studentPickerQuery, setStudentPickerQuery] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [customFamilyCode, setCustomFamilyCode] = useState("");
  const [linkDiscountPct, setLinkDiscountPct] = useState(10);
  const [linking, setLinking] = useState(false);

  // Generate Monthly Fees Modal
  const [feeGenFamily, setFeeGenFamily] = useState(null);
  const [genForm, setGenForm] = useState({
    feeType: "tuition",
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    dueDate: new Date(Date.now() + 10 * 86400000).toISOString().split("T")[0],
    defaultAmount: 5000,
    discountPercent: 10,
    customAmounts: {},
  });
  const [generating, setGenerating] = useState(false);

  // Combined Challan & Collect Modal
  const [challanModal, setChallanModal] = useState(null);
  const [challanLoading, setChallanLoading] = useState(false);
  const [selectedFeeIds, setSelectedFeeIds] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [collecting, setCollecting] = useState(false);

  const [autoLinking, setAutoLinking] = useState(false);

  const loadFamilies = async () => {
    setLoading(true);
    try {
      const data = await getFamilies();
      setFamilies(data.families || []);
      setSuggestedGroups(data.suggestedGroups || []);
      const pct = data.defaultSiblingDiscountPercent ?? 10;
      setDefaultDiscount(pct);
      setLinkDiscountPct(pct);
    } catch (err) {
      toast.error(err.message || "Failed to load families");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFamilies();
    window.addEventListener("branch-changed", loadFamilies);
    return () => window.removeEventListener("branch-changed", loadFamilies);
  }, []);

  const openLinkModal = async (presetFamilyCode = "") => {
    setCustomFamilyCode(presetFamilyCode);
    setSelectedStudentIds([]);
    setStudentPickerQuery("");
    setLinkDiscountPct(defaultDiscount);
    setLinkModalOpen(true);
    try {
      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
      };
      const activeBranch = localStorage.getItem("activeBranch");
      const activeSection = localStorage.getItem("activeSection");
      if (activeBranch) headers["x-branch-id"] = activeBranch;
      if (activeSection && activeSection !== "all") headers["x-section"] = activeSection;

      const res = await fetch(`${API_BASE}/api/students`, { headers });
      const data = await res.json();
      setAllStudents(data.data || []);
    } catch {
      toast.error("Could not load students list");
    }
  };

  const handleManualLink = async (e) => {
    e.preventDefault();
    if (!customFamilyCode && selectedStudentIds.length < 2) {
      toast.error("Select at least 2 students to form a family group");
      return;
    }
    if (selectedStudentIds.length === 0) {
      toast.error("Please select at least 1 student");
      return;
    }
    setLinking(true);
    try {
      const res = await linkFamily({
        studentIds: selectedStudentIds,
        familyCode: customFamilyCode || undefined,
        discountPercent: Number(linkDiscountPct),
      });
      toast.success(res.message || "Family linked!");
      setLinkModalOpen(false);
      await loadFamilies();
    } catch (err) {
      toast.error(err.message || "Failed to link students");
    } finally {
      setLinking(false);
    }
  };

  const handleLinkSuggested = async (group) => {
    try {
      const res = await linkFamily({
        studentIds: group.students.map((s) => s._id),
        discountPercent: defaultDiscount,
      });
      toast.success(res.message || "Siblings linked!");
      await loadFamilies();
    } catch (err) {
      toast.error(err.message || "Failed to link siblings");
    }
  };

  const handleAutoLinkAll = async () => {
    setAutoLinking(true);
    try {
      const res = await autoLinkMatches(defaultDiscount);
      toast.success(res.message || "Auto-linking complete!");
      await loadFamilies();
    } catch (err) {
      toast.error(err.message || "Auto-link failed");
    } finally {
      setAutoLinking(false);
    }
  };

  const handleUnlink = async (studentId, studentName) => {
    if (!window.confirm(`Remove ${studentName} from this family group?`)) return;
    try {
      await unlinkStudent(studentId);
      toast.success(`${studentName} unlinked`);
      await loadFamilies();
    } catch (err) {
      toast.error(err.message || "Failed to unlink");
    }
  };

  const openFeeGenModal = (family) => {
    const customAmounts = {};
    family.students.forEach((s) => {
      customAmounts[s._id] = 5000;
    });
    setGenForm({
      feeType: "tuition",
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear(),
      dueDate: new Date(Date.now() + 10 * 86400000).toISOString().split("T")[0],
      defaultAmount: 5000,
      discountPercent: defaultDiscount,
      customAmounts,
    });
    setFeeGenFamily(family);
  };

  const handleGenerateFamilyFees = async (e) => {
    e.preventDefault();
    if (!feeGenFamily) return;
    setGenerating(true);
    try {
      const res = await generateFamilyFees(feeGenFamily.familyCode, {
        feeType: genForm.feeType,
        month: Number(genForm.month),
        year: Number(genForm.year),
        dueDate: genForm.dueDate,
        defaultAmount: Number(genForm.defaultAmount),
        customAmounts: genForm.customAmounts,
        discountPercent: Number(genForm.discountPercent),
      });
      toast.success(res.message || "Family fees generated!");
      setFeeGenFamily(null);
      await loadFamilies();
    } catch (err) {
      toast.error(err.message || "Failed to generate fees");
    } finally {
      setGenerating(false);
    }
  };

  const openChallanModal = async (familyCode) => {
    setChallanLoading(true);
    setChallanModal({ familyCode });
    setSelectedFeeIds([]);
    try {
      const data = await getFamilyChallan(familyCode);
      setChallanModal(data);
      setSelectedFeeIds((data.items || []).map((i) => i._id));
    } catch (err) {
      toast.error(err.message || "Could not load family challan");
      setChallanModal(null);
    } finally {
      setChallanLoading(false);
    }
  };

  const handleCollectCombined = async () => {
    if (!challanModal?.familyCode || selectedFeeIds.length === 0) return;
    setCollecting(true);
    try {
      const res = await collectFamilyFees(challanModal.familyCode, {
        feeIds: selectedFeeIds,
        paymentMethod,
      });
      toast.success(res.message || "Combined family fees collected!");
      setChallanModal(null);
      await loadFamilies();
    } catch (err) {
      toast.error(err.message || "Collection failed");
    } finally {
      setCollecting(false);
    }
  };

  const filteredFamilies = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return families;
    return families.filter(
      (f) =>
        f.familyCode.toLowerCase().includes(q) ||
        f.guardianName.toLowerCase().includes(q) ||
        f.guardianPhone.toLowerCase().includes(q) ||
        f.students.some(
          (s) =>
            `${s.firstName} ${s.lastName}`.toLowerCase().includes(q) ||
            String(s.rollNumber || "").toLowerCase().includes(q)
        )
    );
  }, [families, search]);

  const totalLinkedSiblings = families.reduce((sum, f) => sum + f.students.length, 0);
  const totalFamilyPending = families.reduce((sum, f) => sum + (f.totalPending || 0), 0);

  const pickerStudents = useMemo(() => {
    const q = studentPickerQuery.trim().toLowerCase();
    return allStudents
      .filter((s) => {
        if (!q) return true;
        return (
          `${s.firstName} ${s.lastName}`.toLowerCase().includes(q) ||
          String(s.rollNumber || "").toLowerCase().includes(q) ||
          String(s.guardian?.name || "").toLowerCase().includes(q) ||
          String(s.guardian?.phone || "").toLowerCase().includes(q)
        );
      })
      .slice(0, 40);
  }, [allStudents, studentPickerQuery]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-slate-400 mb-0.5">Dashboard / Students / Families</p>
          <h1 className="text-xl font-bold text-slate-900">
            Family & Sibling Linking
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Group siblings under one household for automatic sibling fee discounts and combined family challans.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {suggestedGroups.length > 0 && (
            <button
              onClick={handleAutoLinkAll}
              disabled={autoLinking}
              className="px-3.5 py-2 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
            >
              {autoLinking ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              Auto-Link {suggestedGroups.length} Match{suggestedGroups.length > 1 ? "es" : ""}
            </button>
          )}
          <button
            onClick={() => openLinkModal("")}
            className="px-4 py-2 rounded-lg bg-[#1a446c] hover:opacity-95 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer"
          >
            <Plus size={15} /> Link Siblings Manually
          </button>
        </div>
      </div>

      {/* Unified Modern 4-Column Stats Strip (Neutral Outline Slate Icons) */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <Users className="w-4 h-4 text-slate-500 stroke-[1.75]" />
              <span>Linked Families</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {families.length}
            </div>
            <div className="text-xs font-semibold text-emerald-600">
              {defaultDiscount}% default sibling off
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <Link2 className="w-4 h-4 text-slate-500 stroke-[1.75]" />
              <span>Linked Siblings</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {totalLinkedSiblings}
            </div>
            <div className="text-xs font-normal text-slate-500">
              Students in family groups
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <Sparkles className="w-4 h-4 text-slate-500 stroke-[1.75]" />
              <span>Suggested Matches</span>
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              {suggestedGroups.length}
            </div>
            <div
              className={`text-xs ${
                suggestedGroups.length > 0
                  ? "font-semibold text-blue-600"
                  : "font-normal text-slate-500"
              }`}
            >
              {suggestedGroups.length > 0
                ? "Same guardian phone/CNIC"
                : "All matches linked"}
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
              <DollarSign className="w-4 h-4 text-slate-500 stroke-[1.75]" />
              <span>Family Pending Dues</span>
            </div>
            <div className="text-[24px] sm:text-[26px] font-bold text-slate-900 leading-tight tracking-tight my-2">
              Rs {totalFamilyPending.toLocaleString()}
            </div>
            <div
              className={`text-xs font-semibold ${
                totalFamilyPending > 0 ? "text-amber-600" : "text-emerald-600"
              }`}
            >
              {totalFamilyPending > 0 ? "Combined unpaid balance" : "All families clear"}
            </div>
          </div>
        </div>
      </div>

      {/* Auto-Detected Sibling Suggestions */}
      {suggestedGroups.length > 0 && (
        <div className="bg-blue-50/60 border border-blue-200/80 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <Sparkles size={15} className="text-blue-600" />
                Auto-Detected Sibling Households ({suggestedGroups.length})
              </h2>
              <p className="text-xs text-slate-500">
                These students share the exact same Guardian Phone or CNIC in your database — link them in 1 click.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {suggestedGroups.map((g) => (
              <div
                key={g.matchKey}
                className="bg-white rounded-xl border border-blue-200/70 p-3.5 flex items-center justify-between gap-3 shadow-2xs"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-800">
                    {g.guardianName}{" "}
                    <span className="text-[11px] font-normal text-slate-500">
                      ({g.matchType}: {g.matchValue})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {g.students.map((s) => (
                      <span
                        key={s._id}
                        className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium"
                      >
                        {s.firstName} {s.lastName}
                        {s.currentClass?.name ? ` (${s.currentClass.name})` : ""}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => handleLinkSuggested(g)}
                  className="px-3 py-1.5 rounded-lg bg-[#1a446c] text-white text-xs font-semibold hover:opacity-90 shrink-0 cursor-pointer"
                >
                  Link Family
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-3 flex items-center gap-2.5">
        <Search size={16} className="text-slate-400 ml-1" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by family code (FAM-1001), guardian name, phone, or sibling name..."
          className="flex-1 text-sm text-slate-700 outline-none bg-transparent"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      {/* Linked Families Cards */}
      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      ) : filteredFamilies.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/90 p-10 text-center space-y-2">
          <Users className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700">No linked families yet</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Click "Link Siblings Manually" or use the Auto-Detected suggestions above to group brothers & sisters under one family account.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredFamilies.map((fam) => (
            <div
              key={fam.familyCode}
              className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden"
            >
              {/* Family Header */}
              <div className="px-4 py-3 bg-slate-50/70 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-2.5 py-1 rounded-lg bg-[#1a446c] text-white font-mono text-xs font-bold">
                    {fam.familyCode}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {fam.guardianName}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <Phone size={11} /> {fam.guardianPhone}
                      </span>
                      {fam.guardianCnic && <span>· CNIC: {fam.guardianCnic}</span>}
                    </div>
                  </div>
                </div>

                {/* Family Action Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => openLinkModal(fam.familyCode)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={13} /> Add Sibling
                  </button>
                  <button
                    onClick={() => openFeeGenModal(fam)}
                    className="px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-xs font-semibold text-indigo-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Receipt size={13} /> Generate Fees
                  </button>
                  <button
                    onClick={() => openChallanModal(fam.familyCode)}
                    className="px-3 py-1.5 rounded-lg bg-[#1a446c] hover:opacity-95 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer size={13} /> Combined Challan / Collect
                  </button>
                </div>
              </div>

              {/* Siblings Table */}
              <div className="divide-y divide-slate-100">
                {fam.students.map((s, idx) => (
                  <div
                    key={s._id}
                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/40"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-slate-800">
                            {s.firstName} {s.lastName}
                          </span>
                          {s.rollNumber && (
                            <span className="text-[11px] font-mono text-slate-500">
                              #{s.rollNumber}
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              idx === 0 || !s.siblingDiscountPercent
                                ? "bg-slate-100 text-slate-600"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                            }`}
                          >
                            {idx === 0
                              ? "1st Child · Full Fee"
                              : `${s.siblingDiscountPercent || defaultDiscount}% Sibling Discount`}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500">
                          {s.currentClass?.name || "Unassigned"}
                          {s.section ? ` (${s.section})` : ""}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-xs font-bold text-slate-900">
                          Rs {(s.feeStats?.totalPending || 0).toLocaleString()}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {s.feeStats?.pendingCount || 0} unpaid invoice(s)
                        </div>
                      </div>
                      <button
                        onClick={() => handleUnlink(s._id, `${s.firstName} ${s.lastName}`)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        title="Unlink from family"
                      >
                        <Unlink size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Family Totals Footer */}
              <div className="px-4 py-2.5 bg-slate-50/50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-4 text-slate-600">
                  <span>
                    Paid: <strong className="text-emerald-700">Rs {fam.totalPaid.toLocaleString()}</strong>
                  </span>
                  <span>
                    Sibling Discounts Saved:{" "}
                    <strong className="text-indigo-700">Rs {fam.totalDiscount.toLocaleString()}</strong>
                  </span>
                </div>
                <div>
                  Combined Pending:{" "}
                  <strong className={fam.totalPending > 0 ? "text-rose-600" : "text-emerald-600"}>
                    Rs {fam.totalPending.toLocaleString()}
                  </strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── MODAL 1: Link Siblings Manually ── */}
      {linkModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setLinkModalOpen(false)}
        >
          <form
            onSubmit={handleManualLink}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh]"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {customFamilyCode ? `Add Sibling to ${customFamilyCode}` : "Link Siblings into a Family"}
              </h3>
              <button
                type="button"
                onClick={() => setLinkModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-3 overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Family Code (optional)
                  </label>
                  <input
                    type="text"
                    value={customFamilyCode}
                    onChange={(e) => setCustomFamilyCode(e.target.value.toUpperCase())}
                    placeholder="Auto (e.g. FAM-1001)"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Sibling Discount (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={linkDiscountPct}
                    onChange={(e) => setLinkDiscountPct(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Search & Select Students ({selectedStudentIds.length} selected)
                </label>
                <input
                  type="text"
                  value={studentPickerQuery}
                  onChange={(e) => setStudentPickerQuery(e.target.value)}
                  placeholder="Type student name, roll no, or guardian phone..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-slate-300 mb-2"
                />
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-60 overflow-y-auto">
                  {pickerStudents.map((s) => {
                    const checked = selectedStudentIds.includes(s._id);
                    return (
                      <label
                        key={s._id}
                        className={`px-3 py-2 flex items-center justify-between gap-2 text-xs cursor-pointer ${
                          checked ? "bg-indigo-50/60" : "hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedStudentIds((prev) =>
                                prev.includes(s._id)
                                  ? prev.filter((id) => id !== s._id)
                                  : [...prev, s._id]
                              )
                            }
                            className="rounded border-slate-300"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-800 truncate">
                              {s.firstName} {s.lastName}{" "}
                              {s.rollNumber && <span className="text-slate-400">#{s.rollNumber}</span>}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {s.currentClass?.name || "Unassigned"} · Guardian: {s.guardian?.name || "—"} ({s.guardian?.phone || "—"})
                            </div>
                          </div>
                        </div>
                        {s.familyCode && (
                          <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded shrink-0">
                            {s.familyCode}
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLinkModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={linking}
                className="px-4 py-2 rounded-lg bg-[#1a446c] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
              >
                {linking && <Loader2 size={13} className="animate-spin" />}
                Save Family Link
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── MODAL 2: Generate Combined Family Fees with Auto Sibling Discount ── */}
      {feeGenFamily && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setFeeGenFamily(null)}
        >
          <form
            onSubmit={handleGenerateFamilyFees}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-xl overflow-hidden flex flex-col max-h-[88vh]"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Generate Family Fees — {feeGenFamily.familyCode}
                </h3>
                <p className="text-xs text-slate-500">
                  1st child pays full fee; 2nd+ siblings automatically receive the sibling discount.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFeeGenFamily(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Fee Type</label>
                  <select
                    value={genForm.feeType}
                    onChange={(e) => setGenForm({ ...genForm, feeType: e.target.value })}
                    className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="tuition">Tuition</option>
                    <option value="exam">Exam</option>
                    <option value="transport">Transport</option>
                    <option value="admission">Admission</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Month</label>
                  <select
                    value={genForm.month}
                    onChange={(e) => setGenForm({ ...genForm, month: Number(e.target.value) })}
                    className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    {MONTHS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Year</label>
                  <input
                    type="number"
                    value={genForm.year}
                    onChange={(e) => setGenForm({ ...genForm, year: Number(e.target.value) })}
                    className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={genForm.dueDate}
                    onChange={(e) => setGenForm({ ...genForm, dueDate: e.target.value })}
                    className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Default Fee per Child (PKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={genForm.defaultAmount}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      const nextCustom = {};
                      feeGenFamily.students.forEach((s) => {
                        nextCustom[s._id] = val;
                      });
                      setGenForm({ ...genForm, defaultAmount: val, customAmounts: nextCustom });
                    }}
                    className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Sibling Discount (% for 2nd+ child)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={genForm.discountPercent}
                    onChange={(e) =>
                      setGenForm({ ...genForm, discountPercent: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              {/* Per-child Breakdown Preview */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="text-left px-3 py-2">Sibling</th>
                      <th className="text-right px-3 py-2">Base Fee</th>
                      <th className="text-right px-3 py-2">Discount</th>
                      <th className="text-right px-3 py-2">Net Payable</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {feeGenFamily.students.map((s, idx) => {
                      const amt = Number(genForm.customAmounts[s._id] ?? genForm.defaultAmount) || 0;
                      const pct = idx === 0 ? 0 : Number(genForm.discountPercent) || 0;
                      const disc = Math.round((amt * pct) / 100);
                      const net = Math.max(0, amt - disc);
                      return (
                        <tr key={s._id}>
                          <td className="px-3 py-2">
                            <div className="font-semibold text-slate-800">
                              {s.firstName} {s.lastName}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {s.currentClass?.name || "—"} {idx === 0 ? "· Full Fee" : `· ${pct}% Off`}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-right">
                            <input
                              type="number"
                              min={0}
                              value={amt}
                              onChange={(e) =>
                                setGenForm({
                                  ...genForm,
                                  customAmounts: {
                                    ...genForm.customAmounts,
                                    [s._id]: Number(e.target.value),
                                  },
                                })
                              }
                              className="w-24 text-right px-2 py-1 border border-slate-200 rounded text-xs font-semibold"
                            />
                          </td>
                          <td className="px-3 py-2 text-right text-emerald-600 font-semibold">
                            {disc > 0 ? `-Rs ${disc.toLocaleString()}` : "—"}
                          </td>
                          <td className="px-3 py-2 text-right font-bold text-slate-900">
                            Rs {net.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFeeGenFamily(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={generating}
                className="px-4 py-2 rounded-lg bg-[#1a446c] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
              >
                {generating && <Loader2 size={13} className="animate-spin" />}
                Generate Invoices
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── MODAL 3: Combined Family Challan Preview, Print & Collect ── */}
      {challanModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setChallanModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[88vh]"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Combined Family Challan — {challanModal.familyCode}
                </h3>
                {challanModal.guardian && (
                  <p className="text-xs text-slate-500">
                    Guardian: {challanModal.guardian.name} · {challanModal.guardian.phone}
                  </p>
                )}
              </div>
              <button
                onClick={() => setChallanModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              {challanLoading ? (
                <div className="py-12 flex justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                </div>
              ) : !challanModal.items?.length ? (
                <div className="py-10 text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                  <p className="text-sm font-bold text-slate-800">All Fees Clear!</p>
                  <p className="text-xs text-slate-500">
                    No pending or overdue invoices found for {challanModal.familyCode}. Click "Generate Fees" to create new monthly challans.
                  </p>
                </div>
              ) : (
                <>
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                        <tr>
                          <th className="px-3 py-2 w-8">
                            <input
                              type="checkbox"
                              checked={selectedFeeIds.length === challanModal.items.length}
                              onChange={(e) =>
                                setSelectedFeeIds(
                                  e.target.checked ? challanModal.items.map((i) => i._id) : []
                                )
                              }
                            />
                          </th>
                          <th className="text-left px-3 py-2">Student</th>
                          <th className="text-left px-3 py-2">Fee / Period</th>
                          <th className="text-right px-3 py-2">Fee</th>
                          <th className="text-right px-3 py-2">Sibling Disc.</th>
                          <th className="text-right px-3 py-2">Payable</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {challanModal.items.map((item) => {
                          const s = item.student || {};
                          const checked = selectedFeeIds.includes(item._id);
                          return (
                            <tr key={item._id} className={checked ? "bg-slate-50/60" : ""}>
                              <td className="px-3 py-2">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setSelectedFeeIds((prev) =>
                                      prev.includes(item._id)
                                        ? prev.filter((id) => id !== item._id)
                                        : [...prev, item._id]
                                    )
                                  }
                                />
                              </td>
                              <td className="px-3 py-2">
                                <div className="font-semibold text-slate-800">
                                  {s.firstName} {s.lastName}
                                </div>
                                <div className="text-[10px] text-slate-400">
                                  {s.currentClass?.name || "—"} {s.rollNumber ? `· #${s.rollNumber}` : ""}
                                </div>
                              </td>
                              <td className="px-3 py-2 capitalize">
                                {item.feeType}{" "}
                                <span className="text-slate-400">
                                  ({item.month ? MONTHS[item.month - 1]?.label.slice(0, 3) : ""} {item.year})
                                </span>
                              </td>
                              <td className="px-3 py-2 text-right">
                                Rs {Number(item.amount || 0).toLocaleString()}
                              </td>
                              <td className="px-3 py-2 text-right text-emerald-600 font-semibold">
                                {item.discount > 0 ? `-Rs ${Number(item.discount).toLocaleString()}` : "—"}
                              </td>
                              <td className="px-3 py-2 text-right font-bold text-slate-900">
                                Rs {Number(item.balance || 0).toLocaleString()}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Summary Totals */}
                  <div className="bg-slate-50 rounded-xl border border-slate-200/80 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5 text-xs">
                      <div className="text-slate-500">
                        Gross Total: <strong>Rs {challanModal.summary.grossAmount.toLocaleString()}</strong>
                      </div>
                      <div className="text-emerald-700 font-semibold">
                        Sibling Discount Applied: -Rs {challanModal.summary.totalDiscount.toLocaleString()}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] uppercase font-bold text-slate-400">
                        Combined Net Payable
                      </div>
                      <div className="text-2xl font-bold text-slate-900">
                        Rs {challanModal.summary.netPayable.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {challanModal.items?.length > 0 && (
              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-slate-600">Method:</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="online">Online</option>
                    <option value="cheque">Cheque</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => printCombinedFamilyChallan(challanModal, branding)}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer size={14} /> Print 3-Copy Challan
                  </button>
                  <button
                    type="button"
                    disabled={collecting || selectedFeeIds.length === 0}
                    onClick={handleCollectCombined}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {collecting ? <Loader2 size={14} className="animate-spin" /> : <CreditCard size={14} />}
                    Collect Selected ({selectedFeeIds.length})
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
