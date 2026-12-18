import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ColumnDef } from '@tanstack/react-table';
import { db } from '@/db/database';
import { Invoice, LineItem, PurchaseOrder, PurchaseReturn, Quotation, SalesOrder, SalesReturn } from '@/types';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import { ROLE_META } from '@/data/demoAccounts';
import { Card, Modal, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { DataTable } from '@/components/table/DataTable';
import { A4DocumentModal, PrintableDocProps } from '@/components/print/A4DocumentModal';
import { formatBDT, formatDate } from '@/utils/formatters';
import { Plus, Printer, CheckCircle2, ArrowRight, Trash2, RotateCcw } from 'lucide-react';
import Swal from 'sweetalert2';

// ================== QUOTATIONS ==================
export function QuotationsModule({ mode = 'list' }: { mode?: 'list' | 'new' }) {
  const { currentUser } = useAppStore();
  const quotations = useLiveQuery(() => db.quotations.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const products = useLiveQuery(() => db.products.toArray(), []) || [];

  const [formOpen, setFormOpen] = useState(mode === 'new');
  const [printDoc, setPrintDoc] = useState<PrintableDocProps | null>(null);
  const [custId, setCustId] = useState('cust-d-001');
  const [rows, setRows] = useState<{ productId: string; qty: number }[]>([{ productId: 'prd-001', qty: 20 }]);
  const [deliveryCharge, setDeliveryCharge] = useState(500);
  const [notes, setNotes] = useState('Standard wholesale quotation.');

  const calcLines = useMemo(() => {
    const pMap = new Map(products.map((p) => [p.id, p]));
    const items: LineItem[] = rows.map((r, idx) => {
      const p = pMap.get(r.productId);
      const price = p?.distributorPrice || 0;
      const total = r.qty * price;
      return {
        id: `ql-${idx}`,
        productId: r.productId,
        productName: p?.name || '',
        sku: p?.sku || '',
        qty: r.qty,
        unitPrice: price,
        costPrice: p?.purchasePrice || 0,
        discountPercent: 0,
        taxPercent: 5,
        lineTotal: total,
      };
    });
    const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
    const taxAmount = Math.round(subtotal * 0.05);
    return { items, subtotal, taxAmount, grandTotal: subtotal + taxAmount + deliveryCharge };
  }, [rows, products, deliveryCharge]);

  const handleSave = async (status: Quotation['status']) => {
    const cust = customers.find((c) => c.id === custId);
    if (!cust || calcLines.items.length === 0) return;
    await api.saveQuotation(
      {
        customerId: cust.id,
        customerName: cust.businessName,
        salespersonId: cust.assignedSalespersonId,
        items: calcLines.items,
        subtotal: calcLines.subtotal,
        taxAmount: calcLines.taxAmount,
        deliveryCharge,
        grandTotal: calcLines.grandTotal,
        status,
        notes,
      },
      currentUser
    );
    setFormOpen(false);
    Swal.fire('Saved!', `Quotation saved as ${status}.`, 'success');
  };

  const columns: ColumnDef<Quotation, unknown>[] = [
    { accessorKey: 'quotationNo', header: 'Quotation #' },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: 'validUntil', header: 'Valid Until', cell: ({ row }) => formatDate(row.original.validUntil) },
    { accessorKey: 'grandTotal', header: 'Total', cell: ({ row }) => <strong>{formatBDT(row.original.grandTotal)}</strong> },
    { accessorKey: 'status', header: 'Pipeline', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => {
        const q = row.original;
        return (
          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                const c = customers.find((x) => x.id === q.customerId);
                setPrintDoc({
                  open: true,
                  onClose: () => setPrintDoc(null),
                  docType: 'QUOTATION',
                  docNumber: q.quotationNo,
                  date: q.date,
                  dueDate: q.validUntil,
                  partyTitle: 'Quoted To',
                  partyName: q.customerName,
                  partyAddress: c?.address,
                  partyPhone: c?.phone,
                  items: q.items.map((it) => ({ sku: it.sku, description: it.productName, qty: it.qty, unitPrice: it.unitPrice, total: it.lineTotal })),
                  summary: { subtotal: q.subtotal, discount: q.discountAmount, tax: q.taxAmount, delivery: q.deliveryCharge, grandTotal: q.grandTotal },
                  notes: q.notes,
                  terms: q.terms,
                });
              }}
              className="p-1.5 rounded border hover:bg-slate-50"
              title="A4 Print / PDF"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>
            {q.status === 'Draft' && (
              <button onClick={() => api.saveQuotation({ ...q, status: 'Sent' }, currentUser)} className="px-2 py-1 text-[10px] rounded bg-blue-600 text-white font-bold">
                Send
              </button>
            )}
            {q.status === 'Sent' && (
              <button onClick={() => api.saveQuotation({ ...q, status: 'Accepted' }, currentUser)} className="px-2 py-1 text-[10px] rounded bg-emerald-600 text-white font-bold">
                Accept
              </button>
            )}
            {q.status === 'Accepted' && !q.convertedInvoiceId && (
              <button
                onClick={async () => {
                  try {
                    const inv = await api.convertQuotationToInvoice(q.id, currentUser);
                    Swal.fire('Converted!', `Invoice ${inv.invoiceNo} created from ${q.quotationNo}.`, 'success');
                  } catch (e) {
                    Swal.fire('Blocked', (e as Error).message, 'error');
                  }
                }}
                className="px-2 py-1 text-[10px] rounded bg-brand text-white font-bold"
              >
                Convert → Invoice
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Quotation Management"
        subtitle="Chevron pipeline (Draft → Sent → Accepted) with duplicate-safe Invoice conversion"
        actions={
          <button onClick={() => setFormOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
            <Plus className="w-4 h-4" /> Create Quotation
          </button>
        }
      />
      <DataTable title="Quotations" data={quotations} columns={columns} searchKeys={['quotationNo', 'customerName']} statusFilterKey="status" statusOptions={['Draft', 'Sent', 'Accepted', 'Rejected', 'Expired', 'Cancelled']} />

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Create New Quotation" maxWidth="max-w-3xl">
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Customer *</label>
              <select value={custId} onChange={(e) => setCustId(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
                {customers.slice(0, 120).map((c) => <option key={c.id} value={c.id}>{c.customerCode} — {c.businessName}</option>)}
              </select>
            </div>
            <div><label className="font-semibold block mb-1">Delivery Charge (BDT)</label><input type="number" value={deliveryCharge} onChange={(e) => setDeliveryCharge(Number(e.target.value))} className="w-full px-3 py-2 border rounded-lg" /></div>
          </div>
          <div className="space-y-2 border rounded-xl p-3 bg-slate-50">
            <div className="flex justify-between items-center">
              <span className="font-bold">Product Line Items</span>
              <button type="button" onClick={() => setRows([...rows, { productId: 'prd-002', qty: 10 }])} className="px-2.5 py-1 rounded bg-white border font-semibold">+ Add Row</button>
            </div>
            {rows.map((r, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <select value={r.productId} onChange={(e) => setRows(rows.map((x, i) => (i === idx ? { ...x, productId: e.target.value } : x)))} className="col-span-8 px-2 py-1.5 border rounded-lg bg-white">
                  {products.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name} ({formatBDT(p.distributorPrice)})</option>)}
                </select>
                <input type="number" min={1} value={r.qty} onChange={(e) => setRows(rows.map((x, i) => (i === idx ? { ...x, qty: Number(e.target.value) } : x)))} className="col-span-3 px-2 py-1.5 border rounded-lg bg-white" />
                <button type="button" onClick={() => setRows(rows.filter((_, i) => i !== idx))} className="col-span-1 text-red-500"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
          <div className="flex justify-between items-center bg-slate-100 p-3 rounded-xl">
            <span>Subtotal: {formatBDT(calcLines.subtotal)} | 5% VAT: {formatBDT(calcLines.taxAmount)}</span>
            <span className="text-base font-extrabold text-brand">Grand Total: {formatBDT(calcLines.grandTotal)}</span>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => handleSave('Draft')} className="px-4 py-2 rounded-lg border font-bold">Save Draft</button>
            <button onClick={() => handleSave('Accepted')} className="px-4 py-2 rounded-lg bg-brand text-white font-bold">Save & Accept</button>
          </div>
        </div>
      </Modal>
      {printDoc && <A4DocumentModal {...printDoc} />}
    </div>
  );
}

// ================== SALES ORDERS (WITH CONSOLIDATION & TIMELINE) ==================
export function SalesOrdersModule({ mode = 'list' }: { mode?: 'list' | 'new' }) {
  const { currentUser } = useAppStore();
  const orders = useLiveQuery(() => db.salesOrders.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const products = useLiveQuery(() => db.products.toArray(), []) || [];
  const [formOpen, setFormOpen] = useState(mode === 'new');
  const [timelineOrd, setTimelineOrd] = useState<SalesOrder | null>(null);
  const [custId, setCustId] = useState('cust-d-001');
  const [productId, setProductId] = useState('prd-001');
  const [qty, setQty] = useState(25);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find((c) => c.id === custId);
    const prd = products.find((p) => p.id === productId);
    if (!cust || !prd) return;
    const subtotal = qty * prd.distributorPrice;
    const taxAmount = Math.round(subtotal * 0.05);
    await api.saveSalesOrder(
      {
        customerId: cust.id,
        customerName: cust.businessName,
        distributorId: cust.distributorId,
        orderLevel: cust.distributorId ? 'Distributor-Consolidated' : 'Direct-Customer',
        items: [{ id: `soi-${Date.now()}`, productId: prd.id, productName: prd.name, sku: prd.sku, qty, unitPrice: prd.distributorPrice, costPrice: prd.purchasePrice, discountPercent: 0, taxPercent: 5, lineTotal: subtotal }],
        subtotal,
        taxAmount,
        grandTotal: subtotal + taxAmount,
        status: 'Submitted',
      },
      currentUser
    );
    setFormOpen(false);
    Swal.fire('Order Created!', 'Sales Order submitted into workflow.', 'success');
  };

  const columns: ColumnDef<SalesOrder, unknown>[] = [
    { accessorKey: 'orderNo', header: 'Order #' },
    { accessorKey: 'orderLevel', header: 'Channel Tier' },
    { accessorKey: 'customerName', header: 'Customer / Partner' },
    { accessorKey: 'orderDate', header: 'Date', cell: ({ row }) => formatDate(row.original.orderDate) },
    { accessorKey: 'grandTotal', header: 'Amount', cell: ({ row }) => <strong>{formatBDT(row.original.grandTotal)}</strong> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex gap-1">
          <button onClick={() => setTimelineOrd(row.original)} className="px-2 py-1 text-[10px] rounded border font-semibold">Timeline</button>
          {!row.original.invoiceId && (
            <button
              onClick={async () => {
                try {
                  const inv = await api.convertOrderToInvoice(row.original.id, currentUser);
                  Swal.fire('Invoiced!', `Generated ${inv.invoiceNo}`, 'success');
                } catch (e) {
                  Swal.fire('Error', (e as Error).message, 'error');
                }
              }}
              className="px-2 py-1 text-[10px] rounded bg-brand text-white font-bold"
            >
              Generate Invoice
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sales & Distribution Orders"
        subtitle="Interconnected Retailer → Distributor → Halima Group order workflow"
        actions={
          <button onClick={() => setFormOpen(true)} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
            + Create Sales Order
          </button>
        }
      />
      <DataTable
        title="Sales Orders"
        data={orders}
        columns={columns}
        searchKeys={['orderNo', 'customerName', 'orderLevel']}
        statusFilterKey="status"
        statusOptions={['Draft', 'Submitted', 'Under Review', 'Approved', 'Confirmed', 'Invoiced', 'Dispatched', 'Delivered', 'Completed', 'Rejected']}
        bulkActions={[
          {
            label: 'Consolidate Selected',
            onClick: async (selected) => {
              try {
                const res = await api.consolidateRetailerOrders(selected.map((s) => s.id), selected[0]?.distributorId || 'dist-001', currentUser);
                Swal.fire('Consolidated!', `Created ${res.orderNo} for Halima Group dispatch.`, 'success');
              } catch (e) {
                Swal.fire('Error', (e as Error).message, 'error');
              }
            },
          },
        ]}
      />
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Create Sales Order">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div>
            <label className="font-semibold block mb-1">Customer / Distributor</label>
            <select value={custId} onChange={(e) => setCustId(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
              {customers.slice(0, 120).map((c) => <option key={c.id} value={c.id}>{c.customerCode} — {c.businessName}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Product</label>
              <select value={productId} onChange={(e) => setProductId(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
                {products.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name} (Stock: {p.currentStock})</option>)}
              </select>
            </div>
            <div><label className="font-semibold block mb-1">Quantity</label><input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="w-full px-3 py-2 border rounded-lg" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2"><button type="submit" className="px-4 py-2 rounded-lg bg-brand text-white font-bold">Submit Order</button></div>
        </form>
      </Modal>
      <Modal open={Boolean(timelineOrd)} onClose={() => setTimelineOrd(null)} title={`Order Timeline — ${timelineOrd?.orderNo}`}>
        {timelineOrd && (
          <div className="space-y-2 text-xs">
            {timelineOrd.timeline.map((t, i) => (
              <div key={i} className="p-2.5 border rounded-lg flex justify-between">
                <div><strong>{t.status}</strong> • {t.by} {t.note ? `(${t.note})` : ''}</div>
                <span className="text-slate-400">{formatDate(t.at)}</span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}

// ================== INVOICES (ATOMIC FIFO DEDUCTION ON FIRST SENT) ==================
export function InvoicesModule({ mode = 'all' }: { mode?: 'all' | 'new' | 'unpaid' | 'overdue' | 'history' }) {
  const { currentUser } = useAppStore();
  const canSeeCost = ROLE_META[currentUser?.role || 'super_admin'].canViewCostPrice;
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const products = useLiveQuery(() => db.products.toArray(), []) || [];

  const [formOpen, setFormOpen] = useState(mode === 'new');
  const [printDoc, setPrintDoc] = useState<PrintableDocProps | null>(null);
  const [custId, setCustId] = useState('cust-d-001');
  const [productId, setProductId] = useState('prd-001');
  const [qty, setQty] = useState(10);

  const visible = useMemo(() => {
    if (mode === 'unpaid') return invoices.filter((i) => i.status !== 'Draft' && i.status !== 'Cancelled' && i.balanceDue > 0);
    if (mode === 'overdue') return invoices.filter((i) => i.status === 'Overdue');
    return invoices;
  }, [invoices, mode]);

  const handleCreateInvoice = async (postAsSent: boolean) => {
    const cust = customers.find((c) => c.id === custId);
    const prd = products.find((p) => p.id === productId);
    if (!cust || !prd) return;
    const price = cust.customerType === 'Distributor' ? prd.distributorPrice : prd.retailerPrice;
    const subtotal = qty * price;
    const taxAmount = Math.round(subtotal * 0.05);
    const due = new Date();
    due.setDate(due.getDate() + cust.paymentTermsDays);
    try {
      const inv = await api.saveAndPostInvoice(
        {
          customerId: cust.id,
          customerName: cust.businessName,
          distributorId: cust.distributorId,
          salespersonId: cust.assignedSalespersonId,
          dueDate: due.toISOString().slice(0, 10),
          items: [{ id: `ii-${Date.now()}`, productId: prd.id, productName: prd.name, sku: prd.sku, qty, unitPrice: price, costPrice: prd.purchasePrice, discountPercent: 0, taxPercent: 5, lineTotal: subtotal }],
          subtotal,
          taxAmount,
          grandTotal: subtotal + taxAmount,
        },
        postAsSent,
        currentUser
      );
      setFormOpen(false);
      Swal.fire(
        postAsSent ? 'Invoice Posted & Stock Deducted!' : 'Draft Saved',
        `${inv.invoiceNo} (${formatBDT(inv.grandTotal)}) ${postAsSent ? 'deducted FIFO stock & updated customer ledger.' : 'saved as Draft.'}`,
        'success'
      );
    } catch (e) {
      Swal.fire('Stock Validation Failed', (e as Error).message, 'error');
    }
  };

  const columns: ColumnDef<Invoice, unknown>[] = [
    { accessorKey: 'invoiceNo', header: 'Invoice #' },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'invoiceDate', header: 'Date', cell: ({ row }) => formatDate(row.original.invoiceDate) },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
    { accessorKey: 'grandTotal', header: 'Grand Total', cell: ({ row }) => <strong>{formatBDT(row.original.grandTotal)}</strong> },
    { accessorKey: 'balanceDue', header: 'Balance Due', cell: ({ row }) => <span className={row.original.balanceDue > 0 ? 'font-bold text-brand' : 'text-emerald-600'}>{formatBDT(row.original.balanceDue)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => {
        const inv = row.original;
        return (
          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                const c = customers.find((x) => x.id === inv.customerId);
                setPrintDoc({
                  open: true,
                  onClose: () => setPrintDoc(null),
                  docType: 'TAX INVOICE',
                  docNumber: inv.invoiceNo,
                  date: inv.invoiceDate,
                  dueDate: inv.dueDate,
                  referenceNo: inv.referenceNo,
                  partyTitle: 'Bill To',
                  partyName: inv.customerName,
                  partyAddress: c?.address,
                  partyPhone: c?.phone,
                  items: inv.items.map((it) => ({ sku: it.sku, description: it.productName, qty: it.qty, unitPrice: it.unitPrice, total: it.lineTotal })),
                  summary: { subtotal: inv.subtotal, discount: inv.discountAmount, tax: inv.taxAmount, delivery: inv.deliveryCharge, grandTotal: inv.grandTotal, paid: inv.amountPaid, balanceDue: inv.balanceDue },
                  notes: inv.notes,
                });
              }}
              className="p-1.5 rounded border hover:bg-slate-50"
              title="A4 Customer Invoice (Hides Cost)"
            >
              <Printer className="w-3.5 h-3.5 text-brand" />
            </button>
            {inv.status === 'Draft' && (
              <button
                onClick={async () => {
                  try {
                    await api.saveAndPostInvoice(inv, true, currentUser);
                    Swal.fire('Posted!', 'FIFO Stock deducted once & ledger updated.', 'success');
                  } catch (e) {
                    Swal.fire('Error', (e as Error).message, 'error');
                  }
                }}
                className="px-2 py-1 text-[10px] rounded bg-emerald-600 text-white font-bold"
              >
                Post & Deduct Stock
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={mode === 'unpaid' ? 'Unpaid Invoices' : mode === 'overdue' ? 'Overdue Invoices' : 'Tax Invoices'}
        subtitle="Atomic FIFO/EEFO stock deduction on first Sent transition; customer A4 prints hide internal cost"
        actions={
          <button onClick={() => setFormOpen(true)} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
            + Create Invoice
          </button>
        }
      />
      <DataTable title="Invoices" data={visible} columns={columns} searchKeys={['invoiceNo', 'customerName', 'referenceNo']} statusFilterKey="status" statusOptions={['Draft', 'Sent', 'Partial', 'Paid', 'Overdue', 'Cancelled']} />

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Create & Post Tax Invoice">
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold block mb-1">Customer *</label>
            <select value={custId} onChange={(e) => setCustId(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
              {customers.slice(0, 120).map((c) => <option key={c.id} value={c.id}>{c.customerCode} — {c.businessName} (Bal: {formatBDT(c.currentBalance)})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Product *</label>
              <select value={productId} onChange={(e) => setProductId(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} — {p.name} (Avail: {p.currentStock}) {canSeeCost ? `[Cost: ${p.purchasePrice}]` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div><label className="font-semibold block mb-1">Quantity *</label><input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="w-full px-3 py-2 border rounded-lg" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <button onClick={() => handleCreateInvoice(false)} className="px-4 py-2 rounded-lg border font-bold">Save Draft</button>
            <button onClick={() => handleCreateInvoice(true)} className="px-4 py-2 rounded-lg bg-brand text-white font-bold">Post Invoice & Deduct Stock</button>
          </div>
        </div>
      </Modal>
      {printDoc && <A4DocumentModal {...printDoc} />}
    </div>
  );
}

// ================== PURCHASE ORDERS ==================
export function PurchaseOrdersModule({ mode = 'orders' }: { mode?: 'orders' | 'new' | 'received' | 'pending' | 'history' }) {
  const { currentUser } = useAppStore();
  const pos = useLiveQuery(() => db.purchaseOrders.toArray(), []) || [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) || [];
  const products = useLiveQuery(() => db.products.toArray(), []) || [];
  const [formOpen, setFormOpen] = useState(mode === 'new');
  const [printDoc, setPrintDoc] = useState<PrintableDocProps | null>(null);
  const [supId, setSupId] = useState('sup-001');
  const [prdId, setPrdId] = useState('prd-001');
  const [qty, setQty] = useState(100);

  const visible = useMemo(() => {
    if (mode === 'received') return pos.filter((p) => p.status === 'Received');
    if (mode === 'pending') return pos.filter((p) => p.status === 'Draft' || p.status === 'Confirmed');
    return pos;
  }, [pos, mode]);

  const handleCreatePO = async (receiveNow: boolean) => {
    const sup = suppliers.find((s) => s.id === supId);
    const prd = products.find((p) => p.id === prdId);
    if (!sup || !prd) return;
    const subtotal = qty * prd.purchasePrice;
    const taxAmount = Math.round(subtotal * 0.05);
    const po = await api.saveAndReceivePO(
      {
        supplierId: sup.id,
        supplierName: sup.companyName,
        items: [{ id: `poi-${Date.now()}`, productId: prd.id, productName: prd.name, sku: prd.sku, qty, unitPrice: prd.purchasePrice, costPrice: prd.purchasePrice, discountPercent: 0, taxPercent: 5, lineTotal: subtotal }],
        subtotal,
        taxAmount,
        deliveryCost: 1200,
        grandTotal: subtotal + taxAmount + 1200,
        status: receiveNow ? 'Received' : 'Confirmed',
      },
      receiveNow,
      currentUser
    );
    setFormOpen(false);
    Swal.fire('Purchase Order Saved', `${po.poNo} ${receiveNow ? 'received into warehouse batches!' : 'confirmed.'}`, 'success');
  };

  const columns: ColumnDef<PurchaseOrder, unknown>[] = [
    { accessorKey: 'poNo', header: 'PO #' },
    { accessorKey: 'supplierName', header: 'Supplier' },
    { accessorKey: 'orderDate', header: 'Order Date', cell: ({ row }) => formatDate(row.original.orderDate) },
    { accessorKey: 'grandTotal', header: 'Grand Total', cell: ({ row }) => <strong>{formatBDT(row.original.grandTotal)}</strong> },
    { accessorKey: 'paymentStatus', header: 'Payment', cell: ({ row }) => <StatusBadge status={row.original.paymentStatus} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex gap-1">
          <button
            onClick={() => {
              const p = row.original;
              setPrintDoc({
                open: true,
                onClose: () => setPrintDoc(null),
                docType: 'PURCHASE ORDER',
                docNumber: p.poNo,
                date: p.orderDate,
                partyTitle: 'Supplier',
                partyName: p.supplierName,
                items: p.items.map((it) => ({ sku: it.sku, description: it.productName, qty: it.qty, unitPrice: it.unitPrice, total: it.lineTotal })),
                summary: { subtotal: p.subtotal, tax: p.taxAmount, delivery: p.deliveryCost, grandTotal: p.grandTotal, paid: p.amountPaid, balanceDue: p.balanceDue },
              });
            }}
            className="p-1.5 rounded border hover:bg-slate-50"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>
          {!row.original.stockReceived && row.original.status !== 'Cancelled' && (
            <button
              onClick={async () => {
                await api.saveAndReceivePO(row.original, true, currentUser);
                Swal.fire('Goods Received!', 'Batches created & supplier balance updated.', 'success');
              }}
              className="px-2 py-1 text-[10px] rounded bg-emerald-600 text-white font-bold"
            >
              Receive Stock
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Purchase Order Management"
        subtitle="Supplier procurement (Draft → Confirmed → Received) with automatic batch creation"
        actions={<button onClick={() => setFormOpen(true)} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">+ Create Purchase Order</button>}
      />
      <DataTable title="Purchase Orders" data={visible} columns={columns} searchKeys={['poNo', 'supplierName']} statusFilterKey="status" statusOptions={['Draft', 'Confirmed', 'Received', 'Cancelled']} />

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Create Purchase Order">
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold block mb-1">Supplier</label>
            <select value={supId} onChange={(e) => setSupId(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.companyName}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Product</label>
              <select value={prdId} onChange={(e) => setPrdId(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
                {products.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name} (Cost: {formatBDT(p.purchasePrice)})</option>)}
              </select>
            </div>
            <div><label className="font-semibold block mb-1">Quantity</label><input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="w-full px-3 py-2 border rounded-lg" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <button onClick={() => handleCreatePO(false)} className="px-4 py-2 rounded-lg border font-bold">Confirm PO</button>
            <button onClick={() => handleCreatePO(true)} className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-bold">Receive Goods Now</button>
          </div>
        </div>
      </Modal>
      {printDoc && <A4DocumentModal {...printDoc} />}
    </div>
  );
}

// ================== SALES RETURNS & CREDIT NOTES / PURCHASE RETURNS & DEBIT NOTES ==================
export function ReturnsModule({ kind }: { kind: 'sales' | 'credit-notes' | 'purchase' | 'debit-notes' }) {
  const { currentUser } = useAppStore();
  const salesReturns = useLiveQuery(() => db.salesReturns.toArray(), []) || [];
  const purchaseReturns = useLiveQuery(() => db.purchaseReturns.toArray(), []) || [];
  const [printDoc, setPrintDoc] = useState<PrintableDocProps | null>(null);

  if (kind === 'sales' || kind === 'credit-notes') {
    const list = kind === 'credit-notes' ? salesReturns.filter((r) => Boolean(r.creditNoteNo)) : salesReturns;
    const cols: ColumnDef<SalesReturn, unknown>[] = [
      { accessorKey: 'returnNo', header: 'Return #' },
      { accessorKey: 'creditNoteNo', header: 'Credit Note #', cell: ({ row }) => row.original.creditNoteNo || 'Pending' },
      { accessorKey: 'invoiceNo', header: 'Invoice #' },
      { accessorKey: 'customerName', header: 'Customer' },
      { accessorKey: 'totalAmount', header: 'Amount', cell: ({ row }) => <strong>{formatBDT(row.original.totalAmount)}</strong> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="flex gap-1">
            {row.original.creditNoteNo && (
              <button
                onClick={() =>
                  setPrintDoc({
                    open: true,
                    onClose: () => setPrintDoc(null),
                    docType: 'CREDIT NOTE',
                    docNumber: row.original.creditNoteNo!,
                    date: row.original.returnDate,
                    partyTitle: 'Credited To',
                    partyName: row.original.customerName,
                    items: row.original.items.map((it) => ({ sku: it.sku, description: `${it.productName} (${it.condition})`, qty: it.qty, unitPrice: it.unitPrice, total: it.lineTotal })),
                    summary: { subtotal: row.original.totalAmount, grandTotal: row.original.totalAmount },
                    notes: `Reference Invoice: ${row.original.invoiceNo} | ${row.original.reason}`,
                  })
                }
                className="p-1.5 rounded border hover:bg-slate-50"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
            )}
            {row.original.status === 'Pending' && (
              <button
                onClick={async () => {
                  await api.approveSalesReturn(row.original.id, true, currentUser);
                  Swal.fire('Approved!', 'Stock restored / quarantined & Credit Note issued.', 'success');
                }}
                className="px-2 py-1 text-[10px] rounded bg-emerald-600 text-white font-bold"
              >
                Approve Return
              </button>
            )}
          </div>
        ),
      },
    ];
    return (
      <div className="space-y-4">
        <PageHeader title={kind === 'credit-notes' ? 'Credit Notes' : 'Sales Returns & Credit Notes'} subtitle="Restores Good stock, routes Damaged/Expired to Quarantine, and updates customer ledger" />
        <DataTable title="Sales Returns" data={list} columns={cols} searchKeys={['returnNo', 'invoiceNo', 'customerName', 'creditNoteNo']} statusFilterKey="status" statusOptions={['Pending', 'Approved', 'Rejected']} />
        {printDoc && <A4DocumentModal {...printDoc} />}
      </div>
    );
  }

  const list = kind === 'debit-notes' ? purchaseReturns.filter((r) => Boolean(r.debitNoteNo)) : purchaseReturns;
  const cols: ColumnDef<PurchaseReturn, unknown>[] = [
    { accessorKey: 'returnNo', header: 'Return #' },
    { accessorKey: 'debitNoteNo', header: 'Debit Note #', cell: ({ row }) => row.original.debitNoteNo || 'Pending' },
    { accessorKey: 'poNo', header: 'PO #' },
    { accessorKey: 'supplierName', header: 'Supplier' },
    { accessorKey: 'totalAmount', header: 'Amount', cell: ({ row }) => <strong>{formatBDT(row.original.totalAmount)}</strong> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex gap-1">
          {row.original.status === 'Pending' && (
            <button
              onClick={async () => {
                await api.approvePurchaseReturn(row.original.id, true, currentUser);
                Swal.fire('Approved!', 'Stock reduced & Debit Note issued.', 'success');
              }}
              className="px-2 py-1 text-[10px] rounded bg-emerald-600 text-white font-bold"
            >
              Approve
            </button>
          )}
        </div>
      ),
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title={kind === 'debit-notes' ? 'Debit Notes' : 'Purchase Returns & Debit Notes'} subtitle="QC defective stock returns & supplier debit note adjustments" />
      <DataTable title="Purchase Returns" data={list} columns={cols} searchKeys={['returnNo', 'poNo', 'supplierName']} statusFilterKey="status" statusOptions={['Pending', 'Approved', 'Rejected']} />
    </div>
  );
}
