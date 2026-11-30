import { Users, GraduationCap, BookOpen, DollarSign } from "lucide-react";

const icons = {
  students: Users,
  teachers: GraduationCap,
  classes: BookOpen,
  revenue: DollarSign,
};

export default function StatsCard({ title, value, subtext, icon = "students" }) {
  const Icon = icons[icon] || Users;

  return (
    <div className="p-3.5 sm:p-4 hover:bg-slate-50/50 transition-colors">
      <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs sm:text-[13px]">
        <Icon size={15} className="text-slate-500 stroke-[1.75]" />
        <span>{title}</span>
      </div>
      <div className="text-[26px] sm:text-[28px] font-bold text-slate-900 leading-tight tracking-tight my-2">
        {value}
      </div>
      {subtext && (
        <div className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
          {subtext}
        </div>
      )}
    </div>
  );
}
