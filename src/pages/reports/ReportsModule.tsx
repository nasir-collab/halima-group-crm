import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ColumnDef } from '@tanstack/react-table';
import { db } from '@/db/database';
import { BD_BRANCHES } from '@/data/bdLocations';
import { Card, PageHeader } from '@/components/ui/Primitives';
import { DataTable } from '@/components/table/DataTable';
import { formatBDT, formatCompactBDT } from '@/utils/formatters';
import { exportToPDF } from '@/utils/exportUtils';
import { BarChart3, Download, Printer } from 'lucide-react';

export function ReportsModule({ reportType = 'executive-summary' }: { reportType?: string }) {
  const [dateFrom, setDateFrom] = useState(new Date(Date.now() - 365 * 86400000).toISOString().slice(0, 10));
  const [dateTo, setDateTo] = useState(new Date().toISOString().slice(0, 10));
  const [branchFilter, setBranchFilter] = useState('ALL');

  const data = useLiveQuery(async () => {
    const [customers, suppliers, invoices, pos, returns, expenses, products, distributors, retailers, salespersons, deliveries, campaigns] =
      await Promise.all([
        db.customers.toArray(),
        db.suppliers.toArray(),
        db.invoices.toArray(),
        db.purchaseOrders.toArray(),
        db.salesReturns.toArray(),
        db.expenses.toArray(),
        db.products.toArray(),
        db.distributors.toArray(),
        db.retailers.toArray(),
        db.salespersons.toArray(),
        db.deliveries.toArray(),
        db.whatsappCampaigns.toArray(),
      ]);
    return { customers, suppliers, invoices, pos, returns, expenses, products, distributors, retailers, salespersons, deliveries, campaigns };
  }, []);

  const computed = useMemo(() => {
    if (!data) return null;
    const invs = data.invoices.filter(
      (i) => i.status !== 'Draft' && i.status !== 'Cancelled' && i.invoiceDate >= dateFrom && i.invoiceDate <= dateTo && (branchFilter === 'ALL' || i.branchId === branchFilter)
    );
    const rets = data.returns.filter((r) => r.status === 'Approved' && r.returnDate >= dateFrom && r.returnDate <= dateTo);
    const exps = data.expenses.filter((e) => e.status === 'Approved' && e.date >= dateFrom && e.date <= dateTo && (branchFilter === 'ALL' || e.branchId === branchFilter));
    const pOrders = data.pos.filter((p) => p.status !== 'Draft' && p.status !== 'Cancelled' && p.orderDate >= dateFrom && p.orderDate <= dateTo);

    // 1. Sales Report by Customer
    const salesByCust = data.customers.slice(0, 150).map((c) => {
      const cInvs = invs.filter((i) => i.customerId === c.id);
      const cRets = rets.filter((r) => r.customerId === c.id);
      const gross = cInvs.reduce((s, i) => s + i.grandTotal, 0);
      const collected = cInvs.reduce((s, i) => s + i.amountPaid, 0);
      const outstanding = cInvs.reduce((s, i) => s + i.balanceDue, 0);
      const retAmt = cRets.reduce((s, r) => s + r.totalAmount, 0);
      return {
        id: c.id,
        customer: c.businessName,
        type: c.customerType,
        invoiceCount: cInvs.length,
        totalSales: gross,
        collected,
        outstanding,
        returns: retAmt,
        netSales: Math.max(0, gross - retAmt),
      };
    }).filter((r) => r.invoiceCount > 0);

    // 2. Purchase Report by Supplier
    const purchaseBySup = data.suppliers.map((sup) => {
      const sPOs = pOrders.filter((p) => p.supplierId === sup.id);
      return {
        id: sup.id,
        supplier: sup.companyName,
        poCount: sPOs.length,
        totalPurchases: sPOs.reduce((s, p) => s + p.grandTotal, 0),
        paid: sPOs.reduce((s, p) => s + p.amountPaid, 0),
        outstanding: sPOs.reduce((s, p) => s + p.balanceDue, 0),
      };
    }).filter((r) => r.poCount > 0);

    // 3. Profit & Loss
    const revenue = invs.reduce((s, i) => s + i.grandTotal, 0);
    const salesReturnsAmt = rets.reduce((s, r) => s + r.totalAmount, 0);
    const netRevenue = Math.max(0, revenue - salesReturnsAmt);
    const cogs = invs.reduce((s, i) => s + i.items.reduce((x, it) => x + it.qty * it.costPrice, 0), 0);
    const grossProfit = netRevenue - cogs;
    const grossMargin = netRevenue > 0 ? (grossProfit / netRevenue) * 100 : 0;
    const expByCatMap = new Map<string, number>();
    for (const e of exps) {
      expByCatMap.set(e.categoryName, (expByCatMap.get(e.categoryName) || 0) + e.amount);
    }
    const totalExpenses = exps.reduce((s, e) => s + e.amount, 0);
    const netProfit = grossProfit - totalExpenses;
    const netMargin = netRevenue > 0 ? (netProfit / netRevenue) * 100 : 0;

    // 4. Stock Report
    const stockReport = data.products.map((p) => ({
      id: p.id,
      sku: p.sku,
      product: p.name,
      category: p.categoryName,
      closingStock: p.currentStock,
      quarantine: p.quarantineStock,
      unitCost: p.purchasePrice,
      stockValue: p.currentStock * p.purchasePrice,
      alert: p.currentStock <= p.minStockLevel ? 'Low Stock' : 'Healthy',
    }));

    return {
      salesByCust,
      purchaseBySup,
      pl: {
        revenue,
        salesReturnsAmt,
        netRevenue,
        cogs,
        grossProfit,
        grossMargin,
        expByCat: Array.from(expByCatMap.entries()).map(([cat, amount]) => ({ cat, amount })),
        totalExpenses,
        netProfit,
        netMargin,
      },
      stockReport,
    };
  }, [data, dateFrom, dateTo, branchFilter]);

  if (!computed || !data) return null;

  const FilterBar = (
    <Card className="p-3.5 flex flex-wrap items-center gap-3 text-xs no-print">
      <div className="flex items-center gap-2">
        <span className="font-semibold text-slate-500">From:</span>
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-2.5 py-1.5 border rounded-lg" />
      </div>
      <div className="flex items-center gap-2">
        <span className="font-semibold text-slate-500">To:</span>
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-2.5 py-1.5 border rounded-lg" />
      </div>
      <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="px-2.5 py-1.5 border rounded-lg">
        <option value="ALL">All Branches</option>
        {BD_BRANCHES.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
      </select>
    </Card>
  );

  // PROFIT & LOSS REPORT
  if (reportType === 'profit-loss' || reportType === 'executive-summary') {
    const { pl } = computed;
    return (
      <div className="space-y-4">
        <PageHeader
          title={reportType === 'profit-loss' ? 'Profit & Loss Statement (Income Statement)' : 'Executive Financial & Operations Summary'}
          subtitle="Reconciled directly from posted invoices, COGS, approved returns & expenses"
          actions={
            <div className="flex gap-2">
              <button
                onClick={() =>
                  exportToPDF(
                    'Profit & Loss Statement',
                    'halima-profit-loss',
                    [
                      { item: 'Gross Sales Revenue', amount: formatBDT(pl.revenue) },
                      { item: 'Less: Sales Returns', amount: formatBDT(pl.salesReturnsAmt) },
                      { item: 'Net Revenue', amount: formatBDT(pl.netRevenue) },
                      { item: 'Less: Cost of Goods Sold (COGS)', amount: formatBDT(pl.cogs) },
                      { item: `Gross Profit (${pl.grossMargin.toFixed(1)}%)`, amount: formatBDT(pl.grossProfit) },
                      ...pl.expByCat.map((e) => ({ item: `Expense: ${e.cat}`, amount: formatBDT(e.amount) })),
                      { item: `Net Profit (${pl.netMargin.toFixed(1)}%)`, amount: formatBDT(pl.netProfit) },
                    ],
                    [
                      { header: 'Line Item', accessor: (r) => r.item },
                      { header: 'Amount (BDT)', accessor: (r) => r.amount },
                    ]
                  )
                }
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-bold"
              >
                <Download className="w-3.5 h-3.5 text-brand" /> PDF
              </button>
              <button onClick={() => window.print()} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
                <Printer className="w-3.5 h-3.5" /> Print Report
              </button>
            </div>
          }
        />
        {FilterBar}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <Card className="p-4"><p className="text-xs text-slate-500">Net Revenue</p><p className="text-2xl font-extrabold mt-1">{formatCompactBDT(pl.netRevenue)}</p></Card>
          <Card className="p-4"><p className="text-xs text-slate-500">Gross Profit ({pl.grossMargin.toFixed(1)}%)</p><p className="text-2xl font-extrabold text-blue-600 mt-1">{formatCompactBDT(pl.grossProfit)}</p></Card>
          <Card className="p-4"><p className="text-xs text-slate-500">Operating Expenses</p><p className="text-2xl font-extrabold text-amber-600 mt-1">{formatCompactBDT(pl.totalExpenses)}</p></Card>
          <Card className="p-4"><p className="text-xs text-slate-500">Net Profit ({pl.netMargin.toFixed(1)}%)</p><p className="text-2xl font-extrabold text-emerald-600 mt-1">{formatCompactBDT(pl.netProfit)}</p></Card>
        </div>
        <Card className="p-5">
          <h3 className="text-sm font-bold mb-3">Detailed Income Statement (BDT)</h3>
          <div className="divide-y text-xs">
            <div className="py-2 flex justify-between"><span>Gross Sales Revenue</span><span className="font-bold">{formatBDT(pl.revenue)}</span></div>
            <div className="py-2 flex justify-between text-red-600"><span>Less: Approved Sales Returns</span><span>-{formatBDT(pl.salesReturnsAmt)}</span></div>
            <div className="py-2 flex justify-between font-bold bg-slate-50 px-2"><span>Net Revenue</span><span>{formatBDT(pl.netRevenue)}</span></div>
            <div className="py-2 flex justify-between"><span>Less: Cost of Goods Sold (COGS)</span><span>-{formatBDT(pl.cogs)}</span></div>
            <div className="py-2 flex justify-between font-bold text-blue-700 bg-blue-50/40 px-2"><span>Gross Profit ({pl.grossMargin.toFixed(1)}% margin)</span><span>{formatBDT(pl.grossProfit)}</span></div>
            {pl.expByCat.map((e) => (
              <div key={e.cat} className="py-2 flex justify-between pl-4 text-slate-600"><span>Operating Expense — {e.cat}</span><span>-{formatBDT(e.amount)}</span></div>
            ))}
            <div className="py-3 flex justify-between text-base font-extrabold text-emerald-700 bg-emerald-50/60 px-2">
              <span>Net Profit ({pl.netMargin.toFixed(1)}% margin)</span>
              <span>{formatBDT(pl.netProfit)}</span>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  // PURCHASE REPORT
  if (reportType === 'purchases' || reportType === 'suppliers') {
    const cols: ColumnDef<(typeof computed.purchaseBySup)[0], unknown>[] = [
      { accessorKey: 'supplier', header: 'Supplier Company' },
      { accessorKey: 'poCount', header: 'PO Count' },
      { accessorKey: 'totalPurchases', header: 'Total Purchases', cell: ({ row }) => <strong>{formatBDT(row.original.totalPurchases)}</strong> },
      { accessorKey: 'paid', header: 'Paid', cell: ({ row }) => <span className="text-emerald-600">{formatBDT(row.original.paid)}</span> },
      { accessorKey: 'outstanding', header: 'Outstanding', cell: ({ row }) => <span className="text-amber-600 font-bold">{formatBDT(row.original.outstanding)}</span> },
    ];
    return (
      <div className="space-y-4">
        <PageHeader title="Supplier & Purchase Report" subtitle="Vendor-wise procurement volume, settlements & payables" />
        {FilterBar}
        <DataTable title="Purchase Report" data={computed.purchaseBySup} columns={cols} searchKeys={['supplier']} />
      </div>
    );
  }

  // STOCK REPORT
  if (reportType === 'stock' || reportType === 'products') {
    const cols: ColumnDef<(typeof computed.stockReport)[0], unknown>[] = [
      { accessorKey: 'sku', header: 'SKU' },
      { accessorKey: 'product', header: 'Product' },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'closingStock', header: 'Closing Stock' },
      { accessorKey: 'quarantine', header: 'Quarantine' },
      { accessorKey: 'unitCost', header: 'Unit Cost', cell: ({ row }) => formatBDT(row.original.unitCost) },
      { accessorKey: 'stockValue', header: 'Stock Value', cell: ({ row }) => <strong>{formatBDT(row.original.stockValue)}</strong> },
      { accessorKey: 'alert', header: 'Status' },
    ];
    return (
      <div className="space-y-4">
        <PageHeader title="Inventory Stock & Valuation Report" subtitle="Real-time SKU stock levels, quarantine & BDT cost valuation" />
        <DataTable title="Stock Report" data={computed.stockReport} columns={cols} searchKeys={['sku', 'product', 'category']} />
      </div>
    );
  }

  // DEFAULT: SALES / CUSTOMER / COLLECTION / OUTSTANDING / CUSTOM REPORT
  const salesCols: ColumnDef<(typeof computed.salesByCust)[0], unknown>[] = [
    { accessorKey: 'customer', header: 'Customer / Distributor' },
    { accessorKey: 'type', header: 'Type' },
    { accessorKey: 'invoiceCount', header: 'Invoices' },
    { accessorKey: 'totalSales', header: 'Total Sales', cell: ({ row }) => <strong>{formatBDT(row.original.totalSales)}</strong> },
    { accessorKey: 'collected', header: 'Collected', cell: ({ row }) => <span className="text-emerald-600 font-semibold">{formatBDT(row.original.collected)}</span> },
    { accessorKey: 'outstanding', header: 'Outstanding', cell: ({ row }) => <span className="text-brand font-bold">{formatBDT(row.original.outstanding)}</span> },
    { accessorKey: 'returns', header: 'Returns', cell: ({ row }) => formatBDT(row.original.returns) },
    { accessorKey: 'netSales', header: 'Net Sales', cell: ({ row }) => <strong>{formatBDT(row.original.netSales)}</strong> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title={`Business Intelligence — ${reportType.replace(/-/g, ' ').toUpperCase()}`} subtitle="Exportable to CSV, Excel, PDF & A4 Print" />
      {FilterBar}
      <DataTable title="Sales Intelligence Report" data={computed.salesByCust} columns={salesCols} searchKeys={['customer', 'type']} />
    </div>
  );
}
