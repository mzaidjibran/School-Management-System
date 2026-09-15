import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

/**
 * Generates an executive, formal, monochrome PDF document
 * with Institutional Branding, refined typography, and clean autoTable formatting.
 * Strictly professional, zero garish colors.
 */
export const exportProfessionalPDF = ({
  title = "Official Document",
  subtitle = "",
  schoolName = "Punjab Public High School",
  columns = [],
  data = [],
  fileName = "document.pdf",
  orientation = "portrait",
  stats = [],
}) => {
  const doc = new jsPDF({
    orientation,
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;

  // ── 1. Institutional Header (Distinguished Academic Serif) ──
  doc.setFont("times", "bold");
  doc.setFontSize(16);
  doc.setTextColor(24, 30, 42); // Deep Charcoal #181e2a
  const institutionName = (schoolName || "Punjab Public High School").trim();
  doc.text(institutionName.toUpperCase(), marginX, 15);

  // ── 2. Document Title (Clean, crisp bold) ──
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(51, 65, 85); // Slate #334155
  doc.text((title || "Official Document").toUpperCase(), marginX, 21);

  // ── 3. Subtitle / Academic Session & Generation Timestamp ──
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139); // Slate-500
  const dateStr = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const currentYear = new Date().getFullYear();
  const metaText = subtitle
    ? `${subtitle}  |  Generated on: ${dateStr}`
    : `Academic Session: ${currentYear}-${currentYear + 1}  |  Generated on: ${dateStr}`;
  doc.text(metaText, marginX, 26);

  // ── 4. Subtle Top Dividing Rule ──
  doc.setDrawColor(203, 213, 225); // Slate-300
  doc.setLineWidth(0.3);
  doc.line(marginX, 29, pageWidth - marginX, 29);

  let startY = 34;

  // ── 5. Optional Key Metric / Summary Strip ──
  if (stats && stats.length > 0) {
    const totalBoxWidth = pageWidth - marginX * 2;
    const statBoxWidth = totalBoxWidth / stats.length;
    stats.forEach((st, idx) => {
      const boxX = marginX + idx * statBoxWidth;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(boxX, startY, statBoxWidth - 2, 9, 1, 1, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text(String(st.label).toUpperCase(), boxX + 3, startY + 3.8);

      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(String(st.value), boxX + 3, startY + 7.5);
    });
    startY += 13;
  }

  // ── 6. AutoTable: High-Readability, Strict Monochrome Formatting ──
  autoTable(doc, {
    startY,
    head: [columns],
    body: data,
    margin: { left: marginX, right: marginX, top: 20, bottom: 18 },
    theme: "plain",
    styles: {
      font: "helvetica",
      fontSize: 8,
      cellPadding: { top: 2.5, right: 3, bottom: 2.5, left: 3 },
      overflow: "linebreak",
      textColor: [30, 41, 59], // Slate-800
      lineColor: [226, 232, 240], // Slate-200
      lineWidth: 0.15,
    },
    headStyles: {
      fillColor: [241, 245, 249], // Slate-100 (Neutral clean tone, no colors)
      textColor: [15, 23, 42],    // Charcoal
      fontStyle: "bold",
      fontSize: 8,
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
    },
    alternateRowStyles: {
      fillColor: [250, 250, 250], // Very soft row differentiation
    },
  });

  // ── 7. Executive Footers with "Page X of Y" on All Pages ──
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // Subtle bottom divider
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(marginX, pageHeight - 12, pageWidth - marginX, pageHeight - 12);

    // Institutional copyright & page numbering
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184); // Slate-400

    doc.text(
      `${institutionName}  —  Confidential & Official Record`,
      marginX,
      pageHeight - 7
    );
    doc.text(
      `Page ${i} of ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 7,
      { align: "right" }
    );
  }

  doc.save(fileName);
};
