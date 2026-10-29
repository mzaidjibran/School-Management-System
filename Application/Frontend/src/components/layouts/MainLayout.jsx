import { useState, useEffect } from "react";
import { Outlet, Navigate } from "react-router-dom";
import ProHeader from "./Header.jsx";
import Footer from "./Footer.jsx";
import BranchSectionModal from "./BranchSectionModal.jsx";

import { useAuth } from "../../pages/auth/useAuth.js";

export default function MainLayout() {
  const [modalOpen, setModalOpen] = useState(false);
  const { isTeacher, isStudent } = useAuth();

  useEffect(() => {
    if (isTeacher || isStudent) {
      setModalOpen(false);
      return;
    }

    const activeBranch = localStorage.getItem("activeBranch");
    const activeSection = localStorage.getItem("activeSection");
    if (!activeBranch || !activeSection) {
      setModalOpen(true);
    }

    const handleOpen = () => {
      if (!isTeacher && !isStudent) setModalOpen(true);
    };
    window.addEventListener("open-branch-modal", handleOpen);
    return () => {
      window.removeEventListener("open-branch-modal", handleOpen);
    };
  }, [isTeacher, isStudent]);

  if (isStudent) {
    return <Navigate to="/student-portal" replace />;
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <ProHeader />
      <main className="flex-1 w-full px-2 sm:px-3 py-4">
        <Outlet />
      </main>
      <Footer />
      <BranchSectionModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
