import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ColumnDef } from '@tanstack/react-table';
import { db } from '@/db/database';
import { CustomerPayment, PaymentMethod, SupplierPayment } from '@/types';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import { Card, Modal, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { DataTable } from '@/components/table/DataTable';
import { A4DocumentModal, PrintableDocProps } from '@/components/print/A4DocumentModal';
import { formatBDT, formatCompactBDT, formatDate } from '@/utils/formatters';
import { Plus, Printer, Trash2 } from 'lucide-react';
import Swal from 'sweetalert2';

export function FinanceModule({
  mode = 'overview',
}: {
  mode?: 'overview' | 'payments-received' | 'payments-made' | 'receivable' | 'payable' | 'cash-book' | 'bank-accounts' | 'cheques' | 'statements';
}) {
  const { currentUser } = useAppStore();
  const payments = useLiveQuery(() => db.customerPayments.toArray(), []) || [];
  const supPayments = useLiveQuery(() => db.supplierPayments.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) || [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) || [];
  const pos = useLiveQuery(() => db.purchaseOrders.toArray(), []) || [];

  const [recOpen, setRecOpen] = useState(false);
  const [supPayOpen, setSupPayOpen] = useState(false);
  const [printDoc, setPrintDoc] = useState<PrintableDocProps | null>(null);

  const [recForm, setRecForm] = useState<Partial<CustomerPayment>>({
    customerId: 'cust-d-001',
    invoiceId: '',
    amount: 25000,
    method: 'bKash',
    status: 'Cleared',
    paymentDate: new Date().toISOString().slice(0, 10),
    referenceNo: '',
  });

  const [supForm, setSupForm] = useState<Partial<SupplierPayment>>({
    supplierId: 'sup-001',
    poId: '',
    amount: 50000,
    method: 'Bank Transfer',
    status: 'Cleared',
    paymentDate: new Date().toISOString().slice(0, 10),
    referenceNo: '',
  });

  const custInvoices = useMemo(
    () => invoices.filter((i) => i.customerId === recForm.customerId && i.balanceDue > 0 && i.status !== 'Draft'),
    [invoices, recForm.customerId]
  );

  const handleSaveReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find((c) => c.id === recForm.customerId);
    const inv = invoices.find((i) => i.id === recForm.invoiceId);
    if (!cust) return;
    await api.recordCustomerPayment(
      {
        ...recForm,
        customerName: cust.businessName,
        invoiceNo: inv?.invoiceNo,
      },
      currentUser
    );
    setRecOpen(false);
    Swal.fire('Receipt Recorded!', 'Customer balance & invoice status updated.', 'success');
  };

  const handleSaveSupPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const sup = suppliers.find((s) => s.id === supForm.supplierId);
    const po = pos.find((p) => p.id === supForm.poId);
    if (!sup) return;
    await api.recordSupplierPayment(
      {
        ...supForm,
        supplierName: sup.companyName,
        poNo: po?.poNo,
      },
      currentUser
    );
    setSupPayOpen(false);
    Swal.fire('Voucher Recorded!', 'Supplier balance & PO status updated.', 'success');
  };

  if (mode === 'payments-made') {
    const cols: ColumnDef<SupplierPayment, unknown>[] = [
      { accessorKey: 'voucherNo', header: 'Voucher #' },
      { accessorKey: 'supplierName', header: 'Supplier' },
      { accessorKey: 'poNo', header: 'PO #' },
      { accessorKey: 'paymentDate', header: 'Date', cell: ({ row }) => formatDate(row.original.paymentDate) },
      { accessorKey: 'method', header: 'Method' },
      { accessorKey: 'amount', header: 'Amount', cell: ({ row }) => <strong className="text-brand">{formatBDT(row.original.amount)}</strong> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ];
    return (
      <div className="space-y-4">
        <PageHeader
          title="Supplier Payments (Vouchers)"
          subtitle="Track payments made to raw material & OEM vendors"
          actions={<button onClick={() => setSupPayOpen(true)} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">+ Record Supplier Payment</button>}
        />
        <DataTable title="Supplier Payments" data={supPayments} columns={cols} searchKeys={['voucherNo', 'supplierName', 'poNo']} />
        <Modal open={supPayOpen} onClose={() => setSupPayOpen(false)} title="Record Supplier Payment Voucher">
          <form onSubmit={handleSaveSupPayment} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">Supplier</label>
                <select value={supForm.supplierId} onChange={(e) => setSupForm({ ...supForm, supplierId: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.companyName} (Bal: {formatBDT(s.currentBalance)})</option>)}
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">Method</label>
                <select value={supForm.method} onChange={(e) => setSupForm({ ...supForm, method: e.target.value as PaymentMethod })} className="w-full px-3 py-2 border rounded-lg">
                  {['Bank Transfer', 'Cheque', 'Cash', 'Online'].map((m) => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div><label className="font-semibold block mb-1">Amount (BDT)</label><input type="number" min={1} value={supForm.amount || 0} onChange={(e) => setSupForm({ ...supForm, amount: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold block mb-1">Reference</label><input value={supForm.referenceNo || ''} onChange={(e) => setSupForm({ ...supForm, referenceNo: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            </div>
            <div className="flex justify-end gap-2 pt-2"><button type="submit" className="px-4 py-2 rounded-lg bg-brand text-white font-bold">Save Voucher</button></div>
          </form>
        </Modal>
      </div>
    );
  }

  if (mode === 'receivable' || mode === 'payable') {
    const isAR = mode === 'receivable';
    return (
      <div className="space-y-4">
        <PageHeader title={isAR ? 'Accounts Receivable Aging' : 'Accounts Payable'} subtitle="Live partner outstanding balances reconciled with posted invoices & receipts" />
        <Card className="p-4">
          <div className="divide-y text-xs">
            {(isAR ? customers.filter((c) => c.currentBalance > 0) : suppliers.filter((s) => s.currentBalance > 0))
              .sort((a, b) => b.currentBalance - a.currentBalance)
              .slice(0, 30)
              .map((row) => (
                <div key={row.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-bold">{'businessName' in row ? row.businessName : row.companyName}</p>
                    <p className="text-[11px] text-slate-400">{row.phone}</p>
                  </div>
                  <span className="font-extrabold text-brand">{formatBDT(row.currentBalance)}</span>
                </div>
              ))}
          </div>
        </Card>
      </div>
    );
  }

  if (mode === 'bank-accounts' || mode === 'cash-book' || mode === 'cheques' || mode === 'statements') {
    const chequePayments = payments.filter((p) => p.method === 'Cheque');
    return (
      <div className="space-y-4">
        <PageHeader title={mode === 'cheques' ? 'Cheque Management' : mode === 'bank-accounts' ? 'Bank Accounts' : mode === 'cash-book' ? 'Cash Book' : 'Financial Statements'} subtitle="Halima Group BDT Treasury, Bank & Cheque Clearing" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-4"><p className="text-xs text-slate-500">Dutch-Bangla Bank (Corporate)</p><p className="text-xl font-extrabold mt-1">{formatCompactBDT(payments.filter((p) => p.method === 'Bank Transfer' && p.status === 'Cleared').reduce((s, p) => s + p.amount, 0))}</p></Card>
          <Card className="p-4"><p className="text-xs text-slate-500">bKash / Nagad Merchant Pool</p><p className="text-xl font-extrabold text-brand mt-1">{formatCompactBDT(payments.filter((p) => (p.method === 'bKash' || p.method === 'Nagad') && p.status === 'Cleared').reduce((s, p) => s + p.amount, 0))}</p></Card>
          <Card className="p-4"><p className="text-xs text-slate-500">Cash in Hand (Branches)</p><p className="text-xl font-extrabold text-emerald-600 mt-1">{formatCompactBDT(payments.filter((p) => p.method === 'Cash' && p.status === 'Cleared').reduce((s, p) => s + p.amount, 0))}</p></Card>
        </div>
        {mode === 'cheques' && (
          <Card className="p-4">
            <h3 className="text-sm font-bold mb-2">Cheque Clearing Register ({chequePayments.length})</h3>
            <div className="divide-y text-xs">
              {chequePayments.slice(0, 20).map((c) => (
                <div key={c.id} className="py-2 flex justify-between items-center">
                  <span><strong>{c.receiptNo}</strong> • {c.customerName} • Chq: {c.chequeNo || 'N/A'}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold">{formatBDT(c.amount)}</span>
                    <StatusBadge status={c.status} />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    );
  }

  // Default: Customer Payments Received (with reversal on edit/delete!)
  const cols: ColumnDef<CustomerPayment, unknown>[] = [
    { accessorKey: 'receiptNo', header: 'Receipt #' },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'invoiceNo', header: 'Invoice #', cell: ({ row }) => row.original.invoiceNo || 'On Account' },
    { accessorKey: 'paymentDate', header: 'Date', cell: ({ row }) => formatDate(row.original.paymentDate) },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'amount', header: 'Amount', cell: ({ row }) => <strong className="text-emerald-600">{formatBDT(row.original.amount)}</strong> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <button
            onClick={() =>
              setPrintDoc({
                open: true,
                onClose: () => setPrintDoc(null),
                docType: 'PAYMENT RECEIPT',
                docNumber: row.original.receiptNo,
                date: row.original.paymentDate,
                referenceNo: row.original.referenceNo,
                partyTitle: 'Received From',
                partyName: row.original.customerName,
                items: [{ sku: row.original.invoiceNo || 'ON-ACC', description: `Payment via ${row.original.method} (${row.original.status})`, qty: 1, unitPrice: row.original.amount, total: row.original.amount }],
                summary: { subtotal: row.original.amount, grandTotal: row.original.amount, paid: row.original.amount },
                notes: row.original.notes,
              })
            }
            className="p-1.5 rounded border hover:bg-slate-50"
            title="Print Receipt"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={async () => {
              const res = await Swal.fire({
                title: 'Reverse & Delete Payment?',
                text: `Deleting ${row.original.receiptNo} will automatically reverse its ৳${row.original.amount.toLocaleString()} effect on the customer & invoice balance.`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#ED1C24',
              });
              if (res.isConfirmed) {
                await api.deleteCustomerPayment(row.original.id, currentUser);
                Swal.fire('Reversed!', 'Payment removed & balances restored.', 'success');
              }
            }}
            className="p-1.5 rounded border text-red-500 hover:bg-red-50"
            title="Reverse & Delete"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Customer Payments & Receipts"
        subtitle="Cash, Bank, bKash, Nagad & Cheque receipts with full reversal protection"
        actions={
          <button onClick={() => setRecOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
            <Plus className="w-4 h-4" /> Record Payment Receipt
          </button>
        }
      />

      <DataTable title="Customer Payments" data={payments} columns={cols} searchKeys={['receiptNo', 'customerName', 'invoiceNo', 'method', 'referenceNo']} statusFilterKey="status" statusOptions={['Cleared', 'Pending', 'Bounced']} />

      <Modal open={recOpen} onClose={() => setRecOpen(false)} title="Record Customer Payment Receipt">
        <form onSubmit={handleSaveReceipt} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Customer *</label>
              <select value={recForm.customerId} onChange={(e) => setRecForm({ ...recForm, customerId: e.target.value, invoiceId: '' })} className="w-full px-3 py-2 border rounded-lg">
                {customers.slice(0, 120).map((c) => <option key={c.id} value={c.id}>{c.businessName} (Due: {formatBDT(c.currentBalance)})</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Invoice (Auto-fills due)</label>
              <select
                value={recForm.invoiceId}
                onChange={(e) => {
                  const inv = custInvoices.find((i) => i.id === e.target.value);
                  setRecForm({ ...recForm, invoiceId: e.target.value, amount: inv ? inv.balanceDue : recForm.amount });
                }}
                className="w-full px-3 py-2 border rounded-lg"
              >
                <option value="">On Account (General)</option>
                {custInvoices.map((inv) => <option key={inv.id} value={inv.id}>{inv.invoiceNo} — Due {formatBDT(inv.balanceDue)}</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Payment Method</label>
              <select value={recForm.method} onChange={(e) => setRecForm({ ...recForm, method: e.target.value as PaymentMethod })} className="w-full px-3 py-2 border rounded-lg">
                {['Cash', 'Bank Transfer', 'Cheque', 'Online', 'bKash', 'Nagad', 'Other'].map((m) => <option key={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Status (Only Cleared affects balance)</label>
              <select value={recForm.status} onChange={(e) => setRecForm({ ...recForm, status: e.target.value as CustomerPayment['status'] })} className="w-full px-3 py-2 border rounded-lg">
                <option>Cleared</option><option>Pending</option><option>Bounced</option>
              </select>
            </div>
            <div><label className="font-semibold block mb-1">Amount (BDT) *</label><input type="number" min={1} required value={recForm.amount || 0} onChange={(e) => setRecForm({ ...recForm, amount: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Payment Date</label><input type="date" value={recForm.paymentDate || ''} onChange={(e) => setRecForm({ ...recForm, paymentDate: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Reference / TrxID</label><input value={recForm.referenceNo || ''} onChange={(e) => setRecForm({ ...recForm, referenceNo: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Bank / Cheque No</label><input value={recForm.chequeNo || ''} onChange={(e) => setRecForm({ ...recForm, chequeNo: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={() => setRecOpen(false)} className="px-4 py-2 rounded-lg border">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand text-white font-bold">Record Receipt</button>
          </div>
        </form>
      </Modal>
      {printDoc && <A4DocumentModal {...printDoc} />}
    </div>
  );
}
