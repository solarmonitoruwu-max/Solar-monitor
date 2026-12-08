import type { jsPDF } from "jspdf";

export interface ReportContent {
  userName: string;
  dateLabel: string;
  granularityLabel: string;
  generatedAt: string;
  readingCount: number;
  summary: Array<{ label: string; value: string }>;
  rows: Array<{ time: string; generation: string; consumption: string; balance: string }>;
  logo?: string;
}

const MARGIN = 16;
const WIDTH = 178;
const ROW_HEIGHT = 6.5;
const COLUMNS = [
  { key: "time", title: "Hora", x: MARGIN + 3 },
  { key: "generation", title: "Generación", x: 78 },
  { key: "consumption", title: "Consumo", x: 118 },
  { key: "balance", title: "Balance", x: 158 },
] as const;

export function drawReport(pdf: jsPDF, content: ReportContent) {
  pdf.setFillColor(4, 120, 87);
  pdf.rect(0, 0, 210, 30, "F");
  if (content.logo) pdf.addImage(content.logo, "JPEG", MARGIN, 6, 18, 18);

  const titleX = content.logo ? MARGIN + 23 : MARGIN;
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  pdf.text("Solar Monitor", titleX, 15);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.text("Reporte diario de energía", titleX, 22);

  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(10);
  pdf.text(`Cuenta: ${content.userName}`, MARGIN, 40);
  pdf.text(`Fecha del reporte: ${content.dateLabel}`, MARGIN, 46);
  pdf.text(`Agrupado por: ${content.granularityLabel.toLowerCase()}`, 110, 40);
  pdf.text(`Lecturas encontradas: ${content.readingCount}`, 110, 46);

  const boxWidth = (WIDTH - 8) / 3;
  content.summary.forEach((item, index) => {
    const x = MARGIN + index * (boxWidth + 4);
    pdf.setFillColor(236, 253, 245);
    pdf.roundedRect(x, 53, boxWidth, 20, 2, 2, "F");
    pdf.setTextColor(71, 85, 105);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.text(item.label, x + 4, 60);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.text(item.value, x + 4, 68);
  });

  let y = 82;
  const drawTableHeader = () => {
    pdf.setFillColor(15, 23, 42);
    pdf.rect(MARGIN, y, WIDTH, 8, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    COLUMNS.forEach((column) => pdf.text(column.title, column.x, y + 5.4));
    y += 8;
    pdf.setTextColor(15, 23, 42);
    pdf.setFont("helvetica", "normal");
  };

  if (!content.rows.length) {
    pdf.setTextColor(71, 85, 105);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
    pdf.text("No existen lecturas para la fecha seleccionada.", MARGIN, y + 4);
  } else {
    drawTableHeader();
    content.rows.forEach((row, index) => {
      if (y + ROW_HEIGHT > 280) {
        pdf.addPage();
        y = MARGIN;
        drawTableHeader();
      }
      if (index % 2 === 1) {
        pdf.setFillColor(241, 245, 249);
        pdf.rect(MARGIN, y, WIDTH, ROW_HEIGHT, "F");
      }
      COLUMNS.forEach((column) => pdf.text(row[column.key], column.x, y + 4.5));
      y += ROW_HEIGHT;
    });
  }

  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    pdf.setPage(page);
    pdf.setTextColor(100, 116, 139);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.text(`Generado el ${content.generatedAt}`, MARGIN, 290);
    pdf.text(`Página ${page} de ${pages}`, MARGIN + WIDTH, 290, { align: "right" });
  }
}
