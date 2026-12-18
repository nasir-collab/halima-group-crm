import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ColumnDef } from '@tanstack/react-table';
import { db } from '@/db/database';
import { BD_BRANCHES, BD_ROUTES, BD_TERRITORIES, BD_WAREHOUSES } from '@/data/bdLocations';
import { DEMO_USERS, ROLE_META } from '@/data/demoAccounts';
import { AuditLog, AppSettings } from '@/types';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import { Card, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { DataTable } from '@/components/table/DataTable';
import { formatDateTime } from '@/utils/formatters';
import { Shield, RotateCcw, Download, Save, CheckCircle2 } from 'lucide-react';
import Swal from 'sweetalert2';

// ================== ADMINISTRATION MODULE ==================
export function AdministrationModule({ section = 'users' }: { section?: string }) {
  const { currentUser } = useAppStore();
  const auditLogs = useLiveQuery(() => db.auditLogs.orderBy('timestamp').reverse().limit(500).toArray(), []) || [];
  const notifications = useLiveQuery(() => db.notifications.orderBy('createdAt').reverse().toArray(), []) || [];

  if (section === 'roles') {
    const roles = Object.entries(ROLE_META);
    return (
      <div className="space-y-4">
        <PageHeader title="Role-Based Access Control (RBAC) Matrix" subtitle="14 enterprise roles with granular module, cost-price & approval permissions" />
        <Card className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="p-3">Role</th>
                <th className="p-3">Portal</th>
                <th className="p-3">View Cost Price</th>
                <th className="p-3">Approve Workflows</th>
                <th className="p-3">Admin Status Override</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {roles.map(([key, meta]) => (
                <tr key={key}>
                  <td className="p-3 font-bold">{meta.label}</td>
                  <td className="p-3">{meta.portalName}</td>
                  <td className="p-3"><StatusBadge status={meta.canViewCostPrice ? 'Approved' : 'Inactive'} /></td>
                  <td className="p-3"><StatusBadge status={meta.canApprove ? 'Approved' : 'Inactive'} /></td>
                  <td className="p-3"><StatusBadge status={meta.canOverrideStatus ? 'Approved' : 'Inactive'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  if (section === 'branches' || section === 'warehouses' || section === 'territories' || section === 'routes' || section === 'departments') {
    const rows =
      section === 'branches'
        ? BD_BRANCHES.map((b) => ({ id: b.id, code: b.code, name: b.name, info: b.address, extra: b.managerName }))
        : section === 'warehouses'
        ? BD_WAREHOUSES.map((w) => ({ id: w.id, code: w.code, name: w.name, info: w.address, extra: `${w.capacityUnits.toLocaleString()} units` }))
        : section === 'territories'
        ? BD_TERRITORIES.map((t) => ({ id: t.id, code: t.id.toUpperCase(), name: t.name, info: `Monthly Target: ৳${t.monthlyTarget.toLocaleString()}`, extra: t.divisionId }))
        : section === 'routes'
        ? BD_ROUTES.map((r) => ({ id: r.id, code: r.code, name: r.name, info: `${r.stopsCount} stops • ${r.distanceKm} km`, extra: r.status }))
        : [
            { id: 'd1', code: 'DEP-01', name: 'Executive & Administration', info: 'Cumilla Corporate HQ', extra: '8 Staff' },
            { id: 'd2', code: 'DEP-02', name: 'National Sales & Distribution', info: 'Dhaka & Regional Hubs', extra: '50 Staff' },
            { id: 'd3', code: 'DEP-03', name: 'Finance & Accounts', info: 'AR/AP & Treasury', extra: '12 Staff' },
            { id: 'd4', code: 'DEP-04', name: 'Supply Chain & Fleet Logistics', info: '5 Depots & 30 Vehicles', extra: '35 Staff' },
            { id: 'd5', code: 'DEP-05', name: 'WhatsApp Fan Club & Marketing', info: 'Brand & Loyalty', extra: '10 Staff' },
          ];
    return (
      <div className="space-y-4">
        <PageHeader title={`Master Data — ${section.toUpperCase()}`} subtitle="Halima Group organizational structure across Bangladesh" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {rows.map((r) => (
            <Card key={r.id} className="p-4 text-xs space-y-1">
              <span className="text-[10px] font-bold text-brand">{r.code}</span>
              <h4 className="font-bold text-sm">{r.name}</h4>
              <p className="text-slate-500">{r.info}</p>
              <p className="font-semibold text-slate-700 pt-1">{r.extra}</p>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'notifications') {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Enterprise Notification Center"
          subtitle="Live alerts for onboarding, approvals, low stock, overdue invoices, expiry & WhatsApp messages"
          actions={
            <button
              onClick={async () => {
                const all = await db.notifications.toArray();
                await db.notifications.bulkPut(all.map((n) => ({ ...n, read: true })));
              }}
              className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold"
            >
              Mark All Read
            </button>
          }
        />
        <div className="space-y-2">
          {notifications.map((n) => (
            <Card key={n.id} className={`p-3.5 flex items-center justify-between text-xs ${!n.read ? 'border-brand/40 bg-brand-light/30' : ''}`}>
              <div>
                <p className="font-bold">{n.title}</p>
                <p className="text-slate-500">{n.message}</p>
              </div>
              <span className="text-[11px] text-slate-400">{formatDateTime(n.createdAt)}</span>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'audit-trail' || section === 'activity-logs' || section === 'login-history') {
    const logs = section === 'login-history' ? auditLogs.filter((l) => l.action === 'Login' || l.action === 'Logout') : auditLogs;
    const cols: ColumnDef<AuditLog, unknown>[] = [
      { accessorKey: 'timestamp', header: 'Timestamp', cell: ({ row }) => formatDateTime(row.original.timestamp) },
      { accessorKey: 'userName', header: 'User' },
      { accessorKey: 'role', header: 'Role' },
      { accessorKey: 'action', header: 'Action', cell: ({ row }) => <StatusBadge status={row.original.action} /> },
      { accessorKey: 'module', header: 'Module' },
      { accessorKey: 'recordId', header: 'Record ID' },
      { accessorKey: 'reason', header: 'Details / Reason' },
    ];
    return (
      <div className="space-y-4">
        <PageHeader title="System Audit Trail & Activity Logs" subtitle="Immutable trail of creations, approvals, stock deductions & payment reversals" />
        <DataTable title="Audit Trail" data={logs} columns={cols} searchKeys={['userName', 'action', 'module', 'recordId', 'reason']} />
      </div>
    );
  }

  // User Management
  return (
    <div className="space-y-4">
      <PageHeader title="User Management" subtitle="14 role-based enterprise demo accounts" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {DEMO_USERS.map((u) => (
          <Card key={u.id} className="p-4 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-brand text-white font-bold flex items-center justify-center">{u.avatarInitials}</div>
              <div>
                <p className="font-bold text-sm">{u.name}</p>
                <p className="text-slate-500">{u.designation}</p>
                <p className="text-[10px] text-slate-400">{u.email}</p>
              </div>
            </div>
            <StatusBadge status={u.status} />
          </Card>
        ))}
      </div>
    </div>
  );
}

// ================== SETTINGS MODULE ==================
export function SettingsModule({ section = 'company' }: { section?: string }) {
  const { currentUser } = useAppStore();
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const [form, setForm] = useState<Partial<AppSettings> | null>(null);

  const active = form || settings;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    await db.settings.put(active as AppSettings);
    Swal.fire('Settings Saved!', 'System configuration updated in IndexedDB.', 'success');
  };

  const handleResetDemo = async () => {
    const res = await Swal.fire({
      title: 'Reset All Demo Data?',
      text: 'All modified records will be restored to the deterministic Halima Group seed dataset.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ED1C24',
    });
    if (res.isConfirmed) {
      await api.resetDemoData(currentUser);
      Swal.fire('Restored!', 'Demo database reset complete.', 'success');
    }
  };

  const handleBackupJSON = async () => {
    const [customers, distributors, products, invoices] = await Promise.all([
      db.customers.toArray(),
      db.distributors.toArray(),
      db.products.toArray(),
      db.invoices.toArray(),
    ]);
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), customers, distributors, products, invoices }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `halima-crm-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (section === 'reset-demo') {
    return (
      <div className="space-y-4">
        <PageHeader title="Reset Demo Data" subtitle="Restore initial Halima Group Bangladesh enterprise dataset" />
        <Card className="p-6 max-w-xl space-y-4">
          <p className="text-xs text-slate-600">
            Clicking below clears current browser IndexedDB edits and regenerates all 100 distributors, 1,500 retailers, 200 products,
            1,500 invoices, 10,000 Fan Club members, and reconciled financial ledgers.
          </p>
          <button onClick={handleResetDemo} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand text-white text-xs font-bold">
            <RotateCcw className="w-4 h-4" /> Reset Demo Data Now
          </button>
        </Card>
      </div>
    );
  }

  if (section === 'backup') {
    return (
      <div className="space-y-4">
        <PageHeader title="Backup & Restore" subtitle="Export local IndexedDB snapshot for demonstration archiving" />
        <Card className="p-6 max-w-xl space-y-4">
          <button onClick={handleBackupJSON} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand text-white text-xs font-bold">
            <Download className="w-4 h-4" /> Download JSON Database Snapshot
          </button>
        </Card>
      </div>
    );
  }

  if (section === 'about') {
    return (
      <div className="space-y-4">
        <PageHeader title="About Halima Group Enterprise CRM" subtitle="Client Demonstration Prototype — Bangladesh Distribution & Loyalty Suite" />
        <Card className="p-6 max-w-2xl space-y-3 text-xs">
          <img src="/assets/brand/halima-logo-original.png" alt="Halima Group" className="h-14 w-auto object-contain" />
          <p className="font-bold text-sm">Halima Group — Enterprise CRM & Distribution Management System v1.0</p>
          <p className="text-slate-600">
            Built with React 18, TypeScript, Tailwind CSS, Dexie.js (IndexedDB), SWR Caching, Recharts, TanStack Table, React Flow, jsPDF & XLSX.
            Architected with clean API separation for seamless migration to Laravel 11 + MySQL + Sanctum backend.
          </p>
        </Card>
      </div>
    );
  }

  if (!active) return null;

  return (
    <div className="space-y-4">
      <PageHeader title={`System Settings — ${section.replace(/-/g, ' ').toUpperCase()}`} subtitle="Configure Halima Group corporate identity, BDT tax rules, numbering & loyalty ratios" />
      <Card className="p-5 max-w-4xl">
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className="font-semibold block mb-1">Company Name</label><input value={active.companyName || ''} onChange={(e) => setForm({ ...active, companyName: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Website</label><input value={active.website || ''} onChange={(e) => setForm({ ...active, website: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div className="sm:col-span-2"><label className="font-semibold block mb-1">Corporate Address</label><input value={active.address || ''} onChange={(e) => setForm({ ...active, address: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Currency Symbol</label><input value={active.currencySymbol || '৳'} onChange={(e) => setForm({ ...active, currencySymbol: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Default VAT / Tax Rate (%)</label><input type="number" value={active.taxRateDefault ?? 5} onChange={(e) => setForm({ ...active, taxRateDefault: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Invoice Prefix</label><input value={active.invoicePrefix || 'INV'} onChange={(e) => setForm({ ...active, invoicePrefix: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Fan Club Joining Bonus (Pts)</label><input type="number" value={active.joiningBonusPoints ?? 100} onChange={(e) => setForm({ ...active, joiningBonusPoints: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Simulated SMTP Server</label><input value={active.emailSmtpMock || ''} onChange={(e) => setForm({ ...active, emailSmtpMock: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Simulated SMS Gateway</label><input value={active.smsGatewayMock || ''} onChange={(e) => setForm({ ...active, smsGatewayMock: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
          </div>
          <div className="flex items-center justify-between pt-3 border-t">
            <label className="inline-flex items-center gap-2 font-semibold">
              <input type="checkbox" checked={Boolean(active.autoApproveAdminExpenses)} onChange={(e) => setForm({ ...active, autoApproveAdminExpenses: e.target.checked })} />
              Auto-approve Admin & Accounts Manager expenses
            </label>
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand text-white font-bold">
              <Save className="w-3.5 h-3.5" /> Save Settings
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
