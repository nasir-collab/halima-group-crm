import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ColumnDef } from '@tanstack/react-table';
import { db } from '@/db/database';
import { BD_DIVISIONS, BD_DISTRICTS } from '@/data/bdLocations';
import { Retailer, RetailerStage } from '@/types';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import { Card, Modal, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { DataTable } from '@/components/table/DataTable';
import { formatBDT, formatCompactBDT } from '@/utils/formatters';
import { ChevronDown, ChevronRight, Plus, Store, Eye, GitBranch, CheckCircle2 } from 'lucide-react';
import Swal from 'sweetalert2';

const RETAILER_STAGES: RetailerStage[] = [
  'Registration',
  'Mobile Verification',
  'Distributor Mapping',
  'Document Verification',
  'Field Verification',
  'Approval',
  'Active Retailer',
];

export function RetailerModule({
  mode = 'all',
}: {
  mode?:
    | 'dashboard'
    | 'all'
    | 'onboarding'
    | 'applications'
    | 'pipeline'
    | 'assignment'
    | 'verification'
    | 'locations'
    | 'orders'
    | 'history'
    | 'loyalty'
    | 'credit'
    | 'inactive'
    | 'performance';
}) {
  const { currentUser } = useAppStore();
  const retailers = useLiveQuery(() => db.retailers.toArray(), []) || [];
  const distributors = useLiveQuery(() => db.distributors.toArray(), []) || [];
  const salespersons = useLiveQuery(() => db.salespersons.toArray(), []) || [];
  const orders = useLiveQuery(() => db.salesOrders.toArray(), []) || [];

  const [formOpen, setFormOpen] = useState(mode === 'onboarding');
  const [profileRet, setProfileRet] = useState<Retailer | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    hg: true,
    'sp-001': true,
    'sp-006': true,
    'dist-001': true,
  });

  const [form, setForm] = useState<Partial<Retailer>>({
    shopName: '',
    ownerName: '',
    phone: '',
    whatsapp: '',
    email: '',
    shopCategory: 'Mobile & Gadgets',
    registrationSource: 'Distributor Invitation',
    divisionId: 'div-dhk',
    districtId: 'dst-dhk',
    upazila: 'Gulistan',
    address: '',
    distributorId: 'dist-001',
    salespersonId: 'sp-006',
    monthlyPurchaseEstimate: 180000,
    creditLimit: 150000,
    paymentTermsDays: 7,
  });

  const distMap = useMemo(() => new Map(distributors.map((d) => [d.id, d])), [distributors]);

  const filtered = useMemo(() => {
    if (mode === 'applications' || mode === 'verification' || mode === 'pipeline') {
      return retailers.filter((r) => r.status === 'Pending');
    }
    if (mode === 'inactive') return retailers.filter((r) => r.status === 'Inactive' || r.status === 'Blocked');
    return retailers;
  }, [retailers, mode]);

  const handleSave = async (e: React.FormEvent, activateNow = false) => {
    e.preventDefault();
    if (!form.shopName || !form.ownerName || !form.phone) {
      Swal.fire('Missing Details', 'Shop name, owner name & phone are required.', 'warning');
      return;
    }
    const saved = await api.saveRetailer(form, currentUser);
    if (activateNow) {
      await api.approveRetailer(saved.id, 'Active Retailer', currentUser, form.distributorId);
      Swal.fire('Retailer Activated!', `${saved.shopName} mapped and activated under distributor.`, 'success');
    } else {
      Swal.fire('Registered!', `${saved.retailerCode} submitted to onboarding workflow.`, 'success');
    }
    setFormOpen(false);
  };

  const toggleNode = (id: string) => setExpandedNodes((p) => ({ ...p, [id]: !p[id] }));

  const columns: ColumnDef<Retailer, unknown>[] = [
    { accessorKey: 'retailerCode', header: 'Code' },
    {
      accessorKey: 'shopName',
      header: 'Retailer Shop',
      cell: ({ row }) => (
        <div>
          <button onClick={() => setProfileRet(row.original)} className="font-bold text-[#172033] dark:text-white hover:text-brand text-left">
            {row.original.shopName}
          </button>
          <p className="text-[11px] text-slate-400">{row.original.ownerName} • {row.original.phone}</p>
        </div>
      ),
    },
    {
      id: 'distributor',
      header: 'Assigned Distributor',
      cell: ({ row }) => distMap.get(row.original.distributorId)?.businessName || row.original.distributorId,
    },
    { accessorKey: 'registrationSource', header: 'Source' },
    { accessorKey: 'loyaltyPoints', header: 'Points', cell: ({ row }) => <span className="font-bold text-emerald-600">{row.original.loyaltyPoints} pts</span> },
    { accessorKey: 'monthlyPurchaseEstimate', header: 'Monthly Est.', cell: ({ row }) => formatBDT(row.original.monthlyPurchaseEstimate) },
    { accessorKey: 'stage', header: 'Stage', cell: ({ row }) => <StatusBadge status={row.original.stage} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setProfileRet(row.original)} className="p-1.5 rounded border hover:bg-slate-50" title="Retailer Profile">
            <Eye className="w-3.5 h-3.5 text-brand" />
          </button>
          {row.original.status === 'Pending' && (
            <button
              onClick={async () => {
                await api.approveRetailer(row.original.id, 'Active Retailer', currentUser);
                Swal.fire('Approved!', `${row.original.shopName} is now Active.`, 'success');
              }}
              className="px-2 py-1 text-[11px] rounded bg-emerald-600 text-white font-semibold"
            >
              Approve
            </button>
          )}
        </div>
      ),
    },
  ];

  // Interactive Distribution Hierarchy Tree (for assignment / dashboard / mapping)
  const HierarchySection = () => {
    const rsmList = salespersons.filter((s) => s.designation === 'Regional Sales Manager').slice(0, 3);
    const asmList = salespersons.filter((s) => s.designation === 'Area Sales Manager').slice(0, 4);
    const activeDists = distributors.filter((d) => d.status === 'Active').slice(0, 6);

    return (
      <Card className="p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-brand" /> Interactive Distribution Hierarchy Tree
            </h3>
            <p className="text-xs text-slate-500">Expand & collapse: Halima Group → Regional Manager → Area Manager → Distributor → Sales Rep → Retailers</p>
          </div>
        </div>

        <div className="space-y-1.5 text-xs">
          {/* Root: Halima Group */}
          <button
            onClick={() => toggleNode('hg')}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-brand text-white font-extrabold w-full sm:w-auto"
          >
            {expandedNodes.hg ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            <span>HALIMA GROUP (Bangladesh National HQ)</span>
          </button>

          {expandedNodes.hg && (
            <div className="ml-5 pl-4 border-l-2 border-brand/30 space-y-2 mt-2">
              {rsmList.map((rsm, rIdx) => (
                <div key={rsm.id}>
                  <button
                    onClick={() => toggleNode(rsm.id)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold"
                  >
                    {expandedNodes[rsm.id] ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                    <span>RSM: {rsm.name}</span>
                  </button>

                  {expandedNodes[rsm.id] && (
                    <div className="ml-5 pl-4 border-l border-slate-300 space-y-2 mt-1.5">
                      {asmList.slice(rIdx, rIdx + 2).map((asm) => (
                        <div key={asm.id}>
                          <button
                            onClick={() => toggleNode(asm.id)}
                            className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-slate-800 text-blue-800 dark:text-blue-300 font-semibold"
                          >
                            {expandedNodes[asm.id] ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                            <span>ASM: {asm.name}</span>
                          </button>

                          {expandedNodes[asm.id] && (
                            <div className="ml-5 pl-4 border-l border-blue-200 space-y-2 mt-1.5">
                              {activeDists.slice(0, 3).map((dist) => {
                                const mappedRetailers = retailers.filter((r) => r.distributorId === dist.id).slice(0, 5);
                                return (
                                  <div key={dist.id}>
                                    <button
                                      onClick={() => toggleNode(dist.id)}
                                      className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-brand-light text-brand-dark font-bold"
                                    >
                                      {expandedNodes[dist.id] ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                                      <span>Distributor: {dist.businessName} ({dist.retailerCount} retailers)</span>
                                    </button>

                                    {expandedNodes[dist.id] && (
                                      <div className="ml-5 pl-4 border-l border-brand/20 space-y-1 mt-1">
                                        <p className="text-[11px] font-semibold text-slate-500">
                                          Sales Rep: {salespersons.find((s) => s.id === dist.salesRepId)?.name || 'Field Rep'}
                                        </p>
                                        <div className="flex flex-wrap gap-1.5">
                                          {mappedRetailers.map((ret) => (
                                            <button
                                              key={ret.id}
                                              onClick={() => setProfileRet(ret)}
                                              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 hover:border-brand text-[11px] font-semibold inline-flex items-center gap-1"
                                            >
                                              <Store className="w-3 h-3 text-blue-600" />
                                              {ret.shopName}
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={mode === 'assignment' ? 'Retailer-Distributor Mapping & Hierarchy' : 'Retailer Management'}
        subtitle="1,500+ retail partners across Bangladesh with distributor mapping, onboarding & loyalty tracking"
        actions={
          <button onClick={() => setFormOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold hover:bg-brand-dark">
            <Plus className="w-4 h-4" /> Register New Retailer
          </button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-3.5"><p className="text-[11px] text-slate-500">Total Retailers</p><p className="text-xl font-extrabold mt-1">{retailers.length.toLocaleString()}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-slate-500">Active Shops</p><p className="text-xl font-extrabold text-emerald-600 mt-1">{retailers.filter((r) => r.status === 'Active').length.toLocaleString()}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-slate-500">Pending Verification</p><p className="text-xl font-extrabold text-amber-600 mt-1">{retailers.filter((r) => r.status === 'Pending').length}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-slate-500">Total Loyalty Pool</p><p className="text-xl font-extrabold text-brand mt-1">{retailers.reduce((s, r) => s + r.loyaltyPoints, 0).toLocaleString()} pts</p></Card>
      </div>

      {(mode === 'assignment' || mode === 'dashboard') && <HierarchySection />}

      <DataTable
        title="Retailers"
        data={filtered}
        columns={columns}
        searchPlaceholder="Search shop name, code, owner or phone..."
        searchKeys={['retailerCode', 'shopName', 'ownerName', 'phone', 'registrationSource']}
        statusFilterKey="status"
        statusOptions={['Active', 'Pending', 'Inactive', 'Blocked']}
      />

      {/* Register / Onboard Retailer Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Retailer Registration & Distributor Mapping" maxWidth="max-w-3xl">
        <form onSubmit={(e) => handleSave(e, false)} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className="font-semibold block mb-1">Shop Name *</label><input required value={form.shopName || ''} onChange={(e) => setForm({ ...form, shopName: e.target.value })} placeholder="e.g. Cumilla Smart Telecom" className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Owner Name *</label><input required value={form.ownerName || ''} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Phone *</label><input required value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+880 18XX-XXXXXX" className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">WhatsApp</label><input value={form.whatsapp || ''} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div>
              <label className="font-semibold block mb-1">Registration Source</label>
              <select value={form.registrationSource} onChange={(e) => setForm({ ...form, registrationSource: e.target.value as Retailer['registrationSource'] })} className="w-full px-3 py-2 border rounded-lg">
                <option>Distributor Invitation</option>
                <option>Salesperson Registration</option>
                <option>WhatsApp Registration</option>
                <option>QR Code Registration</option>
                <option>Admin Registration</option>
                <option>Public Link</option>
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Shop Category</label>
              <select value={form.shopCategory} onChange={(e) => setForm({ ...form, shopCategory: e.target.value as Retailer['shopCategory'] })} className="w-full px-3 py-2 border rounded-lg">
                <option>Mobile & Gadgets</option>
                <option>Electrical & Lighting</option>
                <option>Electronics Showroom</option>
                <option>General Telecom</option>
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Division</label>
              <select value={form.divisionId} onChange={(e) => setForm({ ...form, divisionId: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                {BD_DIVISIONS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">District</label>
              <select value={form.districtId} onChange={(e) => setForm({ ...form, districtId: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                {BD_DISTRICTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Assign to Distributor *</label>
              <select value={form.distributorId} onChange={(e) => setForm({ ...form, distributorId: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                {distributors.filter((d) => d.status === 'Active').map((d) => (
                  <option key={d.id} value={d.id}>{d.businessName} ({d.distributorCode})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Monthly Purchase Estimate (BDT)</label>
              <input type="number" value={form.monthlyPurchaseEstimate || 0} onChange={(e) => setForm({ ...form, monthlyPurchaseEstimate: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div className="sm:col-span-2"><label className="font-semibold block mb-1">Full Shop Address</label><input value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
          </div>
          <div className="flex flex-wrap justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 rounded-lg border">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg border border-brand text-brand font-bold">Submit to Pipeline</button>
            <button type="button" onClick={(e) => handleSave(e, true)} className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-emerald-600 text-white font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Map Now
            </button>
          </div>
        </form>
      </Modal>

      {/* Retailer 360 Profile */}
      <Modal
        open={Boolean(profileRet)}
        onClose={() => setProfileRet(null)}
        title={profileRet?.shopName || 'Retailer Profile'}
        subtitle={`${profileRet?.retailerCode} • Mapped to ${distMap.get(profileRet?.distributorId || '')?.businessName || 'Distributor'}`}
        maxWidth="max-w-3xl"
      >
        {profileRet && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Card className="p-3"><p className="text-slate-400">Monthly Estimate</p><p className="text-base font-extrabold">{formatCompactBDT(profileRet.monthlyPurchaseEstimate)}</p></Card>
              <Card className="p-3"><p className="text-slate-400">Credit Limit</p><p className="text-base font-extrabold">{formatBDT(profileRet.creditLimit)}</p></Card>
              <Card className="p-3"><p className="text-slate-400">Loyalty Points</p><p className="text-base font-extrabold text-emerald-600">{profileRet.loyaltyPoints} pts</p></Card>
              <Card className="p-3"><p className="text-slate-400">Stage</p><div className="mt-1"><StatusBadge status={profileRet.stage} /></div></Card>
            </div>
            <div className="p-3.5 bg-slate-50 rounded-xl border space-y-1">
              <p><strong>Owner:</strong> {profileRet.ownerName} • <strong>Phone:</strong> {profileRet.phone}</p>
              <p><strong>Address:</strong> {profileRet.address}</p>
              <p><strong>Source:</strong> {profileRet.registrationSource} • <strong>NID:</strong> {profileRet.nidMasked}</p>
            </div>
            <div>
              <p className="font-bold mb-2">Recent Retailer Orders</p>
              <div className="divide-y border rounded-xl max-h-48 overflow-y-auto">
                {orders.filter((o) => o.retailerId === profileRet.id).slice(0, 8).map((o) => (
                  <div key={o.id} className="p-2.5 flex justify-between items-center">
                    <span><strong>{o.orderNo}</strong> ({o.orderDate})</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{formatBDT(o.grandTotal)}</span>
                      <StatusBadge status={o.status} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
