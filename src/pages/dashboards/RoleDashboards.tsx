import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { db } from '@/db/database';
import { Card, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { formatBDT, formatCompactBDT } from '@/utils/formatters';
import { TrendingUp, Building2, Landmark, Boxes, MessageCircle, ArrowRight } from 'lucide-react';

export function SalesDashboard() {
  const navigate = useNavigate();
  const data = useLiveQuery(async () => {
    const [invoices, orders, quotations, leads, salespersons] = await Promise.all([
      db.invoices.toArray(),
      db.salesOrders.toArray(),
      db.quotations.toArray(),
      db.leads.toArray(),
      db.salespersons.toArray(),
    ]);
    return { invoices, orders, quotations, leads, salespersons };
  }, []);
  if (!data) return null;

  const posted = data.invoices.filter((i) => i.status !== 'Draft' && i.status !== 'Cancelled');
  const totalSales = posted.reduce((s, i) => s + i.grandTotal, 0);
  const collected = posted.reduce((s, i) => s + i.amountPaid, 0);
  const quoteAccepted = data.quotations.filter((q) => q.status === 'Accepted').length;

  const stageCounts = ['New', 'Contacted', 'Qualified', 'Proposal Sent', 'Negotiation', 'Converted', 'Lost'].map((st) => ({
    stage: st,
    count: data.leads.filter((l) => l.stage === st).length,
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sales Dashboard"
        subtitle="Pipeline velocity, quotations, orders, and field sales performance"
        actions={
          <button onClick={() => navigate('/sales/invoices/new')} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
            + Create Invoice
          </button>
        }
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4"><p className="text-xs text-slate-500">Total B2B Sales</p><p className="text-2xl font-extrabold mt-1">{formatCompactBDT(totalSales)}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Total Collected</p><p className="text-2xl font-extrabold text-emerald-600 mt-1">{formatCompactBDT(collected)}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Sales Orders</p><p className="text-2xl font-extrabold mt-1">{data.orders.length.toLocaleString()}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Accepted Quotations</p><p className="text-2xl font-extrabold text-brand mt-1">{quoteAccepted} / {data.quotations.length}</p></Card>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-brand" /> Lead Pipeline Funnel</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageCounts}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="stage" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#ED1C24" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-4">
          <h3 className="text-sm font-bold mb-3">Top Sales Representatives</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {data.salespersons.slice(0, 7).map((sp) => (
              <div key={sp.id} className="py-2 flex items-center justify-between">
                <div>
                  <p className="font-bold">{sp.name}</p>
                  <p className="text-[11px] text-slate-500">{sp.designation}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-brand">{formatCompactBDT(sp.monthlyTarget)}</p>
                  <StatusBadge status={sp.attendanceToday} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function DistributionDashboard() {
  const navigate = useNavigate();
  const data = useLiveQuery(async () => {
    const [distributors, retailers, orders] = await Promise.all([
      db.distributors.toArray(),
      db.retailers.toArray(),
      db.salesOrders.toArray(),
    ]);
    return { distributors, retailers, orders };
  }, []);
  if (!data) return null;

  const activeDists = data.distributors.filter((d) => d.status === 'Active');
  const pendingDists = data.distributors.filter((d) => d.status === 'Pending');
  const consolidatedOrders = data.orders.filter((o) => o.orderLevel === 'Distributor-Consolidated');

  return (
    <div className="space-y-5">
      <PageHeader
        title="Distribution Dashboard"
        subtitle="Distributor onboarding health, retailer mapping & consolidated channel orders"
        actions={
          <button onClick={() => navigate('/distributors/onboarding')} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
            + New Distributor Application
          </button>
        }
      />
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card className="p-4"><p className="text-xs text-slate-500">Active Distributors</p><p className="text-2xl font-extrabold mt-1">{activeDists.length}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Pending Onboarding</p><p className="text-2xl font-extrabold text-amber-600 mt-1">{pendingDists.length}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Mapped Retailers</p><p className="text-2xl font-extrabold text-blue-600 mt-1">{data.retailers.length.toLocaleString()}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Consolidated Orders</p><p className="text-2xl font-extrabold text-brand mt-1">{consolidatedOrders.length}</p></Card>
      </div>
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold flex items-center gap-2"><Building2 className="w-4 h-4 text-brand" /> Onboarding Pipeline Snapshot</h3>
          <button onClick={() => navigate('/distributors/pipeline')} className="text-xs text-brand font-semibold inline-flex items-center gap-1">
            Open Kanban <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {['New Application', 'Document Pending', 'Field Verification', 'Management Approval'].map((st) => (
            <div key={st} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <p className="text-slate-500">{st}</p>
              <p className="text-xl font-extrabold mt-1">{data.distributors.filter((d) => d.stage === st).length}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function FinanceDashboard() {
  const navigate = useNavigate();
  const data = useLiveQuery(async () => {
    const [customers, suppliers, payments, supplierPayments, expenses] = await Promise.all([
      db.customers.toArray(),
      db.suppliers.toArray(),
      db.customerPayments.toArray(),
      db.supplierPayments.toArray(),
      db.expenses.toArray(),
    ]);
    return { customers, suppliers, payments, supplierPayments, expenses };
  }, []);
  if (!data) return null;

  const ar = data.customers.reduce((s, c) => s + c.currentBalance, 0);
  const ap = data.suppliers.reduce((s, sp) => s + sp.currentBalance, 0);
  const clearedIn = data.payments.filter((p) => p.status === 'Cleared').reduce((s, p) => s + p.amount, 0);
  const paidOut = data.supplierPayments.filter((p) => p.status === 'Cleared').reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Finance Dashboard"
        subtitle="Accounts receivable, accounts payable, cash flow & cleared settlements"
        actions={
          <button onClick={() => navigate('/finance/payments-received')} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
            + Record Customer Receipt
          </button>
        }
      />
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card className="p-4"><p className="text-xs text-slate-500">Accounts Receivable</p><p className="text-2xl font-extrabold text-emerald-600 mt-1">{formatCompactBDT(ar)}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Accounts Payable</p><p className="text-2xl font-extrabold text-amber-600 mt-1">{formatCompactBDT(ap)}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Cleared Receipts</p><p className="text-2xl font-extrabold mt-1">{formatCompactBDT(clearedIn)}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Supplier Payments</p><p className="text-2xl font-extrabold text-brand mt-1">{formatCompactBDT(paidOut)}</p></Card>
      </div>
      <Card className="p-4">
        <h3 className="text-sm font-bold mb-2 flex items-center gap-2"><Landmark className="w-4 h-4 text-brand" /> Top Outstanding Customer Balances</h3>
        <div className="divide-y divide-slate-100 text-xs">
          {[...data.customers].sort((a, b) => b.currentBalance - a.currentBalance).slice(0, 8).map((c) => (
            <div key={c.id} className="py-2 flex items-center justify-between">
              <div>
                <p className="font-bold">{c.businessName}</p>
                <p className="text-[11px] text-slate-500">{c.customerCode} • Credit Limit {formatBDT(c.creditLimit)}</p>
              </div>
              <span className="font-bold text-brand">{formatBDT(c.currentBalance)}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function InventoryDashboard() {
  const navigate = useNavigate();
  const data = useLiveQuery(async () => {
    const [products, batches, adjustments] = await Promise.all([
      db.products.toArray(),
      db.batches.toArray(),
      db.stockAdjustments.toArray(),
    ]);
    return { products, batches, adjustments };
  }, []);
  if (!data) return null;

  const totalUnits = data.products.reduce((s, p) => s + p.currentStock, 0);
  const stockVal = data.products.reduce((s, p) => s + p.currentStock * p.purchasePrice, 0);
  const lowStock = data.products.filter((p) => p.currentStock <= p.minStockLevel);
  const expiredBatches = data.batches.filter((b) => b.status === 'Expired');

  return (
    <div className="space-y-5">
      <PageHeader
        title="Inventory Dashboard"
        subtitle="FIFO & Earliest-Expiry batch control across 5 Bangladesh depots"
        actions={
          <button onClick={() => navigate('/inventory/adjustments')} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
            + Stock Adjustment
          </button>
        }
      />
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card className="p-4"><p className="text-xs text-slate-500">Total Saleable Units</p><p className="text-2xl font-extrabold mt-1">{totalUnits.toLocaleString()}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Inventory Valuation (Cost)</p><p className="text-2xl font-extrabold text-blue-600 mt-1">{formatCompactBDT(stockVal)}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Low Stock SKUs</p><p className="text-2xl font-extrabold text-brand mt-1">{lowStock.length}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Expired Batches</p><p className="text-2xl font-extrabold text-amber-600 mt-1">{expiredBatches.length}</p></Card>
      </div>
      <Card className="p-4">
        <h3 className="text-sm font-bold mb-2 flex items-center gap-2"><Boxes className="w-4 h-4 text-brand" /> Critical Low Stock Products</h3>
        <div className="divide-y divide-slate-100 text-xs">
          {lowStock.slice(0, 8).map((p) => (
            <div key={p.id} className="py-2 flex items-center justify-between">
              <div>
                <p className="font-bold">{p.name}</p>
                <p className="text-[11px] text-slate-500">{p.sku} • Min Level: {p.minStockLevel}</p>
              </div>
              <span className="font-bold text-red-600">{p.currentStock} {p.unit}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function FanClubDashboard() {
  const navigate = useNavigate();
  const data = useLiveQuery(async () => {
    const [members, convs, campaigns, redemptions] = await Promise.all([
      db.fanClubMembers.toArray(),
      db.whatsappConversations.toArray(),
      db.whatsappCampaigns.toArray(),
      db.rewardRedemptions.toArray(),
    ]);
    return { members, convs, campaigns, redemptions };
  }, []);
  if (!data) return null;

  const totalIssued = data.members.reduce((s, m) => s + m.availablePoints + m.redeemedPoints, 0);
  const totalRedeemed = data.members.reduce((s, m) => s + m.redeemedPoints, 0);
  const tierData = ['Member', 'Silver', 'Gold', 'Platinum', 'VIP'].map((t) => ({
    name: t,
    value: data.members.filter((m) => m.tier === t).length,
  }));
  const COLORS = ['#64748B', '#94A3B8', '#F59E0B', '#2563EB', '#ED1C24'];

  return (
    <div className="space-y-5">
      <PageHeader
        title="WhatsApp Fan Club Dashboard"
        subtitle="10,000+ loyal consumers, retailers & WhatsApp engagement metrics"
        actions={
          <div className="flex gap-2">
            <button onClick={() => navigate('/fan-club/inbox')} className="px-3.5 py-2 rounded-xl bg-[#25D366] text-white text-xs font-bold">
              Open WhatsApp Inbox
            </button>
            <button onClick={() => navigate('/fan-club/campaigns')} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
              + Launch Campaign
            </button>
          </div>
        }
      />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4"><p className="text-xs text-slate-500">Registered Members</p><p className="text-2xl font-extrabold mt-1">{data.members.length.toLocaleString()}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Total Points Issued</p><p className="text-2xl font-extrabold text-emerald-600 mt-1">{totalIssued.toLocaleString()}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Points Redeemed</p><p className="text-2xl font-extrabold text-brand mt-1">{totalRedeemed.toLocaleString()}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Unread WhatsApp Chats</p><p className="text-2xl font-extrabold text-[#25D366] mt-1">{data.convs.filter((c) => c.unreadCount > 0).length}</p></Card>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="text-sm font-bold mb-2 flex items-center gap-2"><MessageCircle className="w-4 h-4 text-[#25D366]" /> Membership Tier Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={tierData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85}>
                  {tierData.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-4">
          <h3 className="text-sm font-bold mb-2">Recent Reward Redemptions</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {data.redemptions.slice(0, 7).map((r) => (
              <div key={r.id} className="py-2 flex items-center justify-between">
                <div>
                  <p className="font-bold">{r.memberName}</p>
                  <p className="text-[11px] text-slate-500">{r.rewardTitle} • Coupon: {r.couponCode}</p>
                </div>
                <span className="font-bold text-brand">-{r.pointsUsed} pts</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
