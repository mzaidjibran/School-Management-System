import TopTabs from "../../components/layouts/TopTabs";
import { Outlet } from "react-router-dom";
import { GraduationCap, Plus, CreditCard, Award, Users } from "lucide-react";

export default function StudentPage() {
  const tabs = [
    { label: "All Students", path: "/students", icon: <GraduationCap size={14} /> },
    { label: "Add Student", path: "/students/add", icon: <Plus size={14} /> },
    { label: "ID Cards", path: "/students/id-cards", icon: <CreditCard size={14} /> },
    { label: "Certificates & SLC", path: "/students/certificates", icon: <Award size={14} /> },
    { label: "Families & Siblings", path: "/students/families", icon: <Users size={14} /> },
  ];

  return (
    <>
      <TopTabs tabs={tabs} />
      <Outlet />
    </>
  );
}
