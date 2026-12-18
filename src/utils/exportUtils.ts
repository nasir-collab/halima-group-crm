import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface ExportColumn<T> {
  header: string;
  accessor: (row: T) => string | number;
}

export function exportToCSV<T>(filename: string, rows: T[], columns: ExportColumn<T>[]) {
  const headers = columns.map((c) => `"${c.header.replace(/"/g, '""')}"`).join(',');
  const body = rows
    .map((row) =>
      columns
        .map((c) => {
          const val = String(c.accessor(row) ?? '');
          return `"${val.replace(/"/g, '""')}"`;
        })
        .join(',')
    )
    .join('\n');
  const blob = new Blob([`\uFEFF${headers}\n${body}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportToExcel<T>(filename: string, sheetName: string, rows: T[], columns: ExportColumn<T>[]) {
  const data = rows.map((row) => {
    const obj: Record<string, string | number> = {};
    columns.forEach((col) => {
      obj[col.header] = col.accessor(row);
    });
    return obj;
  });
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

export function exportToPDF<T>(title: string, filename: string, rows: T[], columns: ExportColumn<T>[], subtitle?: string) {
  const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait' });
  doc.setFillColor(237, 28, 36); // Halima Red #ED1C24
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 18, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text(`HALIMA GROUP — ${title}`, 14, 12);

  doc.setTextColor(40, 40, 40);
  doc.setFontSize(9);
  doc.text(subtitle || `Generated on ${new Date().toLocaleString()} | Currency: BDT`, 14, 25);

  autoTable(doc, {
    startY: 30,
    head: [columns.map((c) => c.header)],
    body: rows.slice(0, 200).map((r) => columns.map((c) => String(c.accessor(r) ?? ''))),
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [23, 32, 51], textColor: 255 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  doc.save(`${filename}.pdf`);
}
