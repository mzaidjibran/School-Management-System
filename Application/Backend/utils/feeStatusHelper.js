import { Fee } from "../models/Fee_Model.js";

/**
 * Computes net payable fee: max(0, amount + fine - discount).
 */
export const computeNetFee = (f = {}) =>
  Math.max(0, (Number(f.amount) || 0) + (Number(f.fine) || 0) - (Number(f.discount) || 0));

/**
 * Returns start of today in PKT (UTC+5) represented at UTC midnight so date-only dueDate values compare consistently.
 */
export const getStartOfTodayUTC = () => {
  const pktNow = new Date(Date.now() + 5 * 60 * 60 * 1000);
  return new Date(
    Date.UTC(pktNow.getUTCFullYear(), pktNow.getUTCMonth(), pktNow.getUTCDate(), 0, 0, 0, 0)
  );
};

/**
 * Resolves the canonical status of a fee invoice from its amounts and due date:
 * - remaining === 0 => "paid" (even if due date has passed)
 * - remaining > 0 and past due => "overdue" (even if fine was added to a previously paid invoice)
 * - remaining > 0 and paidAmount > 0 => "partial"
 * - otherwise => "pending"
 */
export const resolveFeeStatus = (fee = {}, startOfToday = getStartOfTodayUTC()) => {
  const net = computeNetFee(fee);
  const paid = Math.max(0, Number(fee.paidAmount) || 0);
  const remaining = Math.max(0, net - paid);

  if (remaining <= 0) {
    return "paid";
  }
  if (fee.dueDate && new Date(fee.dueDate) < startOfToday) {
    return "overdue";
  }
  if (paid > 0) {
    return "partial";
  }
  return "pending";
};

/**
 * Repairs any stale or past-due fee statuses for an owner in MongoDB.
 */
export const syncFeeStatuses = async (ownerId) => {
  if (!ownerId) return;
  const startOfToday = getStartOfTodayUTC();
  const fees = await Fee.find({ createdBy: ownerId })
    .select("_id amount fine discount paidAmount dueDate status")
    .lean();

  const bulkOps = [];
  for (const f of fees) {
    const expectedStatus = resolveFeeStatus(f, startOfToday);
    if (f.status !== expectedStatus) {
      bulkOps.push({
        updateOne: {
          filter: { _id: f._id },
          update: { $set: { status: expectedStatus } },
        },
      });
    }
  }

  if (bulkOps.length > 0) {
    await Fee.bulkWrite(bulkOps, { ordered: false });
  }
};
