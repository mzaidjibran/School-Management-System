import { Users } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

export const resolveMediaUrl = (val) => {
  if (!val) return null;
  if (val.startsWith("http://") || val.startsWith("https://")) return val;
  return `${API_BASE}${val.startsWith("/") ? "" : "/"}${val}`;
};

export const getInitialChildId = (searchParams, allowAll = false) => {
  const fromQuery = searchParams?.get("child");
  if (fromQuery && (allowAll || fromQuery !== "all")) return fromQuery;
  const fromSession = sessionStorage.getItem("parentSelectedChildId");
  if (fromSession && (allowAll || fromSession !== "all")) return fromSession;
  return allowAll ? "all" : "";
};

export default function ChildSelectorBar({
  childrenList = [],
  selectedChildId = "",
  onSelectChild,
  allowAll = false,
  allLabel = "All Children",
}) {
  if (!childrenList || childrenList.length === 0) return null;
  if (!allowAll && childrenList.length <= 1) return null;

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 p-2 shadow-2xs">
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
        {allowAll && (
          <button
            type="button"
            onClick={() => {
              sessionStorage.setItem("parentSelectedChildId", "all");
              onSelectChild("all");
            }}
            className={`shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              selectedChildId === "all" || !selectedChildId
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Users size={14} />
            <span>{allLabel} ({childrenList.length})</span>
          </button>
        )}

        {childrenList.map((child) => {
          const isActive = String(selectedChildId) === String(child.id);
          const photo = resolveMediaUrl(child.profileImage);
          return (
            <button
              key={child.id}
              type="button"
              onClick={() => {
                sessionStorage.setItem("parentSelectedChildId", String(child.id));
                onSelectChild(String(child.id));
              }}
              className={`shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full overflow-hidden flex items-center justify-center text-[10px] font-bold shrink-0 border ${
                  isActive
                    ? "bg-slate-800 border-slate-700 text-white"
                    : "bg-slate-100 border-slate-200 text-slate-700"
                }`}
              >
                {photo ? (
                  <img src={photo} alt={child.name} className="w-full h-full object-cover" />
                ) : (
                  (child.firstName || child.name || "S").charAt(0).toUpperCase()
                )}
              </div>
              <span>{child.name}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-medium ${
                  isActive
                    ? "bg-white/15 text-slate-100"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {child.className}
                {child.section ? `-${child.section}` : ""}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
