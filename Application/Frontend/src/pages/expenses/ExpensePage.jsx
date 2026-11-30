import TopTabs from "../../components/layouts/TopTabs";
import { Outlet } from "react-router-dom";
import { Wallet, PieChart } from "lucide-react";

export default function ExpensePage() {
  const tabs = [
    { label: "Expense Records", path: "/expenses", icon: <Wallet size={14} /> },
    { label: "Category Analytics", path: "/expenses/analytics", icon: <PieChart size={14} /> },
  ];

  return (
    <>
      <TopTabs tabs={tabs} />
      <Outlet />
    </>
  );
}
