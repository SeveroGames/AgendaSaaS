import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export function downloadInvoicePdf(invoice, tenantInfo = {}) {
  const doc = new jsPDF();

  const companyName = tenantInfo.companyName || "AgendaSaaS Enterprise";
  const tenantCode = (invoice.tenantId || tenantInfo.tenantId || "N/A").slice(0, 8).toUpperCase();
  const invoiceCode = (invoice.invoiceId || "000000").slice(0, 8).toUpperCase();
  const issueDate = (invoice.createdAt || new Date().toISOString()).slice(0, 10);

  // 1. Banda superior de marca
  doc.setFillColor(15, 23, 42); // Slate 900
  doc.rect(0, 0, 210, 42, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(companyName, 14, 20);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(`ID Organización: ${tenantCode}  |  Sistema de Gestión Multi-Tenant`, 14, 28);

  // Etiqueta derecha: COMPROBANTE
  doc.setTextColor(129, 140, 248); // Indigo 400
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("COMPROBANTE DE COBRO", 196, 18, { align: "right" });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.text(`N.º ${invoiceCode}`, 196, 25, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Fecha de emisión: ${issueDate}`, 196, 32, { align: "right" });

  // 2. Bloque de Datos del Cliente y Estado
  doc.setTextColor(30, 41, 59);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("FACTURADO A:", 14, 55);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(invoice.clientName || "Cliente General", 14, 62);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`ID Cliente: ${(invoice.clientId || "—").slice(0, 12)}`, 14, 68);

  // Badge de Estado
  const isPaid = invoice.status === "PAGADO";
  doc.setFillColor(isPaid ? 220 : 254, isPaid ? 252 : 243, isPaid ? 231 : 199);
  doc.roundedRect(152, 52, 44, 12, 2, 2, "F");
  doc.setTextColor(isPaid ? 22 : 180, isPaid ? 101 : 83, isPaid ? 52 : 9);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(`ESTADO: ${invoice.status}`, 174, 59.5, { align: "center" });

  // 3. Tabla de Conceptos
  const subtotal = Number(invoice.subtotal || 0);
  const taxRate = Number(invoice.taxRate || 0);
  const taxAmount = Number(invoice.taxAmount || 0);
  const total = Number(invoice.total || 0);

  autoTable(doc, {
    startY: 78,
    head: [["Cant.", "Descripción / Concepto", "Tarifa IVA", "Subtotal"]],
    body: [
      [
        "1",
        invoice.concept || "Servicios profesionales",
        `${(taxRate * 100).toFixed(0)}%`,
        `$${subtotal.toFixed(2)}`,
      ],
    ],
    theme: "grid",
    headStyles: {
      fillColor: [79, 70, 229], // Indigo 600
      textColor: 255,
      fontStyle: "bold",
      fontSize: 9,
    },
    bodyStyles: {
      textColor: [30, 41, 59],
      fontSize: 9,
    },
    columnStyles: {
      0: { cellWidth: 18, halign: "center" },
      2: { cellWidth: 28, halign: "center" },
      3: { cellWidth: 32, halign: "right" },
    },
  });

  // 4. Resumen de Totales
  const finalY = doc.lastAutoTable.finalY + 10;
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.setFont("helvetica", "normal");
  doc.text("Subtotal:", 145, finalY);
  doc.text(`$${subtotal.toFixed(2)}`, 196, finalY, { align: "right" });

  doc.text(`IVA (${(taxRate * 100).toFixed(0)}%):`, 145, finalY + 7);
  doc.text(`$${taxAmount.toFixed(2)}`, 196, finalY + 7, { align: "right" });

  doc.setDrawColor(203, 213, 225);
  doc.line(140, finalY + 11, 196, finalY + 11);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text("TOTAL USD:", 145, finalY + 18);
  doc.text(`$${total.toFixed(2)}`, 196, finalY + 18, { align: "right" });

  // 5. Pie de página
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(
    "Documento generado electrónicamente por AgendaSaaS Cloud. No requiere firma autógrafa.",
    105,
    280,
    { align: "center" }
  );

  doc.save(`Comprobante_${invoiceCode}_${(invoice.clientName || "Cliente").replace(/\s+/g, "_")}.pdf`);
}