import { NavLink } from "react-router-dom";

/**
 * Clean Shopify-inspired secondary navigation tabs.
 *
 * @param {Array} tabs
 */
export default function TopHeader({ tabs = [] }) {
  return (
    <div className="bg-white rounded-md border border-slate-200/90 shadow-2xs p-1 mb-3">
      <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
        {tabs.map((tab) => (
          <NavLink
            key={tab.path}
            to={tab.onClick ? "#" : tab.path}
            onClick={(e) => {
              if (tab.onClick) {
                e.preventDefault();
                tab.onClick();
              }
            }}
            end
            className={({ isActive }) =>
              `px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap outline-none flex items-center gap-1.5
              ${
                isActive && !tab.onClick
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70"
              }`
            }
          >
            {tab.icon && <span className="shrink-0">{tab.icon}</span>}
            <span>{tab.label}</span>
          </NavLink>
        ))}
      </div>
    </div>
  );
}
