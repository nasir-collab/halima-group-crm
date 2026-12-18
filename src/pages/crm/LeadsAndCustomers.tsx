import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ColumnDef } from '@tanstack/react-table';
import { db } from '@/db/database';
import { BD_DIVISIONS, BD_DISTRICTS, BD_ROUTES } from '@/data/bdLocations';
import { Lead, Customer, Supplier } from '@/types';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import { Card, Modal, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { DataTable } from '@/components/table/DataTable';
import { A4DocumentModal } from '@/components/print/A4DocumentModal';
import { formatBDT, formatDate } from '@/utils/formatters';
import { Plus, Eye, FileText, PhoneCall, CheckCircle2, Ban, Printer } from 'lucide-react';
import Swal from 'sweetalert2';

// ================== LEADS MODULE ==================
export function LeadsModule({ mode = 'all' }: { mode?: 'all' | 'new' | 'pipeline' | 'sources' | 'assignment' | 'follow-ups' | 'activities' | 'converted' | 'lost' }) {
  const { currentUser } = useAppStore();
  const leads = useLiveQuery(() => db.leads.toArray(), []) || [];
  const salespersons = useLiveQuery(() => db.salespersons.toArray(), []) || [];
  const [modalOpen, setModalOpen] = useState(mode === 'new');
  const [editing, setEditing] = useState<Partial<Lead>>({
    businessName: '',
    contactName: '',
    phone: '',
    email: '',
    source: 'Field Visit',
    stage: 'New',
    expectedValue: 250000,
    divisionId: 'div-dhk',
    districtId: 'dst-dhk',
    assignedTo: 'sp-001',
    nextFollowUpDate: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  const filtered = useMemo(() => {
    if (mode === 'converted') return leads.filter((l) => l.stage === 'Converted');
    if (mode === 'lost') return leads.filter((l) => l.stage === 'Lost');
    if (mode === 'follow-ups') return leads.filter((l) => l.stage !== 'Converted' && l.stage !== 'Lost');
    return leads;
  }, [leads, mode]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing.businessName || !editing.contactName || !editing.phone) {
      Swal.fire('Validation Error', 'Business name, contact person & phone are required.', 'warning');
      return;
    }
    await api.saveLead(editing, currentUser);
    setModalOpen(false);
    Swal.fire('Saved!', 'Lead record saved successfully.', 'success');
  };

  const columns: ColumnDef<Lead, unknown>[] = [
    { accessorKey: 'leadNo', header: 'Lead #' },
    {
      accessorKey: 'businessName',
      header: 'Business / Prospect',
      cell: ({ row }) => (
        <div>
          <p className="font-bold text-[#172033] dark:text-white">{row.original.businessName}</p>
          <p className="text-[11px] text-slate-400">{row.original.contactName} • {row.original.phone}</p>
        </div>
      ),
    },
    { accessorKey: 'source', header: 'Source' },
    { accessorKey: 'expectedValue', header: 'Est. Value', cell: ({ row }) => <span className="font-bold">{formatBDT(row.original.expectedValue)}</span> },
    { accessorKey: 'nextFollowUpDate', header: 'Follow-up', cell: ({ row }) => formatDate(row.original.nextFollowUpDate) },
    { accessorKey: 'stage', header: 'Stage', cell: ({ row }) => <StatusBadge status={row.original.stage} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              setEditing(row.original);
              setModalOpen(true);
            }}
            className="px-2 py-1 text-[11px] rounded border border-slate-200 hover:bg-slate-50 font-semibold"
          >
            Edit
          </button>
          {row.original.stage !== 'Converted' && (
            <button
              onClick={async () => {
                await api.saveLead({ ...row.original, stage: 'Converted' }, currentUser);
                await api.saveCustomer(
                  {
                    businessName: row.original.businessName,
                    contactPerson: row.original.contactName,
                    phone: row.original.phone,
                    whatsapp: row.original.whatsapp,
                    email: row.original.email,
                    divisionId: row.original.divisionId,
                    districtId: row.original.districtId,
                    customerType: 'Wholesale',
                  },
                  currentUser
                );
                Swal.fire('Converted!', 'Lead converted into an active Customer account.', 'success');
              }}
              className="px-2 py-1 text-[11px] rounded bg-emerald-600 text-white font-semibold"
            >
              Convert
            </button>
          )}
        </div>
      ),
    },
  ];

  const pipelineStages: Lead['stage'][] = ['New', 'Contacted', 'Qualified', 'Proposal Sent', 'Negotiation', 'Converted', 'Lost'];

  return (
    <div className="space-y-4">
      <PageHeader
        title={mode === 'pipeline' ? 'Lead Conversion Pipeline' : mode === 'sources' ? 'Lead Sources Analytics' : 'Lead Management'}
        subtitle="Track B2B distributor, retailer & wholesale prospects across Bangladesh"
        actions={
          <button
            onClick={() => {
              setEditing({
                businessName: '',
                contactName: '',
                phone: '',
                source: 'Field Visit',
                stage: 'New',
                expectedValue: 300000,
                divisionId: 'div-dhk',
                districtId: 'dst-dhk',
                assignedTo: 'sp-001',
                nextFollowUpDate: new Date().toISOString().slice(0, 10),
              });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold hover:bg-brand-dark"
          >
            <Plus className="w-4 h-4" /> Add New Lead
          </button>
        }
      />

      {mode === 'sources' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {['Website', 'WhatsApp Fan Club', 'Field Visit', 'Distributor Referral', 'Trade Fair', 'Phone Inquiry'].map((src) => {
            const items = leads.filter((l) => l.source === src);
            return (
              <Card key={src} className="p-3.5">
                <p className="text-[11px] text-slate-500 font-semibold">{src}</p>
                <p className="text-xl font-extrabold mt-1">{items.length}</p>
                <p className="text-[10px] text-emerald-600 mt-0.5">{items.filter((x) => x.stage === 'Converted').length} converted</p>
              </Card>
            );
          })}
        </div>
      )}

      {mode === 'pipeline' ? (
        <div className="flex gap-3 overflow-x-auto pb-3">
          {pipelineStages.map((st) => {
            const stageLeads = leads.filter((l) => l.stage === st);
            return (
              <div key={st} className="w-72 shrink-0 bg-slate-100/80 dark:bg-slate-900 rounded-xl p-3 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-bold">{st}</span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-slate-800">{stageLeads.length}</span>
                </div>
                <div className="space-y-2 max-h-[540px] overflow-y-auto">
                  {stageLeads.slice(0, 15).map((l) => (
                    <Card key={l.id} className="p-3 space-y-1.5">
                      <p className="text-xs font-bold">{l.businessName}</p>
                      <p className="text-[11px] text-slate-500">{l.contactName} • {l.source}</p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs font-bold text-brand">{formatBDT(l.expectedValue)}</span>
                        <select
                          value={l.stage}
                          onChange={(e) => api.saveLead({ ...l, stage: e.target.value as Lead['stage'] }, currentUser)}
                          className="text-[10px] px-1.5 py-0.5 border rounded bg-slate-50"
                        >
                          {pipelineStages.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <DataTable
          title="Leads"
          data={filtered}
          columns={columns}
          searchPlaceholder="Search lead business, contact or phone..."
          searchKeys={['leadNo', 'businessName', 'contactName', 'phone', 'source']}
          statusFilterKey="stage"
          statusOptions={pipelineStages}
        />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing.id ? 'Edit Lead' : 'Add New Lead'}>
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Business Name *</label>
              <input required value={editing.businessName || ''} onChange={(e) => setEditing({ ...editing, businessName: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Contact Person *</label>
              <input required value={editing.contactName || ''} onChange={(e) => setEditing({ ...editing, contactName: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Phone *</label>
              <input required value={editing.phone || ''} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Source</label>
              <select value={editing.source || 'Field Visit'} onChange={(e) => setEditing({ ...editing, source: e.target.value as Lead['source'] })} className="w-full px-3 py-2 border rounded-lg">
                {['Website', 'WhatsApp Fan Club', 'Field Visit', 'Distributor Referral', 'Trade Fair', 'Phone Inquiry'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Stage</label>
              <select value={editing.stage || 'New'} onChange={(e) => setEditing({ ...editing, stage: e.target.value as Lead['stage'] })} className="w-full px-3 py-2 border rounded-lg">
                {pipelineStages.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Expected Deal Value (BDT)</label>
              <input type="number" value={editing.expectedValue || 0} onChange={(e) => setEditing({ ...editing, expectedValue: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Assigned Salesperson</label>
              <select value={editing.assignedTo || 'sp-001'} onChange={(e) => setEditing({ ...editing, assignedTo: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                {salespersons.map((sp) => <option key={sp.id} value={sp.id}>{sp.name}</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Next Follow-Up</label>
              <input type="date" value={editing.nextFollowUpDate || ''} onChange={(e) => setEditing({ ...editing, nextFollowUpDate: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand text-white font-bold">Save Lead</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ================== CUSTOMERS MODULE (WITH 360 PROFILE & RUNNING LEDGER) ==================
export function CustomersModule({ mode = 'all' }: { mode?: 'all' | 'new' | 'groups' | 'ledger' | 'credit-limits' | 'outstanding' | 'blocked' | 'statement' }) {
  const { currentUser } = useAppStore();
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const salespersons = useLiveQuery(() => db.salespersons.toArray(), []) || [];
  const [formOpen, setFormOpen] = useState(mode === 'new');
  const [profileCustomer, setProfileCustomer] = useState<Customer | null>(null);
  const [profileTab, setProfileTab] = useState<'overview' | 'orders' | 'invoices' | 'payments' | 'returns' | 'ledger'>('overview');
  const [printStmtFor, setPrintStmtFor] = useState<Customer | null>(null);

  const [form, setForm] = useState<Partial<Customer>>({
    businessName: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    divisionId: 'div-dhk',
    districtId: 'dst-dhk',
    city: 'Dhaka',
    customerType: 'Wholesale',
    creditLimit: 500000,
    openingBalance: 0,
    paymentTermsDays: 15,
    status: 'Active',
  });

  // Related records for Customer 360 Profile & Statement
  const profileData = useLiveQuery(async () => {
    const target = profileCustomer || printStmtFor;
    if (!target) return null;
    const [orders, invoices, payments, returns] = await Promise.all([
      db.salesOrders.where('customerId').equals(target.id).toArray(),
      db.invoices.where('customerId').equals(target.id).toArray(),
      db.customerPayments.where('customerId').equals(target.id).toArray(),
      db.salesReturns.where('customerId').equals(target.id).toArray(),
    ]);
    // Compute running balance ledger sorted chronologically
    const entries: { date: string; ref: string; type: string; debit: number; credit: number; balance: number }[] = [];
    for (const inv of invoices.filter((i) => i.status !== 'Draft' && i.status !== 'Cancelled')) {
      entries.push({ date: inv.invoiceDate, ref: inv.invoiceNo, type: 'Sales Invoice', debit: inv.grandTotal, credit: 0, balance: 0 });
    }
    for (const pay of payments.filter((p) => p.status === 'Cleared')) {
      entries.push({ date: pay.paymentDate, ref: pay.receiptNo, type: `Receipt (${pay.method})`, debit: 0, credit: pay.amount, balance: 0 });
    }
    for (const ret of returns.filter((r) => r.status === 'Approved')) {
      entries.push({ date: ret.returnDate, ref: ret.returnNo, type: 'Sales Return / CN', debit: 0, credit: ret.totalAmount, balance: 0 });
    }
    entries.sort((a, b) => a.date.localeCompare(b.date));
    let running = target.openingBalance || 0;
    for (const e of entries) {
      running = running + e.debit - e.credit;
      e.balance = running;
    }
    return { orders, invoices, payments, returns, ledger: entries };
  }, [profileCustomer?.id, printStmtFor?.id]);

  const visibleCustomers = useMemo(() => {
    if (mode === 'outstanding') return customers.filter((c) => c.currentBalance > 0);
    if (mode === 'blocked') return customers.filter((c) => c.status === 'Blocked');
    return customers;
  }, [customers, mode]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.businessName || !form.phone) {
      Swal.fire('Missing Fields', 'Business name and phone are required.', 'warning');
      return;
    }
    await api.saveCustomer(form, currentUser);
    setFormOpen(false);
    Swal.fire('Saved!', 'Customer account updated.', 'success');
  };

  const columns: ColumnDef<Customer, unknown>[] = [
    { accessorKey: 'customerCode', header: 'Code' },
    {
      accessorKey: 'businessName',
      header: 'Customer / Business',
      cell: ({ row }) => (
        <div>
          <button onClick={() => { setProfileCustomer(row.original); setProfileTab('overview'); }} className="font-bold text-[#172033] dark:text-white hover:text-brand text-left">
            {row.original.businessName}
          </button>
          <p className="text-[11px] text-slate-400">{row.original.contactPerson} • {row.original.phone}</p>
        </div>
      ),
    },
    { accessorKey: 'customerType', header: 'Type' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'creditLimit', header: 'Credit Limit', cell: ({ row }) => formatBDT(row.original.creditLimit) },
    {
      accessorKey: 'currentBalance',
      header: 'Balance Due',
      cell: ({ row }) => (
        <span className={`font-bold ${row.original.currentBalance > 0 ? 'text-brand' : 'text-emerald-600'}`}>
          {formatBDT(row.original.currentBalance)}
        </span>
      ),
    },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <button
            onClick={() => { setProfileCustomer(row.original); setProfileTab('ledger'); }}
            className="p-1.5 rounded border border-slate-200 hover:bg-slate-50"
            title="360° Profile & Ledger"
          >
            <Eye className="w-3.5 h-3.5 text-brand" />
          </button>
          <button
            onClick={() => setPrintStmtFor(row.original)}
            className="p-1.5 rounded border border-slate-200 hover:bg-slate-50"
            title="Printable Statement"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              setForm(row.original);
              setFormOpen(true);
            }}
            className="px-2 py-1 text-[11px] rounded border border-slate-200 hover:bg-slate-50 font-semibold"
          >
            Edit
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={mode === 'ledger' ? 'Customer Running Ledger' : mode === 'statement' ? 'Customer Statements' : 'Customer Management'}
        subtitle="Wholesale, Retail & Distributor accounts with auto-reconciled balances & statements"
        actions={
          <button onClick={() => { setForm({ customerType: 'Wholesale', divisionId: 'div-dhk', districtId: 'dst-dhk', creditLimit: 500000, status: 'Active' }); setFormOpen(true); }} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
            <Plus className="w-4 h-4" /> Add Customer
          </button>
        }
      />

      {mode === 'groups' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {(['Distributor', 'Wholesale', 'Retail'] as const).map((t) => {
            const grp = customers.filter((c) => c.customerType === t);
            return (
              <Card key={t} className="p-4">
                <p className="text-xs font-bold text-slate-500">{t} Accounts</p>
                <p className="text-2xl font-extrabold mt-1">{grp.length}</p>
                <p className="text-xs text-brand font-semibold mt-1">
                  Receivable: {formatBDT(grp.reduce((s, c) => s + c.currentBalance, 0))}
                </p>
              </Card>
            );
          })}
        </div>
      )}

      <DataTable
        title="Customers"
        data={visibleCustomers}
        columns={columns}
        searchPlaceholder="Search customer code, business, phone or city..."
        searchKeys={['customerCode', 'businessName', 'contactPerson', 'phone', 'city']}
        statusFilterKey="status"
        statusOptions={['Active', 'Inactive', 'Blocked']}
      />

      {/* Customer 360 Profile Modal */}
      <Modal
        open={Boolean(profileCustomer)}
        onClose={() => setProfileCustomer(null)}
        title={profileCustomer?.businessName || 'Customer Profile'}
        subtitle={`${profileCustomer?.customerCode} • ${profileCustomer?.customerType} • Credit Limit: ${formatBDT(profileCustomer?.creditLimit)}`}
        maxWidth="max-w-4xl"
      >
        {profileCustomer && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
              {(['overview', 'orders', 'invoices', 'payments', 'returns', 'ledger'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setProfileTab(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize ${
                    profileTab === t ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {t}
                </button>
              ))}
              <button
                onClick={() => setPrintStmtFor(profileCustomer)}
                className="ml-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-brand text-brand text-xs font-bold"
              >
                <FileText className="w-3.5 h-3.5" /> Printable Statement
              </button>
            </div>

            {profileTab === 'overview' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <Card className="p-3.5">
                  <p className="text-slate-400">Current Balance Due</p>
                  <p className="text-xl font-extrabold text-brand mt-1">{formatBDT(profileCustomer.currentBalance)}</p>
                </Card>
                <Card className="p-3.5">
                  <p className="text-slate-400">Available Credit</p>
                  <p className="text-xl font-extrabold text-emerald-600 mt-1">
                    {formatBDT(Math.max(0, profileCustomer.creditLimit - profileCustomer.currentBalance))}
                  </p>
                </Card>
                <Card className="p-3.5">
                  <p className="text-slate-400">Payment Terms</p>
                  <p className="text-xl font-extrabold mt-1">Net {profileCustomer.paymentTermsDays} Days</p>
                </Card>
                <div className="sm:col-span-3 bg-slate-50 p-3.5 rounded-xl border text-xs space-y-1">
                  <p><strong>Contact:</strong> {profileCustomer.contactPerson} ({profileCustomer.phone})</p>
                  <p><strong>Address:</strong> {profileCustomer.address}, {profileCustomer.city}</p>
                  <p><strong>TIN / BIN:</strong> {profileCustomer.taxId}</p>
                </div>
              </div>
            )}

            {profileTab === 'ledger' && profileData && (
              <div className="overflow-x-auto border rounded-xl">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b">
                    <tr>
                      <th className="p-2.5 text-left">Date</th>
                      <th className="p-2.5 text-left">Reference</th>
                      <th className="p-2.5 text-left">Transaction Type</th>
                      <th className="p-2.5 text-right">Debit (+)</th>
                      <th className="p-2.5 text-right">Credit (-)</th>
                      <th className="p-2.5 text-right">Running Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {profileData.ledger.map((row, idx) => (
                      <tr key={idx}>
                        <td className="p-2.5">{formatDate(row.date)}</td>
                        <td className="p-2.5 font-mono">{row.ref}</td>
                        <td className="p-2.5">{row.type}</td>
                        <td className="p-2.5 text-right">{row.debit > 0 ? formatBDT(row.debit) : '—'}</td>
                        <td className="p-2.5 text-right text-emerald-600">{row.credit > 0 ? formatBDT(row.credit) : '—'}</td>
                        <td className="p-2.5 text-right font-bold">{formatBDT(row.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {profileTab === 'invoices' && profileData && (
              <div className="space-y-2 text-xs">
                {profileData.invoices.map((inv) => (
                  <div key={inv.id} className="p-2.5 border rounded-lg flex justify-between items-center">
                    <div>
                      <p className="font-bold">{inv.invoiceNo}</p>
                      <p className="text-[11px] text-slate-500">Date: {formatDate(inv.invoiceDate)} • Due: {formatDate(inv.dueDate)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{formatBDT(inv.grandTotal)}</p>
                      <StatusBadge status={inv.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {profileTab === 'payments' && profileData && (
              <div className="space-y-2 text-xs">
                {profileData.payments.map((p) => (
                  <div key={p.id} className="p-2.5 border rounded-lg flex justify-between items-center">
                    <div>
                      <p className="font-bold">{p.receiptNo} • {p.method}</p>
                      <p className="text-[11px] text-slate-500">{formatDate(p.paymentDate)} • Ref: {p.referenceNo}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-emerald-600">{formatBDT(p.amount)}</p>
                      <StatusBadge status={p.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {profileTab === 'orders' && profileData && (
              <div className="space-y-2 text-xs">
                {profileData.orders.map((o) => (
                  <div key={o.id} className="p-2.5 border rounded-lg flex justify-between items-center">
                    <div>
                      <p className="font-bold">{o.orderNo}</p>
                      <p className="text-[11px] text-slate-500">{formatDate(o.orderDate)} • {o.orderLevel}</p>
                    </div>
                    <StatusBadge status={o.status} />
                  </div>
                ))}
              </div>
            )}

            {profileTab === 'returns' && profileData && (
              <div className="space-y-2 text-xs">
                {profileData.returns.length === 0 ? (
                  <p className="text-slate-400 text-center py-6">No sales returns recorded for this customer.</p>
                ) : (
                  profileData.returns.map((r) => (
                    <div key={r.id} className="p-2.5 border rounded-lg flex justify-between items-center">
                      <div>
                        <p className="font-bold">{r.returnNo} ({r.invoiceNo})</p>
                        <p className="text-[11px] text-slate-500">{r.reason}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">{formatBDT(r.totalAmount)}</p>
                        <StatusBadge status={r.status} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Customer Form Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={form.id ? 'Edit Customer' : 'Add New Customer'}>
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Business Name *</label>
              <input required value={form.businessName || ''} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Contact Person</label>
              <input value={form.contactPerson || ''} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Phone *</label>
              <input required value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Customer Type</label>
              <select value={form.customerType || 'Wholesale'} onChange={(e) => setForm({ ...form, customerType: e.target.value as Customer['customerType'] })} className="w-full px-3 py-2 border rounded-lg">
                <option>Wholesale</option>
                <option>Retail</option>
                <option>Distributor</option>
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Division</label>
              <select value={form.divisionId || 'div-dhk'} onChange={(e) => setForm({ ...form, divisionId: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                {BD_DIVISIONS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">District</label>
              <select value={form.districtId || 'dst-dhk'} onChange={(e) => setForm({ ...form, districtId: e.target.value, city: BD_DISTRICTS.find((x) => x.id === e.target.value)?.name })} className="w-full px-3 py-2 border rounded-lg">
                {BD_DISTRICTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Credit Limit (BDT)</label>
              <input type="number" value={form.creditLimit || 0} onChange={(e) => setForm({ ...form, creditLimit: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Status</label>
              <select value={form.status || 'Active'} onChange={(e) => setForm({ ...form, status: e.target.value as Customer['status'] })} className="w-full px-3 py-2 border rounded-lg">
                <option>Active</option>
                <option>Inactive</option>
                <option>Blocked</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="font-semibold block mb-1">Address</label>
              <input value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 rounded-lg border">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand text-white font-bold">Save Customer</button>
          </div>
        </form>
      </Modal>

      {/* Printable A4 Customer Statement */}
      {printStmtFor && profileData && (
        <A4DocumentModal
          open={Boolean(printStmtFor)}
          onClose={() => setPrintStmtFor(null)}
          docType="CUSTOMER STATEMENT"
          docNumber={`STMT-${printStmtFor.customerCode}`}
          date={new Date().toISOString().slice(0, 10)}
          partyTitle="Customer Account"
          partyName={printStmtFor.businessName}
          partyAddress={printStmtFor.address}
          partyPhone={printStmtFor.phone}
          items={profileData.ledger.map((l) => ({
            sku: l.ref,
            description: `${formatDate(l.date)} — ${l.type}`,
            qty: 1,
            unitPrice: l.debit > 0 ? l.debit : -l.credit,
            total: l.balance,
          }))}
          summary={{
            subtotal: profileData.ledger.reduce((s, l) => s + l.debit, 0),
            paid: profileData.ledger.reduce((s, l) => s + l.credit, 0),
            grandTotal: printStmtFor.currentBalance,
            balanceDue: printStmtFor.currentBalance,
          }}
          notes="Statement reflects all posted invoices, cleared receipts, and approved credit notes."
        />
      )}
    </div>
  );
}

// ================== SUPPLIERS MODULE ==================
export function SuppliersModule({ mode = 'all' }: { mode?: 'all' | 'new' | 'categories' | 'ledger' | 'payables' | 'statement' }) {
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) || [];
  const [formOpen, setFormOpen] = useState(mode === 'new');
  const [printSup, setPrintSup] = useState<Supplier | null>(null);
  const [form, setForm] = useState<Partial<Supplier>>({
    companyName: '',
    contactPerson: '',
    phone: '',
    category: 'PCB & IC Components',
    city: 'Dhaka',
    paymentTermsDays: 30,
    bankDetails: '',
    status: 'Active',
  });

  const visible = useMemo(() => {
    if (mode === 'payables') return suppliers.filter((s) => s.currentBalance > 0);
    return suppliers;
  }, [suppliers, mode]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const count = await db.suppliers.count();
    await db.suppliers.put({
      id: form.id || `sup-${Date.now()}`,
      supplierCode: form.supplierCode || `SUP-${String(count + 1).padStart(3, '0')}`,
      companyName: form.companyName || '',
      contactPerson: form.contactPerson || '',
      phone: form.phone || '',
      whatsapp: form.phone || '',
      email: form.email || '',
      category: form.category || 'Raw Lithium & Cells',
      address: form.address || form.city || 'Dhaka',
      city: form.city || 'Dhaka',
      taxId: form.taxId || 'BIN-NEW',
      paymentTermsDays: Number(form.paymentTermsDays || 30),
      bankDetails: form.bankDetails || '',
      openingBalance: 0,
      currentBalance: Number(form.currentBalance || 0),
      status: form.status || 'Active',
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setFormOpen(false);
    Swal.fire('Saved!', 'Supplier profile saved.', 'success');
  };

  const columns: ColumnDef<Supplier, unknown>[] = [
    { accessorKey: 'supplierCode', header: 'Code' },
    {
      accessorKey: 'companyName',
      header: 'Supplier Company',
      cell: ({ row }) => (
        <div>
          <p className="font-bold">{row.original.companyName}</p>
          <p className="text-[11px] text-slate-400">{row.original.contactPerson} • {row.original.phone}</p>
        </div>
      ),
    },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'currentBalance', header: 'Payable Balance', cell: ({ row }) => <span className="font-bold text-amber-600">{formatBDT(row.original.currentBalance)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex gap-1">
          <button onClick={() => setPrintSup(row.original)} className="p-1.5 rounded border hover:bg-slate-50" title="Statement">
            <Printer className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => { setForm(row.original); setFormOpen(true); }} className="px-2 py-1 text-[11px] rounded border font-semibold">Edit</button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Supplier Management"
        subtitle="Raw material & OEM vendor accounts, payables & statements"
        actions={
          <button onClick={() => { setForm({ status: 'Active', paymentTermsDays: 30 }); setFormOpen(true); }} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
            <Plus className="w-4 h-4" /> Add Supplier
          </button>
        }
      />

      <DataTable
        title="Suppliers"
        data={visible}
        columns={columns}
        searchKeys={['supplierCode', 'companyName', 'contactPerson', 'category', 'city']}
        statusFilterKey="status"
        statusOptions={['Active', 'Inactive']}
      />

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={form.id ? 'Edit Supplier' : 'Add Supplier'}>
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className="font-semibold block mb-1">Company Name *</label><input required value={form.companyName || ''} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Contact Person</label><input value={form.contactPerson || ''} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Phone *</label><input required value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Category</label><input value={form.category || ''} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Bank Details</label><input value={form.bankDetails || ''} onChange={(e) => setForm({ ...form, bankDetails: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">City</label><input value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 rounded-lg border">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand text-white font-bold">Save Supplier</button>
          </div>
        </form>
      </Modal>

      {printSup && (
        <A4DocumentModal
          open={Boolean(printSup)}
          onClose={() => setPrintSup(null)}
          docType="SUPPLIER STATEMENT"
          docNumber={`SUP-STMT-${printSup.supplierCode}`}
          date={new Date().toISOString().slice(0, 10)}
          partyTitle="Supplier Account"
          partyName={printSup.companyName}
          partyAddress={printSup.address}
          partyPhone={printSup.phone}
          summary={{
            subtotal: printSup.currentBalance,
            grandTotal: printSup.currentBalance,
            balanceDue: printSup.currentBalance,
          }}
          notes={`Bank: ${printSup.bankDetails} | Payment Terms: Net ${printSup.paymentTermsDays} Days`}
        />
      )}
    </div>
  );
}
