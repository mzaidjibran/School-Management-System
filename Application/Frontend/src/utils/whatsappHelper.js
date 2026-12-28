import toast from "react-hot-toast";

export function getStudentPhone(student) {
  if (!student) return "";
  return (
    student?.guardian?.phone ||
    student?.guardianPhone ||
    student?.phone ||
    student?.contactNumber ||
    student?.emergencyPhone ||
    student?.fatherPhone ||
    student?.parentPhone ||
    ""
  );
}

/**
 * Normalizes any Pakistani mobile / WhatsApp number into international 92XXXXXXXXXX format
 * Handles: 03001234567, 0300-1234567, +92 300 1234567, 3001234567, 00923001234567, etc.
 */
export function formatPakistaniPhone(rawPhone) {
  if (!rawPhone) return "";
  let cleaned = String(rawPhone).replace(/[^\d+]/g, "");

  if (cleaned.startsWith("+")) {
    cleaned = cleaned.slice(1);
  }

  // If starts with 0092 -> remove 00
  if (cleaned.startsWith("0092")) {
    cleaned = cleaned.slice(2);
  }

  // If starts with 03 (e.g. 03001234567) -> replace leading 0 with 92
  if (cleaned.startsWith("03") && cleaned.length === 11) {
    return "92" + cleaned.slice(1);
  }

  // If starts with 3 (e.g. 3001234567) -> prepend 92
  if (cleaned.startsWith("3") && cleaned.length === 10) {
    return "92" + cleaned;
  }

  // If already 923XXXXXXXXX (12 digits)
  if (cleaned.startsWith("923") && cleaned.length === 12) {
    return cleaned;
  }

  // If 11 digits starting with 0
  if (cleaned.startsWith("0") && cleaned.length === 11) {
    return "92" + cleaned.slice(1);
  }

  // If starts with 92 and has at least 11 digits
  if (cleaned.startsWith("92") && cleaned.length >= 11) {
    return cleaned;
  }

  return cleaned;
}

/**
 * Opens WhatsApp chat via wa.me URL
 * Prompts user for phone if missing from student record
 */
export function openWhatsAppChat(phone, messageText, studentName = "") {
  let cleanPhone = formatPakistaniPhone(phone);

  if (!cleanPhone || cleanPhone.length < 10) {
    const promptMsg = studentName
      ? `Student "${studentName}" ke record mein WhatsApp number nahi mila.\nBarah-e-karam Parent / Guardian ka WhatsApp number enter karein (e.g. 03001234567):`
      : "Student record mein WhatsApp number nahi mila.\nBarah-e-karam Parent / Guardian ka WhatsApp number enter karein (e.g. 03001234567):";

    const manualPhone = window.prompt(promptMsg);
    if (!manualPhone) {
      toast.error(
        "Valid Parent / Guardian mobile number not found in student records.",
      );
      return false;
    }

    cleanPhone = formatPakistaniPhone(manualPhone);
    if (!cleanPhone || cleanPhone.length < 10) {
      toast.error("Invalid mobile number format.");
      return false;
    }
  }

  const encoded = encodeURIComponent(messageText);
  const waUrl = `https://wa.me/${cleanPhone}?text=${encoded}`;
  window.open(waUrl, "_blank", "noopener,noreferrer");
  return true;
}

/**
 * 1-Click WhatsApp Official Fee Receipt
 * Professional executive letterhead format without glitchy emojis
 */
