import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ColumnDef } from '@tanstack/react-table';
import { db } from '@/db/database';
import { BD_ROUTES } from '@/data/bdLocations';
import { ApprovalRequest, Delivery, Driver, Expense, Salesperson, SupportTicket, Vehicle } from '@/types';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import { Card, Modal, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { DataTable } from '@/components/table/DataTable';
import { A4DocumentModal, PrintableDocProps } from '@/components/print/A4DocumentModal';
import { formatBDT, formatCompactBDT, formatDate } from '@/utils/formatters';
import { Plus, Printer, Truck, CheckCircle2, XCircle, Award, ShieldCheck, AlertTriangle } from 'lucide-react';
import Swal from 'sweetalert2';

// ================== DELIVERY & LOGISTICS ==================
export function DeliveryModule({
  mode = 'dashboard',
}: {
  mode?: 'dashboard' | 'new' | 'schedule' | 'pending' | 'dispatched' | 'completed' | 'routes' | 'drivers' | 'vehicles' | 'challans' | 'cash' | 'failed' | 'tracking';
}) {
  const { currentUser } = useAppStore();
  const deliveries = useLiveQuery(() => db.deliveries.toArray(), []) || [];
  const drivers = useLiveQuery(() => db.drivers.toArray(), []) || [];
  const vehicles = useLiveQuery(() => db.vehicles.toArray(), []) || [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];

  const [createOpen, setCreateOpen] = useState(mode === 'new');
  const [driverId, setDriverId] = useState('drv-001');
  const [routeId, setRouteId] = useState('rt-01');
  const [selectedInvIds, setSelectedInvIds] = useState<string[]>([]);
  const [printDoc, setPrintDoc] = useState<PrintableDocProps | null>(null);

  const unassignedInvoices = useMemo(() => {
    const activeAssigned = new Set(deliveries.filter((d) => d.status === 'Pending' || d.status === 'Dispatched').flatMap((d) => d.invoiceIds));
    return invoices.filter((i) => i.status !== 'Draft' && i.status !== 'Cancelled' && !activeAssigned.has(i.id)).slice(0, 60);
  }, [invoices, deliveries]);

  const handleCreateDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    const drv = drivers.find((d) => d.id === driverId);
    const rt = BD_ROUTES.find((r) => r.id === routeId);
    const stops = selectedInvIds.map((id, idx) => {
      const inv = invoices.find((i) => i.id === id)!;
      const cust = customers.find((c) => c.id === inv.customerId);
      return {
        sequence: idx + 1,
        invoiceId: inv.id,
        invoiceNo: inv.invoiceNo,
        customerId: inv.customerId,
        customerName: inv.customerName,
        address: cust?.address || 'Bangladesh',
        phone: cust?.phone || '+880 17XX-XXXXXX',
        balanceDue: inv.balanceDue,
        cashCollected: 0,
        delivered: false,
      };
    });
    try {
      const del = await api.createDelivery(
        {
          driverId,
          driverName: drv?.name,
          vehicleNo: drv?.vehicleNumber,
          routeId,
          routeName: rt?.name,
          invoiceIds: selectedInvIds,
          stops,
        },
        currentUser
      );
      setCreateOpen(false);
      setSelectedInvIds([]);
      Swal.fire('Delivery Scheduled!', `${del.deliveryNo} / Challan ${del.challanNo} created.`, 'success');
    } catch (err) {
      Swal.fire('Assignment Blocked', (err as Error).message, 'error');
    }
  };

  if (mode === 'drivers') {
    const cols: ColumnDef<Driver, unknown>[] = [
      { accessorKey: 'driverCode', header: 'Code' },
      { accessorKey: 'name', header: 'Driver Name' },
      { accessorKey: 'phone', header: 'Phone' },
      { accessorKey: 'vehicleNumber', header: 'Vehicle #' },
      { accessorKey: 'vehicleType', header: 'Type' },
      { accessorKey: 'deliveriesCompleted', header: 'Deliveries' },
      { accessorKey: 'cashCollectedTotal', header: 'Cash Collected', cell: ({ row }) => formatBDT(row.original.cashCollectedTotal) },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ];
    return (
      <div className="space-y-4">
        <PageHeader title="Driver Management" subtitle="25 fleet drivers with licence expiry & cash collection tracking" />
        <DataTable title="Drivers" data={drivers} columns={cols} searchKeys={['driverCode', 'name', 'vehicleNumber', 'phone']} statusFilterKey="status" statusOptions={['Active', 'On Trip', 'Off Duty']} />
      </div>
    );
  }

  if (mode === 'vehicles') {
    const cols: ColumnDef<Vehicle, unknown>[] = [
      { accessorKey: 'regNo', header: 'Registration #' },
      { accessorKey: 'type', header: 'Vehicle Type' },
      { accessorKey: 'capacityKg', header: 'Capacity (Kg)' },
      { accessorKey: 'fuelType', header: 'Fuel' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ];
    return (
      <div className="space-y-4">
        <PageHeader title="Fleet & Vehicle Management" subtitle="30 commercial delivery vehicles across Bangladesh corridors" />
        <DataTable title="Vehicles" data={vehicles} columns={cols} searchKeys={['regNo', 'type']} statusFilterKey="status" statusOptions={['Available', 'Dispatched', 'Maintenance']} />
      </div>
    );
  }

  if (mode === 'routes') {
    return (
      <div className="space-y-4">
        <PageHeader title="Delivery Routes" subtitle="20 nationwide wholesale & retail distribution corridors" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {BD_ROUTES.map((r) => (
            <Card key={r.id} className="p-4">
              <p className="text-[11px] font-bold text-brand">{r.code}</p>
              <h4 className="font-bold text-sm mt-0.5">{r.name}</h4>
              <p className="text-xs text-slate-500 mt-1">{r.stopsCount} Avg Stops • {r.distanceKm} km</p>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const visibleDeliveries = useMemo(() => {
    if (mode === 'pending') return deliveries.filter((d) => d.status === 'Pending');
    if (mode === 'dispatched') return deliveries.filter((d) => d.status === 'Dispatched');
    if (mode === 'completed') return deliveries.filter((d) => d.status === 'Delivered');
    if (mode === 'failed') return deliveries.filter((d) => d.status === 'Cancelled');
    return deliveries;
  }, [deliveries, mode]);

  const cols: ColumnDef<Delivery, unknown>[] = [
    { accessorKey: 'deliveryNo', header: 'Delivery #' },
    { accessorKey: 'challanNo', header: 'Challan #' },
    { accessorKey: 'driverName', header: 'Driver / Vehicle', cell: ({ row }) => <span>{row.original.driverName} <span className="text-slate-400">({row.original.vehicleNo})</span></span> },
    { accessorKey: 'routeName', header: 'Route' },
    { accessorKey: 'deliveryDate', header: 'Date', cell: ({ row }) => formatDate(row.original.deliveryDate) },
    { accessorKey: 'totalCashCollected', header: 'Cash Collected', cell: ({ row }) => formatBDT(row.original.totalCashCollected) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => {
        const d = row.original;
        return (
          <div className="flex gap-1">
            <button
              onClick={() => {
                const challanItems = d.stops.flatMap((stop) => {
                  const inv = invoices.find((i) => i.id === stop.invoiceId);
                  return (inv?.items || []).map((it) => ({
                    sku: `${stop.invoiceNo} / ${it.sku}`,
                    description: `${stop.customerName} — ${it.productName}`,
                    qty: it.qty,
                    unitPrice: it.unitPrice,
                    total: it.lineTotal,
                  }));
                });
                const totalDue = d.stops.reduce((s, x) => s + x.balanceDue, 0);
                setPrintDoc({
                  open: true,
                  onClose: () => setPrintDoc(null),
                  docType: 'DELIVERY CHALLAN',
                  docNumber: d.challanNo,
                  date: d.deliveryDate,
                  partyTitle: 'Delivery Route',
                  partyName: d.routeName,
                  driverInfo: { name: d.driverName, vehicleNo: d.vehicleNo, route: d.routeName },
                  items: challanItems,
                  summary: { subtotal: totalDue, grandTotal: totalDue, balanceDue: totalDue },
                  notes: `Delivery Ref: ${d.deliveryNo} | Stops: ${d.stops.length}`,
                });
              }}
              className="p-1.5 rounded border hover:bg-slate-50"
              title="Print Delivery Challan"
            >
              <Printer className="w-3.5 h-3.5 text-brand" />
            </button>
            {d.status === 'Pending' && (
              <button onClick={() => api.updateDeliveryStatus(d.id, 'Dispatched', 0, '', currentUser)} className="px-2 py-1 text-[10px] rounded bg-blue-600 text-white font-bold">
                Dispatch
              </button>
            )}
            {d.status === 'Dispatched' && (
              <button
                onClick={async () => {
                  const cash = d.stops.reduce((s, x) => s + x.balanceDue, 0);
                  await api.updateDeliveryStatus(d.id, 'Delivered', cash, 'Signed POD & Cash Collected', currentUser);
                  Swal.fire('Delivered!', 'Delivery marked Delivered with POD.', 'success');
                }}
                className="px-2 py-1 text-[10px] rounded bg-emerald-600 text-white font-bold"
              >
                Mark Delivered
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
        title="Delivery, Fleet & Challans"
        subtitle="Multi-invoice delivery scheduling (duplicate assignment protected) with A4 Delivery Challans"
        actions={<button onClick={() => setCreateOpen(true)} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">+ Create Delivery</button>}
      />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-3.5"><p className="text-[11px] text-slate-500">Pending</p><p className="text-xl font-extrabold text-amber-600">{deliveries.filter((d) => d.status === 'Pending').length}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-slate-500">Dispatched</p><p className="text-xl font-extrabold text-blue-600">{deliveries.filter((d) => d.status === 'Dispatched').length}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-slate-500">Completed</p><p className="text-xl font-extrabold text-emerald-600">{deliveries.filter((d) => d.status === 'Delivered').length}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-slate-500">Cash Collected</p><p className="text-xl font-extrabold text-brand">{formatCompactBDT(deliveries.reduce((s, d) => s + d.totalCashCollected, 0))}</p></Card>
      </div>
      <DataTable title="Deliveries" data={visibleDeliveries} columns={cols} searchKeys={['deliveryNo', 'challanNo', 'driverName', 'routeName']} statusFilterKey="status" statusOptions={['Pending', 'Dispatched', 'Delivered', 'Cancelled']} />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Delivery & Generate Challan" maxWidth="max-w-3xl">
        <form onSubmit={handleCreateDelivery} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Driver & Vehicle</label>
              <select value={driverId} onChange={(e) => setDriverId(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
                {drivers.map((d) => <option key={d.id} value={d.id}>{d.name} — {d.vehicleNumber} ({d.vehicleType})</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Route</label>
              <select value={routeId} onChange={(e) => setRouteId(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
                {BD_ROUTES.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="font-semibold block mb-1">Select Unassigned Invoices ({selectedInvIds.length} selected)</label>
            <div className="max-h-56 overflow-y-auto border rounded-xl divide-y">
              {unassignedInvoices.map((inv) => {
                const checked = selectedInvIds.includes(inv.id);
                return (
                  <label key={inv.id} className="flex items-center justify-between p-2.5 cursor-pointer hover:bg-slate-50">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => setSelectedInvIds((p) => (checked ? p.filter((x) => x !== inv.id) : [...p, inv.id]))}
                      />
                      <strong>{inv.invoiceNo}</strong> — {inv.customerName}
                    </span>
                    <span className="font-bold">{formatBDT(inv.grandTotal)}</span>
                  </label>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand text-white font-bold">Schedule Delivery & Challan</button>
          </div>
        </form>
      </Modal>
      {printDoc && <A4DocumentModal {...printDoc} />}
    </div>
  );
}

// ================== EXPENSE & BUDGET MANAGEMENT ==================
export function ExpenseModule({ mode = 'all' }: { mode?: 'dashboard' | 'all' | 'new' | 'categories' | 'budgets' | 'approvals' | 'reports' }) {
  const { currentUser } = useAppStore();
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) || [];
  const categories = useLiveQuery(() => db.expenseCategories.toArray(), []) || [];
  const [formOpen, setFormOpen] = useState(mode === 'new');
  const [form, setForm] = useState<Partial<Expense>>({
    categoryId: 'ecat-01',
    amount: 12000,
    taxAmount: 600,
    paymentMethod: 'Cash',
    vendor: 'Padma Oil Station',
    comments: '',
    date: new Date().toISOString().slice(0, 10),
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === form.categoryId);
    const saved = await api.saveExpense({ ...form, categoryName: cat?.name }, currentUser);
    setFormOpen(false);
    Swal.fire('Expense Recorded', `${saved.expenseNo} (${saved.status})`, 'success');
  };

  if (mode === 'categories' || mode === 'budgets' || mode === 'dashboard') {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Expense Categories & Budget Utilization"
          subtitle="Monthly & annual BDT budget tracking with automatic overspend alerts"
          actions={<button onClick={() => setFormOpen(true)} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">+ Add Expense</button>}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {categories.map((cat) => {
            const actual = expenses.filter((e) => e.categoryId === cat.id && e.status === 'Approved').reduce((s, e) => s + e.amount, 0);
            const pct = cat.annualBudget > 0 ? Math.round((actual / cat.annualBudget) * 100) : 0;
            const exceeded = actual > cat.annualBudget;
            return (
              <Card key={cat.id} className="p-4 space-y-2.5">
                <div className="flex justify-between items-start">
                  <h4 className="font-bold text-sm">{cat.name}</h4>
                  {exceeded && <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">Budget Exceeded</span>}
                </div>
                <p className="text-xs text-slate-500">{cat.description}</p>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className={`h-full ${exceeded ? 'bg-red-600' : 'bg-brand'}`} style={{ width: `${Math.min(100, pct)}%` }} />
                </div>
                <div className="flex justify-between text-xs">
                  <span>Actual: <strong>{formatCompactBDT(actual)}</strong></span>
                  <span>Budget: <strong>{formatCompactBDT(cat.annualBudget)}</strong> ({pct}%)</span>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  const visible = mode === 'approvals' ? expenses.filter((e) => e.status === 'Pending') : expenses;
  const cols: ColumnDef<Expense, unknown>[] = [
    { accessorKey: 'expenseNo', header: 'Expense #' },
    { accessorKey: 'categoryName', header: 'Category' },
    { accessorKey: 'vendor', header: 'Vendor' },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: 'amount', header: 'Amount', cell: ({ row }) => <strong>{formatBDT(row.original.amount)}</strong> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) =>
        row.original.status === 'Pending' ? (
          <div className="flex gap-1">
            <button onClick={() => db.expenses.update(row.original.id, { status: 'Approved' })} className="px-2 py-1 text-[10px] rounded bg-emerald-600 text-white font-bold">Approve</button>
            <button
              onClick={async () => {
                const { value } = await Swal.fire({ title: 'Rejection Reason Required', input: 'text', inputPlaceholder: 'Enter reason...' });
                if (value) await db.expenses.update(row.original.id, { status: 'Rejected', rejectionReason: value });
              }}
              className="px-2 py-1 text-[10px] rounded bg-red-600 text-white font-bold"
            >
              Reject
            </button>
          </div>
        ) : (
          <span className="text-[11px] text-slate-400">{row.original.rejectionReason || 'Processed'}</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Expense Management" subtitle="Operational vouchers, receipt tracking & approval rules" actions={<button onClick={() => setFormOpen(true)} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">+ Add Expense</button>} />
      <DataTable title="Expenses" data={visible} columns={cols} searchKeys={['expenseNo', 'categoryName', 'vendor']} statusFilterKey="status" statusOptions={['Pending', 'Approved', 'Rejected']} />
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Record New Expense">
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Category</label>
              <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div><label className="font-semibold block mb-1">Amount (BDT) *</label><input type="number" min={1} required value={form.amount || 0} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Vendor</label><input value={form.vendor || ''} onChange={(e) => setForm({ ...form, vendor: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Date</label><input type="date" value={form.date || ''} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div className="col-span-2"><label className="font-semibold block mb-1">Comments</label><input value={form.comments || ''} onChange={(e) => setForm({ ...form, comments: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
          </div>
          <div className="flex justify-end gap-2"><button type="submit" className="px-4 py-2 rounded-lg bg-brand text-white font-bold">Submit Expense</button></div>
        </form>
      </Modal>
    </div>
  );
}

// ================== SALES TEAM PERFORMANCE & COMMISSIONS ==================
export function SalesTeamModule({ mode = 'performance' }: { mode?: string }) {
  const salespersons = useLiveQuery(() => db.salespersons.toArray(), []) || [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) || [];
  const payouts = useLiveQuery(() => db.commissionPayouts.toArray(), []) || [];
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [spId, setSpId] = useState('sp-001');
  const [amount, setAmount] = useState(15000);

  const metrics = useMemo(() => {
    return salespersons.map((sp) => {
      const spInvs = invoices.filter((i) => i.salespersonId === sp.id && i.status !== 'Draft' && i.status !== 'Cancelled');
      const totalSales = spInvs.reduce((s, i) => s + i.grandTotal, 0);
      const collected = spInvs.reduce((s, i) => s + i.amountPaid, 0);
      const earnedCommission = Math.round(collected * (sp.commissionRate / 100));
      const paidCommission = payouts.filter((p) => p.salespersonId === sp.id).reduce((s, p) => s + p.amount, 0);
      return {
        ...sp,
        invoiceCount: spInvs.length,
        totalSales,
        collected,
        collectionPct: totalSales > 0 ? Math.round((collected / totalSales) * 100) : 0,
        achievementPct: sp.monthlyTarget > 0 ? Math.min(150, Math.round((totalSales / (sp.monthlyTarget * 6)) * 100)) : 0,
        earnedCommission,
        paidCommission,
        balanceCommission: earnedCommission - paidCommission,
      };
    });
  }, [salespersons, invoices, payouts]);

  const cols: ColumnDef<(typeof metrics)[0], unknown>[] = [
    { accessorKey: 'empCode', header: 'Emp #' },
    {
      accessorKey: 'name',
      header: 'Salesperson',
      cell: ({ row }) => (
        <div>
          <p className="font-bold">{row.original.name}</p>
          <p className="text-[10px] text-slate-400">{row.original.designation}</p>
        </div>
      ),
    },
    { accessorKey: 'invoiceCount', header: 'Invoices' },
    { accessorKey: 'totalSales', header: 'Total Sales', cell: ({ row }) => <strong>{formatCompactBDT(row.original.totalSales)}</strong> },
    { accessorKey: 'collected', header: 'Collected', cell: ({ row }) => <span className="text-emerald-600 font-semibold">{formatCompactBDT(row.original.collected)} ({row.original.collectionPct}%)</span> },
    {
      accessorKey: 'achievementPct',
      header: 'Target Progress',
      cell: ({ row }) => (
        <div className="w-28">
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-brand" style={{ width: `${Math.min(100, row.original.achievementPct)}%` }} />
          </div>
          <span className="text-[10px] font-bold">{row.original.achievementPct}%</span>
        </div>
      ),
    },
    { accessorKey: 'earnedCommission', header: 'Earned Comm.', cell: ({ row }) => formatBDT(row.original.earnedCommission) },
    { accessorKey: 'paidCommission', header: 'Paid', cell: ({ row }) => formatBDT(row.original.paidCommission) },
    { accessorKey: 'balanceCommission', header: 'Balance', cell: ({ row }) => <strong className="text-brand">{formatBDT(row.original.balanceCommission)}</strong> },
    { accessorKey: 'attendanceToday', header: 'Attendance', cell: ({ row }) => <StatusBadge status={row.original.attendanceToday} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sales Team Performance & Commissions"
        subtitle="50 field reps, area managers & regional heads with paid-invoice commission reconciliation"
        actions={<button onClick={() => setPayoutOpen(true)} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">+ Record Commission Payout</button>}
      />
      <DataTable title="Salespersons" data={metrics} columns={cols} searchKeys={['empCode', 'name', 'designation']} statusFilterKey="attendanceToday" statusOptions={['Present', 'Field Visit', 'Leave']} />
      <Modal open={payoutOpen} onClose={() => setPayoutOpen(false)} title="Record Commission Payout">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const sp = salespersons.find((s) => s.id === spId);
            await db.commissionPayouts.put({
              id: `cp-${Date.now()}`,
              payoutNo: `COM-${Date.now().toString().slice(-6)}`,
              salespersonId: spId,
              salespersonName: sp?.name || 'Salesperson',
              periodLabel: 'Current Month',
              amount,
              paymentDate: new Date().toISOString().slice(0, 10),
              method: 'Bank Transfer',
              referenceNo: `COM-TXN-${Date.now().toString().slice(-4)}`,
            });
            setPayoutOpen(false);
            Swal.fire('Payout Recorded!', 'Commission balance updated.', 'success');
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="font-semibold block mb-1">Salesperson</label>
            <select value={spId} onChange={(e) => setSpId(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
              {salespersons.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.designation})</option>)}
            </select>
          </div>
          <div><label className="font-semibold block mb-1">Payout Amount (BDT)</label><input type="number" min={100} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full px-3 py-2 border rounded-lg" /></div>
          <div className="flex justify-end"><button type="submit" className="px-4 py-2 rounded-lg bg-brand text-white font-bold">Record Payout</button></div>
        </form>
      </Modal>
    </div>
  );
}

// ================== SUPPORT & APPROVAL CENTER ==================
export function SupportAndApprovalsModule({ area, filterType }: { area: 'support' | 'approvals'; filterType?: string }) {
  const { currentUser } = useAppStore();
  const tickets = useLiveQuery(() => db.supportTickets.toArray(), []) || [];
  const approvals = useLiveQuery(() => db.approvals.toArray(), []) || [];
  const [ticketOpen, setTicketOpen] = useState(false);
  const [tForm, setTForm] = useState<Partial<SupportTicket>>({ customerName: '', customerType: 'Retailer', category: 'Warranty Claim', priority: 'Medium', description: '' });

  if (area === 'support') {
    const visibleTickets =
      filterType === 'warranty'
        ? tickets.filter((t) => t.category === 'Warranty Claim')
        : filterType === 'escalations'
        ? tickets.filter((t) => t.status === 'Escalated' || t.priority === 'Urgent')
        : tickets;
    const cols: ColumnDef<SupportTicket, unknown>[] = [
      { accessorKey: 'ticketNo', header: 'Ticket #' },
      { accessorKey: 'customerName', header: 'Customer' },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'productName', header: 'Product' },
      { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <StatusBadge status={row.original.priority} /> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) =>
          row.original.status !== 'Resolved' && (
            <button onClick={() => db.supportTickets.update(row.original.id, { status: 'Resolved' })} className="px-2 py-1 text-[10px] rounded bg-emerald-600 text-white font-bold">
              Resolve
            </button>
          ),
      },
    ];
    return (
      <div className="space-y-4">
        <PageHeader title="Customer Support & Warranty Desk" subtitle="Complaints, 12-month product warranty claims & replacement tickets" actions={<button onClick={() => setTicketOpen(true)} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">+ Create Ticket</button>} />
        <DataTable title="Support Tickets" data={visibleTickets} columns={cols} searchKeys={['ticketNo', 'customerName', 'category', 'productName']} statusFilterKey="status" statusOptions={['Open', 'In Progress', 'Escalated', 'Resolved']} />
        <Modal open={ticketOpen} onClose={() => setTicketOpen(false)} title="Create Support / Warranty Ticket">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const count = await db.supportTickets.count();
              await db.supportTickets.put({
                id: `tkt-${Date.now()}`,
                ticketNo: `TKT-2026-${String(count + 1).padStart(4, '0')}`,
                customerName: tForm.customerName || 'Retail Partner',
                customerType: tForm.customerType || 'Retailer',
                phone: '+880 17XX-XXXXXX',
                category: tForm.category || 'Warranty Claim',
                priority: tForm.priority || 'Medium',
                status: 'Open',
                assignedTo: 'Sadia Afrin',
                description: tForm.description || '',
                createdAt: new Date().toISOString().slice(0, 10),
              });
              setTicketOpen(false);
              Swal.fire('Ticket Logged', 'Support ticket assigned to desk.', 'success');
            }}
            className="space-y-3 text-xs"
          >
            <div><label className="font-semibold block mb-1">Customer / Shop Name *</label><input required value={tForm.customerName || ''} onChange={(e) => setTForm({ ...tForm, customerName: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="font-semibold block mb-1">Category</label><select value={tForm.category} onChange={(e) => setTForm({ ...tForm, category: e.target.value as SupportTicket['category'] })} className="w-full px-3 py-2 border rounded-lg"><option>Warranty Claim</option><option>Replacement</option><option>Complaint</option><option>Delivery Issue</option></select></div>
              <div><label className="font-semibold block mb-1">Priority</label><select value={tForm.priority} onChange={(e) => setTForm({ ...tForm, priority: e.target.value as SupportTicket['priority'] })} className="w-full px-3 py-2 border rounded-lg"><option>Low</option><option>Medium</option><option>High</option><option>Urgent</option></select></div>
            </div>
            <div><label className="font-semibold block mb-1">Description</label><textarea value={tForm.description || ''} onChange={(e) => setTForm({ ...tForm, description: e.target.value })} className="w-full px-3 py-2 border rounded-lg" rows={3} /></div>
            <div className="flex justify-end"><button type="submit" className="px-4 py-2 rounded-lg bg-brand text-white font-bold">Submit Ticket</button></div>
          </form>
        </Modal>
      </div>
    );
  }

  // Approval Center
  const visibleApprovals = useMemo(() => {
    if (filterType === 'Approved' || filterType === 'Rejected') return approvals.filter((a) => a.status === filterType);
    if (filterType && filterType !== 'ALL') return approvals.filter((a) => a.type === filterType);
    return approvals;
  }, [approvals, filterType]);

  const aprCols: ColumnDef<ApprovalRequest, unknown>[] = [
    { accessorKey: 'requestNo', header: 'Request #' },
    { accessorKey: 'type', header: 'Approval Type' },
    { accessorKey: 'title', header: 'Subject' },
    { accessorKey: 'requestedBy', header: 'Requested By' },
    { accessorKey: 'amount', header: 'Amount / Limit', cell: ({ row }) => <strong>{formatBDT(row.original.amount)}</strong> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Decision',
      cell: ({ row }) =>
        row.original.status === 'Pending' ? (
          <div className="flex gap-1">
            <button
              onClick={async () => {
                await api.processApproval(row.original.id, true, 'Approved via Approval Center', currentUser);
                Swal.fire('Approved!', `${row.original.requestNo} approved and applied.`, 'success');
              }}
              className="px-2.5 py-1 text-[10px] rounded bg-emerald-600 text-white font-bold"
            >
              Approve
            </button>
            <button
              onClick={async () => {
                const { value } = await Swal.fire({ title: 'Rejection Reason', input: 'text', inputPlaceholder: 'Provide reason...' });
                if (value) await api.processApproval(row.original.id, false, value, currentUser);
              }}
              className="px-2.5 py-1 text-[10px] rounded bg-red-600 text-white font-bold"
            >
              Reject
            </button>
          </div>
        ) : (
          <span className="text-[11px] text-slate-400">{row.original.reviewedBy || 'Reviewed'}</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Enterprise Approval Center" subtitle="Unified management sign-off for distributors, retailers, credit limits, returns & expenses" />
      <DataTable title="Approvals" data={visibleApprovals} columns={aprCols} searchKeys={['requestNo', 'type', 'title', 'requestedBy']} statusFilterKey="status" statusOptions={['Pending', 'Approved', 'Rejected']} />
    </div>
  );
}
