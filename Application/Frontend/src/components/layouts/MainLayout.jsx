import { useState, useEffect } from "react";
import { Outlet, Navigate } from "react-router-dom";
import ProHeader from "./Header.jsx";
import Footer from "./Footer.jsx";
import BranchSectionModal from "./BranchSectionModal.jsx";
import { getAllBranches } from "../../Api/Branch_Api.js";
import { useAuth } from "../../pages/auth/useAuth.js";

export default function MainLayout() {
  const [modalOpen, setModalOpen] = useState(false);
  const { isTeacher, isStudent } = useAuth();

  useEffect(() => {
    if (isTeacher || isStudent) {
      setModalOpen(false);
      return;
    }

    async function validateBranch() {
      try {
        const res = await getAllBranches();
        const list = res?.data || [];
        const activeBranch = localStorage.getItem("activeBranch");
        const activeSection = localStorage.getItem("activeSection") || "boys";

        if (list.length === 0) {
          localStorage.removeItem("activeBranch");
          localStorage.removeItem("activeBranchName");
          setModalOpen(true);
          return;
        }

        const validMatch = list.find((b) => b._id === activeBranch);
        if (!validMatch) {
          localStorage.setItem("activeBranch", list[0]._id);
          localStorage.setItem("activeBranchName", list[0].name);
          if (!localStorage.getItem("activeSection")) {
            localStorage.setItem("activeSection", activeSection);
          }
          window.dispatchEvent(new Event("branch-changed"));
        }
      } catch (err) {
        console.error("Failed to validate active branch:", err);
      }
    }
    validateBranch();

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

  if (isTeacher) {
    return <Navigate to="/teacher-portal" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <ProHeader />
      <main className="flex-1 w-full">
        <Outlet />
      </main>
      <Footer />
      <BranchSectionModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
