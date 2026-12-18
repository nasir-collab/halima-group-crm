import React, { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Modal } from '@/components/ui/Primitives';
import { formatBDT, formatDate } from '@/utils/formatters';
import { Printer, Download } from 'lucide-react';

export interface PrintableDocProps {
  open: boolean;
  onClose: () => void;
  docType:
    | 'TAX INVOICE'
    | 'QUOTATION'
    | 'SALES ORDER'
    | 'PAYMENT RECEIPT'
    | 'PURCHASE ORDER'
    | 'DELIVERY CHALLAN'
    | 'CREDIT NOTE'
    | 'DEBIT NOTE'
    | 'CUSTOMER STATEMENT'
    | 'SUPPLIER STATEMENT'
    | 'DISTRIBUTOR AGREEMENT';
  docNumber: string;
  date: string;
  dueDate?: string;
  partyTitle: string;
  partyName: string;
  partyAddress?: string;
  partyPhone?: string;
  referenceNo?: string;
  driverInfo?: { name: string; vehicleNo: string; route: string };
  items?: {
    sku?: string;
    description: string;
    qty: number;
    unitPrice: number;
    total: number;
  }[];
  summary?: {
    subtotal: number;
    discount?: number;
    tax?: number;
    delivery?: number;
    grandTotal: number;
    paid?: number;
    balanceDue?: number;
  };
  notes?: string;
  terms?: string;
}