export function sendFeeReceiptWhatsApp({
  student,
  fee,
  schoolName = "School Administration",
  schoolPhone = "",
}) {
  const studentName =
    student?.name ||
    `${student?.firstName || ""} ${student?.lastName || ""}`.trim() ||
    "Student";
  const rollNumber = student?.rollNumber || "—";
  const className =
    student?.className ||
    student?.class?.name ||
    student?.currentClass?.name ||
    "Assigned Class";
  const phone = getStudentPhone(student);

  const amountPaid = Number(
    fee?.paidAmount || fee?.amountPaid || fee?.amount || 0,
  ).toLocaleString();
  const rawBalance = Number(fee?.balance || fee?.remainingBalance || 0);
  const balanceText =
    rawBalance > 0 ? `PKR ${rawBalance.toLocaleString()}` : "Nil (PKR 0)";
  const month =
    fee?.month ||
    fee?.feeMonth ||
    new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const rawReceiptNo =
    fee?.receiptNumber ||
    fee?.receiptNo ||
    fee?.challanNumber ||
    (fee?._id
      ? `REC-${String(fee._id).slice(-6).toUpperCase()}`
      : `REC-${Date.now().toString().slice(-4)}`);
  const receiptNo = rawReceiptNo.startsWith("#")
    ? rawReceiptNo.slice(1)
    : rawReceiptNo;
  const paymentMethod = fee?.paymentMethod || fee?.method || "Cash";
  const paymentDate =
    fee?.paymentDate || fee?.date
      ? new Date(fee.paymentDate || fee.date).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : new Date().toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });

  const message = `*${schoolName.toUpperCase()}*
*OFFICIAL FEE PAYMENT RECEIPT*
--------------------------------------------------
*Assalam-o-Alaikum Respected Parent / Guardian,*

We confirm that the fee payment for your child has been successfully received and credited in school records.

*STUDENT DETAILS:*
• Student Name: *${studentName}*
• Roll Number: *${rollNumber}*
• Class: *${className}*

*PAYMENT SUMMARY:*
• Fee Month: *${month}*
• Receipt / Voucher No: *#${receiptNo}*
• Amount Paid: *PKR ${amountPaid}*
• Payment Mode: *${paymentMethod}*
• Remaining Dues: *${balanceText}*
• Payment Date: *${paymentDate}*

*Status:* [PAID & VERIFIED]
--------------------------------------------------
Thank you for your prompt payment and cooperation.

*Accounts & Finance Department*
${schoolName}
${schoolPhone ? `Helpline: ${schoolPhone}\n` : ""}`;

  return openWhatsAppChat(phone, message, studentName);
}

/**
 * 1-Click Daily Absent Alert via WhatsApp
 */
export function sendAbsentAlertWhatsApp({
  student,
  date,
  className = "Assigned Class",
  schoolName = "School Administration",
  helpline = "",
}) {
  const studentName =
    student?.name ||
    `${student?.firstName || ""} ${student?.lastName || ""}`.trim() ||
    "Student";
  const rollNumber = student?.rollNumber || "—";
  const phone = getStudentPhone(student);
  const displayDate =
    date ||
    new Date().toLocaleDateString("en-GB", {
      weekday: "long",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const message = `*${schoolName.toUpperCase()}*
*DAILY ATTENDANCE INTIMATION*
--------------------------------------------------
*Assalam-o-Alaikum Respected Parent / Guardian,*

This is an official intimation that your child *${studentName}* (Roll No: *${rollNumber}*, Class: *${className}*) has been marked *ABSENT* from school today (*${displayDate}*).

If this absence was unplanned or due to illness, please contact the school office or submit an official leave request via the Student Portal.
--------------------------------------------------
*Student Affairs & Attendance Office*
${schoolName}
${helpline ? `Helpline: ${helpline}\n` : ""}`;

  return openWhatsAppChat(phone, message, studentName);
}

/**
 * 1-Click Monthly Fee Dues Reminder via WhatsApp
 */
export function sendFeeReminderWhatsApp({
  student,
  fee,
  schoolName = "School Administration",
  schoolPhone = "",
}) {
  const studentName =
    student?.name ||
    `${student?.firstName || ""} ${student?.lastName || ""}`.trim() ||
    "Student";
  const rollNumber = student?.rollNumber || "—";
  const className =
    student?.className ||
    student?.class?.name ||
    student?.currentClass?.name ||
    "Assigned Class";
  const phone = getStudentPhone(student);

  const pendingAmount = Number(
    fee?.balance || fee?.pendingBalance || fee?.amount || 0,
  ).toLocaleString();
  const month =
    fee?.month ||
    fee?.feeMonth ||
    new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const dueDate = fee?.dueDate
    ? new Date(fee.dueDate).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "10th of this month";

  const message = `*${schoolName.toUpperCase()}*
*MONTHLY FEE DUES NOTIFICATION*
--------------------------------------------------
*Assalam-o-Alaikum Respected Parent / Guardian of ${studentName},*
(Roll No: *${rollNumber}* | Class: *${className}*)

This is a gentle reminder regarding the outstanding school fee for the month of *${month}*.

*DUES SUMMARY:*
• Student Name: *${studentName}*
• Roll Number: *${rollNumber}*
• Class: *${className}*
• Fee Month: *${month}*
• Outstanding Amount: *PKR ${pendingAmount}*
• Due Date: *${dueDate}*

Kindly deposit the dues at the school accounts office on or before *${dueDate}* to avoid late surcharge.

If you have already cleared this payment, please disregard this automated notification.
--------------------------------------------------
*Accounts & Finance Department*
${schoolName}
${schoolPhone ? `Helpline: ${schoolPhone}\n` : ""}`;

  return openWhatsAppChat(phone, message, studentName);
}
