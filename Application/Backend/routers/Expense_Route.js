import express from "express";
import {
  createExpense,
  getAllExpenses,
  getSingleExpense,
  updateExpense,
  deleteExpense,
  getExpenseStats,
} from "../controllers/Expense_Controller.js";
import { protect } from "../middleware/Auth_Middleware.js";

const router = express.Router();

router.use(protect);

router.post("/", createExpense);           // POST   /api/expenses
router.get("/", getAllExpenses);           // GET    /api/expenses
router.get("/stats", getExpenseStats);     // GET    /api/expenses/stats
router.get("/:id", getSingleExpense);      // GET    /api/expenses/:id
router.put("/:id", updateExpense);         // PUT    /api/expenses/:id
router.delete("/:id", deleteExpense);      // DELETE /api/expenses/:id

export default router;