export function A4DocumentModal(props: PrintableDocProps) {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `${props.docType}-${props.docNumber}`,
  });

  const handleDownloadPDF = () => {
    const doc = new jsPDF();
    doc.setFillColor(237, 28, 36);
    doc.rect(0, 0, 210, 24, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text('HALIMA GROUP', 14, 12);
    doc.setFontSize(9);
    doc.text('Halima Siraj Tower, Block-C, Holding-1261, Cumilla-3500, Bangladesh', 14, 19);
    doc.setFontSize(13);
    doc.text(props.docType, 196, 12, { align: 'right' });
    doc.setFontSize(9);
    doc.text(`No: ${props.docNumber}`, 196, 19, { align: 'right' });

    doc.setTextColor(23, 32, 51);
    doc.setFontSize(10);
    doc.text(`${props.partyTitle}: ${props.partyName}`, 14, 34);
    if (props.partyAddress) doc.text(`Address: ${props.partyAddress}`, 14, 40);
    if (props.partyPhone) doc.text(`Phone: ${props.partyPhone}`, 14, 46);
    doc.text(`Date: ${formatDate(props.date)}`, 196, 34, { align: 'right' });
    if (props.dueDate) doc.text(`Due Date: ${formatDate(props.dueDate)}`, 196, 40, { align: 'right' });
    if (props.referenceNo) doc.text(`Ref: ${props.referenceNo}`, 196, 46, { align: 'right' });

    if (props.items && props.items.length > 0) {
      autoTable(doc, {
        startY: 54,
        head: [['#', 'SKU', 'Description', 'Qty', 'Unit Price (BDT)', 'Total (BDT)']],
        body: props.items.map((it, idx) => [
          idx + 1,
          it.sku || '-',
          it.description,
          it.qty,
          formatBDT(it.unitPrice),
          formatBDT(it.total),
        ]),
        headStyles: { fillColor: [23, 32, 51], textColor: 255 },
        styles: { fontSize: 8.5 },
      });
    }

    const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 90;
    if (props.summary) {
      let y = finalY + 10;
      doc.setFontSize(9.5);
      doc.text(`Subtotal: ${formatBDT(props.summary.subtotal)}`, 196, y, { align: 'right' });
      y += 6;
      if (props.summary.tax) {
        doc.text(`VAT / Tax: ${formatBDT(props.summary.tax)}`, 196, y, { align: 'right' });
        y += 6;
      }
      doc.setFontSize(11);
      doc.setTextColor(237, 28, 36);
      doc.text(`Grand Total: ${formatBDT(props.summary.grandTotal)}`, 196, y, { align: 'right' });
      if (props.summary.balanceDue !== undefined) {
        y += 6;
        doc.setTextColor(23, 32, 51);
        doc.text(`Balance Due: ${formatBDT(props.summary.balanceDue)}`, 196, y, { align: 'right' });
      }
    }

    doc.save(`${props.docNumber}.pdf`);
  };

  return (
    <Modal
      open={props.open}
      onClose={props.onClose}
      title={`${props.docType} — ${props.docNumber}`}
      subtitle="A4 Print-Ready Corporate Template (Customer-safe: internal cost excluded)"
      maxWidth="max-w-4xl"
    >
      <div className="flex items-center justify-end gap-2 mb-4 no-print">
        <button
          onClick={handleDownloadPDF}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700"
        >
          <Download className="w-3.5 h-3.5 text-brand" /> Download PDF
        </button>
        <button
          onClick={() => handlePrint()}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-brand text-white hover:bg-brand-dark"
        >
          <Printer className="w-3.5 h-3.5" /> Print A4
        </button>
      </div>

      <div
        ref={printRef}
        className="bg-white text-[#172033] border border-slate-200 rounded-xl p-6 sm:p-8 shadow-inner space-y-6"
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b-2 border-[#ED1C24]">
          <div className="flex items-center gap-4">
            <img
              src="/assets/brand/halima-logo-original.png"
              alt="Halima Group"
              className="h-14 w-auto object-contain"
            />
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-[#172033]">HALIMA GROUP</h2>
              <p className="text-[11px] text-slate-500 max-w-xs">
                Halima Siraj Tower, Block-C, Holding-1261, Ward-09, Adorsho Sadar, Cumilla-3500, Bangladesh
              </p>
              <p className="text-[11px] text-slate-500">Web: https://halimagroup.com | Phone: +880 1700-001000</p>
            </div>
          </div>
          <div className="text-right">
            <span className="inline-block px-3 py-1 bg-[#FFF0F1] text-[#ED1C24] font-extrabold text-xs tracking-wider rounded-md border border-[#ED1C24]/20">
              {props.docType}
            </span>
            <p className="text-sm font-bold mt-2">{props.docNumber}</p>
            <p className="text-xs text-slate-500">Date: {formatDate(props.date)}</p>
            {props.dueDate && <p className="text-xs text-slate-500">Due: {formatDate(props.dueDate)}</p>}
            {props.referenceNo && <p className="text-xs text-slate-500">Ref: {props.referenceNo}</p>}
          </div>
        </div>

        {/* Party & Logistics Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 rounded-xl p-4 border border-slate-100 text-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{props.partyTitle}</p>
            <p className="text-sm font-bold text-[#172033] mt-0.5">{props.partyName}</p>
            {props.partyAddress && <p className="text-slate-600 mt-0.5">{props.partyAddress}</p>}
            {props.partyPhone && <p className="text-slate-600 mt-0.5">Phone: {props.partyPhone}</p>}
          </div>
          {props.driverInfo && (
            <div className="sm:text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Dispatch & Driver</p>
              <p className="font-semibold text-[#172033] mt-0.5">{props.driverInfo.name}</p>
              <p className="text-slate-600">Vehicle: {props.driverInfo.vehicleNo}</p>
              <p className="text-slate-600">Route: {props.driverInfo.route}</p>
            </div>
          )}
        </div>

        {/* Line Items */}
        {props.items && props.items.length > 0 && (
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#172033] text-white">
                <th className="py-2.5 px-3 text-left rounded-tl-lg">#</th>
                <th className="py-2.5 px-3 text-left">SKU</th>
                <th className="py-2.5 px-3 text-left">Item Description</th>
                <th className="py-2.5 px-3 text-right">Qty</th>
                <th className="py-2.5 px-3 text-right">Unit Price</th>
                <th className="py-2.5 px-3 text-right rounded-tr-lg">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 border-x border-b border-slate-200">
              {props.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-2 px-3">{idx + 1}</td>
                  <td className="py-2 px-3 font-mono text-[11px] text-slate-500">{item.sku || '—'}</td>
                  <td className="py-2 px-3 font-medium">{item.description}</td>
                  <td className="py-2 px-3 text-right">{item.qty}</td>
                  <td className="py-2 px-3 text-right">{formatBDT(item.unitPrice)}</td>
                  <td className="py-2 px-3 text-right font-semibold">{formatBDT(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Totals */}
        {props.summary && (
          <div className="flex justify-end">
            <div className="w-full sm:w-72 space-y-1.5 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span className="font-medium">{formatBDT(props.summary.subtotal)}</span>
              </div>
              {Boolean(props.summary.discount) && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount</span>
                  <span>-{formatBDT(props.summary.discount)}</span>
                </div>
              )}
              {Boolean(props.summary.tax) && (
                <div className="flex justify-between">
                  <span className="text-slate-500">VAT / Tax</span>
                  <span>{formatBDT(props.summary.tax)}</span>
                </div>
              )}
              {Boolean(props.summary.delivery) && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Delivery Charge</span>
                  <span>{formatBDT(props.summary.delivery)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-extrabold text-[#ED1C24]">
                <span>Grand Total</span>
                <span>{formatBDT(props.summary.grandTotal)}</span>
              </div>
              {props.summary.paid !== undefined && (
                <div className="flex justify-between text-emerald-700">
                  <span>Amount Paid</span>
                  <span>{formatBDT(props.summary.paid)}</span>
                </div>
              )}
              {props.summary.balanceDue !== undefined && (
                <div className="flex justify-between font-bold text-[#172033]">
                  <span>Balance Due</span>
                  <span>{formatBDT(props.summary.balanceDue)}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Notes & Terms */}
        {(props.notes || props.terms) && (
          <div className="text-[11px] text-slate-600 space-y-1 border-t border-slate-200 pt-3">
            {props.notes && (
              <p>
                <strong>Notes:</strong> {props.notes}
              </p>
            )}
            {props.terms && (
              <p>
                <strong>Terms & Conditions:</strong> {props.terms}
              </p>
            )}
          </div>
        )}

        {/* Signatures */}
        <div className="grid grid-cols-3 gap-6 pt-10 text-center text-[11px] text-slate-500 print-break-inside-avoid">
          <div>
            <div className="border-t border-slate-300 pt-1.5 font-semibold text-slate-700">Prepared By</div>
          </div>
          <div>
            <div className="border-t border-slate-300 pt-1.5 font-semibold text-slate-700">Authorized Signature</div>
          </div>
          <div>
            <div className="border-t border-slate-300 pt-1.5 font-semibold text-slate-700">Receiver / Customer Signature</div>
          </div>
        </div>
        <div className="text-center text-[10px] text-slate-400 pt-2 border-t border-slate-100">
          Halima Group Enterprise CRM — Page 1 of 1 — Computer-generated authorized business document
        </div>
      </div>
    </Modal>
  );
}
