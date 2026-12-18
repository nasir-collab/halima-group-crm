import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ColumnDef } from '@tanstack/react-table';
import { db } from '@/db/database';
import { BD_DIVISIONS, BD_DISTRICTS, BD_TERRITORIES } from '@/data/bdLocations';
import { Distributor, DistributorStage, VerificationDoc } from '@/types';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import { Card, Modal, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { DataTable } from '@/components/table/DataTable';
import { A4DocumentModal } from '@/components/print/A4DocumentModal';
import { formatBDT, formatCompactBDT, formatDate, formatDateTime } from '@/utils/formatters';
import {
  Building2,
  CheckCircle2,
  FileCheck2,
  MapPin,
  Plus,
  ShieldCheck,
  Upload,
  XCircle,
  Eye,
  Kanban,
  Table as TableIcon,
  FileText,
  ArrowRight,
} from 'lucide-react';
import Swal from 'sweetalert2';

const PIPELINE_STAGES: DistributorStage[] = [
  'New Application',
  'Document Pending',
  'Under Verification',
  'Field Verification',
  'Finance Review',
  'Management Approval',
  'Agreement Pending',
  'Active Distributor',
];

export function DistributorModule({
  mode = 'all',
}: {
  mode?:
    | 'dashboard'
    | 'all'
    | 'onboarding'
    | 'applications'
    | 'pipeline'
    | 'kyc'
    | 'documents'
    | 'approvals'
    | 'territory'
    | 'mapping'
    | 'retailers'
    | 'orders'
    | 'inventory'
    | 'credit'
    | 'targets'
    | 'performance'
    | 'ledger'
    | 'agreements'
    | 'suspended';
}) {
  const { currentUser } = useAppStore();
  const distributors = useLiveQuery(() => db.distributors.toArray(), []) || [];
  const retailers = useLiveQuery(() => db.retailers.toArray(), []) || [];
  const salespersons = useLiveQuery(() => db.salespersons.toArray(), []) || [];
  const orders = useLiveQuery(() => db.salesOrders.toArray(), []) || [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) || [];

  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [wizardOpen, setWizardOpen] = useState(mode === 'onboarding');
  const [step, setStep] = useState(1);
  const [profileDist, setProfileDist] = useState<Distributor | null>(null);
  const [profileTab, setProfileTab] = useState<
    'overview' | 'retailers' | 'orders' | 'invoices' | 'documents' | 'timeline'
  >('overview');
  const [agreementDist, setAgreementDist] = useState<Distributor | null>(null);

  const [wizard, setWizard] = useState<Partial<Distributor>>({
    businessName: '',
    ownerName: '',
    mobile: '',
    whatsapp: '',
    email: '',
    businessType: 'Sole Proprietorship',
    yearsInBusiness: 5,
    currentBrands: 'Halima Telecom, Walton',
    monthlyTurnover: 2500000,
    employeeCount: 8,
    divisionId: 'div-ctg',
    districtId: 'dst-cml',
    upazila: 'Adorsho Sadar',
    postalCode: '3500',
    address: '',
    warehouseAddress: '',
    lat: 23.4607,
    lng: 91.1809,
    requestedCreditLimit: 2000000,
    approvedCreditLimit: 2000000,
    securityDeposit: 500000,
    paymentTermsDays: 15,
    bankReference: 'Islami Bank Bangladesh • Cumilla Br.',
    expectedMonthlySales: 2500000,
    warehouseCapacitySqFt: 2400,
    territoryId: 'ter-08',
    salesManagerId: 'sp-001',
    salesRepId: 'sp-006',
    productCategories: ['Mobile Chargers', 'Power Banks', 'LED & Lighting', 'Halima Mobile'],
    priceListTier: 'Tier A (National)',
    monthlyTarget: 2200000,
    documents: [
      { id: 'wd-1', docType: 'National ID', fileName: 'owner_nid_masked.pdf', maskedNumber: 'NID-****-9921', status: 'Pending', uploadedAt: new Date().toISOString().slice(0, 10) },
      { id: 'wd-2', docType: 'Trade Licence', fileName: 'trade_licence_2026.pdf', maskedNumber: 'TL-CML-****412', status: 'Pending', uploadedAt: new Date().toISOString().slice(0, 10) },
      { id: 'wd-3', docType: 'TIN Certificate', fileName: 'tin_cert.pdf', maskedNumber: 'TIN-****-7731', status: 'Pending', uploadedAt: new Date().toISOString().slice(0, 10) },
      { id: 'wd-4', docType: 'VAT Registration', fileName: 'bin_vat_cert.pdf', maskedNumber: 'BIN-****-0402', status: 'Pending', uploadedAt: new Date().toISOString().slice(0, 10) },
      { id: 'wd-5', docType: 'Agreement', fileName: 'halima_dist_agreement.pdf', maskedNumber: 'AGR-2026-NEW', status: 'Pending', uploadedAt: new Date().toISOString().slice(0, 10) },
    ],
  });

  const filteredData = useMemo(() => {
    if (mode === 'applications' || mode === 'kyc' || mode === 'documents' || mode === 'approvals') {
      return distributors.filter((d) => d.status === 'Pending');
    }
    if (mode === 'suspended') {
      return distributors.filter((d) => d.status === 'Suspended' || d.status === 'Rejected');
    }
    return distributors;
  }, [distributors, mode]);

  const submitWizard = async (activateNow: boolean) => {
    if (!wizard.businessName || !wizard.ownerName || !wizard.mobile) {
      Swal.fire('Required Info Missing', 'Please complete Business Name, Owner Name & Mobile in Step 1.', 'warning');
      setStep(1);
      return;
    }
    const saved = await api.saveDistributor(
      { ...wizard, stage: activateNow ? 'Agreement Pending' : 'New Application', status: 'Pending' },
      currentUser
    );
    if (activateNow) {
      await api.advanceDistributorStage(saved.id, 'Active Distributor', currentUser, 'Approved & activated from Onboarding Wizard', wizard.approvedCreditLimit);
      Swal.fire(
        'Distributor Activated!',
        `${saved.businessName} (${saved.distributorCode}) is now Active. Customer account, ledger, territory & simulated WhatsApp welcome message created!`,
        'success'
      );
    } else {
      Swal.fire('Application Submitted!', `${saved.applicationNo} entered the onboarding pipeline.`, 'success');
    }
    setWizardOpen(false);
    setStep(1);
  };

  const handleDocUploadSim = (docType: VerificationDoc['docType']) => {
    const newDoc: VerificationDoc = {
      id: `wd-${Date.now()}`,
      docType,
      fileName: `${docType.toLowerCase().replace(/\s+/g, '_')}_verified.pdf`,
      maskedNumber: `DOC-****-${Math.floor(1000 + Math.random() * 8999)}`,
      status: 'Verified',
      uploadedAt: new Date().toISOString().slice(0, 10),
    };
    setWizard((prev) => ({
      ...prev,
      documents: [...(prev.documents || []).filter((d) => d.docType !== docType), newDoc],
    }));
  };

  const columns: ColumnDef<Distributor, unknown>[] = [
    { accessorKey: 'distributorCode', header: 'Code' },
    {
      accessorKey: 'businessName',
      header: 'Distributor Business',
      cell: ({ row }) => (
        <div>
          <button onClick={() => { setProfileDist(row.original); setProfileTab('overview'); }} className="font-bold text-[#172033] dark:text-white hover:text-brand text-left">
            {row.original.businessName}
          </button>
          <p className="text-[11px] text-slate-400">{row.original.ownerName} • {row.original.mobile}</p>
        </div>
      ),
    },
    {
      id: 'location',
      header: 'District / Territory',
      cell: ({ row }) => {
        const dist = BD_DISTRICTS.find((d) => d.id === row.original.districtId)?.name || row.original.upazila;
        const ter = BD_TERRITORIES.find((t) => t.id === row.original.territoryId)?.name || row.original.territoryId;
        return (
          <div>
            <p className="font-medium">{dist}</p>
            <p className="text-[10px] text-slate-400 truncate max-w-[160px]">{ter}</p>
          </div>
        );
      },
    },
    { accessorKey: 'retailerCount', header: 'Retailers', cell: ({ row }) => <span className="font-bold text-blue-600">{row.original.retailerCount}</span> },
    { accessorKey: 'approvedCreditLimit', header: 'Credit Limit', cell: ({ row }) => formatBDT(row.original.approvedCreditLimit) },
    { accessorKey: 'achievedSales', header: 'Achieved Sales', cell: ({ row }) => <span className="font-bold">{formatCompactBDT(row.original.achievedSales)}</span> },
    { accessorKey: 'stage', header: 'Stage', cell: ({ row }) => <StatusBadge status={row.original.stage} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <button onClick={() => { setProfileDist(row.original); setProfileTab('overview'); }} className="p-1.5 rounded border hover:bg-slate-50" title="360 Profile">
            <Eye className="w-3.5 h-3.5 text-brand" />
          </button>
          <button onClick={() => setAgreementDist(row.original)} className="p-1.5 rounded border hover:bg-slate-50" title="Print Agreement">
            <FileText className="w-3.5 h-3.5" />
          </button>
          {row.original.status === 'Pending' && (
            <button
              onClick={async () => {
                await api.advanceDistributorStage(row.original.id, 'Active Distributor', currentUser, 'Quick Approved');
                Swal.fire('Approved!', `${row.original.businessName} activated!`, 'success');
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

  // Specialized Territory Mapping & Retailer Assignment View
  if (mode === 'territory' || mode === 'mapping') {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Territory Allocation & Distributor Mapping"
          subtitle="Assign Bangladesh districts, sales territories & representatives across active distributors"
          actions={
            <button onClick={() => setWizardOpen(true)} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
              + New Distributor Onboarding
            </button>
          }
        />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {distributors.slice(0, 18).map((d) => {
            const distRetailers = retailers.filter((r) => r.distributorId === d.id);
            const ter = BD_TERRITORIES.find((t) => t.id === d.territoryId);
            const rep = salespersons.find((s) => s.id === d.salesRepId);
            return (
              <Card key={d.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[10px] font-bold text-brand">{d.distributorCode}</p>
                    <h4 className="text-sm font-bold">{d.businessName}</h4>
                    <p className="text-[11px] text-slate-500">{BD_DISTRICTS.find((x) => x.id === d.districtId)?.name} • {ter?.name}</p>
                  </div>
                  <StatusBadge status={d.status} />
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 dark:bg-slate-800 p-2.5 rounded-lg">
                  <div>
                    <p className="text-[10px] text-slate-400">Assigned Retailers</p>
                    <p className="font-bold text-blue-600">{distRetailers.length} shops</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Sales Rep</p>
                    <p className="font-semibold truncate">{rep?.name || 'Unassigned'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <select
                    value={d.territoryId}
                    onChange={async (e) => {
                      await db.distributors.update(d.id, { territoryId: e.target.value });
                      Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Territory Updated', showConfirmButton: false, timer: 1400 });
                    }}
                    className="flex-1 px-2 py-1.5 border rounded-lg text-[11px] bg-white dark:bg-slate-900"
                  >
                    {BD_TERRITORIES.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                  <button onClick={() => { setProfileDist(d); setProfileTab('retailers'); }} className="px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold hover:bg-slate-50">
                    360°
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={
          mode === 'pipeline'
            ? 'Distributor Onboarding Pipeline'
            : mode === 'kyc' || mode === 'documents'
            ? 'KYC & Document Verification Desk'
            : 'Distributor Management'
        }
        subtitle="End-to-end 8-stage distributor onboarding, KYC verification, territory mapping & 360° partner profiles"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {(mode === 'pipeline' || mode === 'applications') && (
              <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                <button
                  onClick={() => setViewMode('kanban')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold ${viewMode === 'kanban' ? 'bg-white shadow text-brand' : 'text-slate-500'}`}
                >
                  <Kanban className="w-3.5 h-3.5" /> Kanban
                </button>
                <button
                  onClick={() => setViewMode('table')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold ${viewMode === 'table' ? 'bg-white shadow text-brand' : 'text-slate-500'}`}
                >
                  <TableIcon className="w-3.5 h-3.5" /> Table
                </button>
              </div>
            )}
            <button
              onClick={() => { setStep(1); setWizardOpen(true); }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold hover:bg-brand-dark shadow-sm"
            >
              <Plus className="w-4 h-4" /> Distributor Onboarding Wizard
            </button>
          </div>
        }
      />

      {/* Pipeline Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-3.5"><p className="text-[11px] text-slate-500">Total Distributors</p><p className="text-xl font-extrabold mt-1">{distributors.length}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-slate-500">Active Partners</p><p className="text-xl font-extrabold text-emerald-600 mt-1">{distributors.filter((d) => d.status === 'Active').length}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-slate-500">Pending Verification</p><p className="text-xl font-extrabold text-amber-600 mt-1">{distributors.filter((d) => d.status === 'Pending').length}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-slate-500">Approved Credit Pool</p><p className="text-xl font-extrabold text-brand mt-1">{formatCompactBDT(distributors.reduce((s, d) => s + d.approvedCreditLimit, 0))}</p></Card>
      </div>

      {/* Kanban Pipeline or Enterprise DataTable */}
      {(mode === 'pipeline' || mode === 'applications') && viewMode === 'kanban' ? (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {PIPELINE_STAGES.map((st, sIdx) => {
            const stageItems = distributors.filter((d) => d.stage === st);
            const nextStage = PIPELINE_STAGES[sIdx + 1];
            return (
              <div key={st} className="w-72 shrink-0 bg-slate-100/90 dark:bg-slate-900 rounded-xl p-3 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-bold text-[#172033] dark:text-white">{st}</span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 border">{stageItems.length}</span>
                </div>
                <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-0.5">
                  {stageItems.slice(0, 12).map((d) => (
                    <Card key={d.id} className="p-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[10px] font-mono text-brand font-bold">{d.applicationNo}</p>
                          <button onClick={() => { setProfileDist(d); setProfileTab('documents'); }} className="text-xs font-bold text-left hover:text-brand">
                            {d.businessName}
                          </button>
                          <p className="text-[11px] text-slate-500">{d.ownerName} • {BD_DISTRICTS.find((x) => x.id === d.districtId)?.name}</p>
                        </div>
                        <StatusBadge status={d.kycStatus} />
                      </div>
                      <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100">
                        <span className="text-slate-500">Req: <strong>{formatCompactBDT(d.requestedCreditLimit)}</strong></span>
                        {nextStage && (
                          <button
                            onClick={async () => {
                              await api.advanceDistributorStage(d.id, nextStage, currentUser, `Advanced to ${nextStage}`);
                              Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: `Moved to ${nextStage}`, showConfirmButton: false, timer: 1500 });
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-brand text-white text-[10px] font-bold hover:bg-brand-dark"
                          >
                            Advance <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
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
          title="Distributors"
          data={filteredData}
          columns={columns}
          searchPlaceholder="Search distributor code, business, owner or mobile..."
          searchKeys={['distributorCode', 'applicationNo', 'businessName', 'ownerName', 'mobile']}
          statusFilterKey="stage"
          statusOptions={[...PIPELINE_STAGES, 'Suspended', 'Rejected']}
        />
      )}

      {/* 6-STEP DISTRIBUTOR ONBOARDING WIZARD MODAL */}
      <Modal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        title="Halima Group — 6-Step Distributor Onboarding Wizard"
        subtitle="Complete KYC, location coordinates, financial credit assessment & territory mapping"
        maxWidth="max-w-4xl"
      >
        <div className="space-y-5 text-xs">
          {/* Stepper Bar */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {[
              '1. Business Info',
              '2. Location & GPS',
              '3. KYC Documents',
              '4. Financial Credit',
              '5. Territory Map',
              '6. Review & Approve',
            ].map((label, idx) => {
              const sNum = idx + 1;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setStep(sNum)}
                  className={`px-2 py-2 rounded-lg font-bold text-[11px] text-center border transition-colors ${
                    step === sNum
                      ? 'bg-brand text-white border-brand'
                      : step > sNum
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-50 text-slate-500 border-slate-200'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="font-semibold block mb-1">Business Name *</label><input value={wizard.businessName || ''} onChange={(e) => setWizard({ ...wizard, businessName: e.target.value })} placeholder="e.g. Padma Electronics Distribution" className="w-full px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold block mb-1">Owner / Proprietor Name *</label><input value={wizard.ownerName || ''} onChange={(e) => setWizard({ ...wizard, ownerName: e.target.value })} placeholder="e.g. Md. Rafiqul Islam" className="w-full px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold block mb-1">Mobile Number *</label><input value={wizard.mobile || ''} onChange={(e) => setWizard({ ...wizard, mobile: e.target.value })} placeholder="+880 17XX-XXXXXX" className="w-full px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold block mb-1">WhatsApp Number</label><input value={wizard.whatsapp || ''} onChange={(e) => setWizard({ ...wizard, whatsapp: e.target.value })} placeholder="+880 17XX-XXXXXX" className="w-full px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold block mb-1">Email</label><input type="email" value={wizard.email || ''} onChange={(e) => setWizard({ ...wizard, email: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
              <div>
                <label className="font-semibold block mb-1">Business Type</label>
                <select value={wizard.businessType} onChange={(e) => setWizard({ ...wizard, businessType: e.target.value as Distributor['businessType'] })} className="w-full px-3 py-2 border rounded-lg">
                  <option>Sole Proprietorship</option>
                  <option>Partnership</option>
                  <option>Private Limited</option>
                </select>
              </div>
              <div><label className="font-semibold block mb-1">Years in Business</label><input type="number" value={wizard.yearsInBusiness || 3} onChange={(e) => setWizard({ ...wizard, yearsInBusiness: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold block mb-1">Monthly Turnover (BDT)</label><input type="number" value={wizard.monthlyTurnover || 0} onChange={(e) => setWizard({ ...wizard, monthlyTurnover: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold block mb-1">Current Brands Handled</label><input value={wizard.currentBrands || ''} onChange={(e) => setWizard({ ...wizard, currentBrands: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold block mb-1">Number of Employees</label><input type="number" value={wizard.employeeCount || 5} onChange={(e) => setWizard({ ...wizard, employeeCount: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">Division</label>
                <select value={wizard.divisionId} onChange={(e) => setWizard({ ...wizard, divisionId: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                  {BD_DIVISIONS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">District</label>
                <select
                  value={wizard.districtId}
                  onChange={(e) => {
                    const dist = BD_DISTRICTS.find((x) => x.id === e.target.value);
                    setWizard({ ...wizard, districtId: e.target.value, lat: dist?.lat, lng: dist?.lng });
                  }}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  {BD_DISTRICTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div><label className="font-semibold block mb-1">Upazila / Thana</label><input value={wizard.upazila || ''} onChange={(e) => setWizard({ ...wizard, upazila: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold block mb-1">Postal Code</label><input value={wizard.postalCode || ''} onChange={(e) => setWizard({ ...wizard, postalCode: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
              <div className="sm:col-span-2"><label className="font-semibold block mb-1">Showroom / Office Address</label><input value={wizard.address || ''} onChange={(e) => setWizard({ ...wizard, address: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
              <div className="sm:col-span-2"><label className="font-semibold block mb-1">Warehouse / Godown Address</label><input value={wizard.warehouseAddress || ''} onChange={(e) => setWizard({ ...wizard, warehouseAddress: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold block mb-1">GPS Latitude</label><input type="number" step="0.0001" value={wizard.lat || 23.8103} onChange={(e) => setWizard({ ...wizard, lat: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold block mb-1">GPS Longitude</label><input type="number" step="0.0001" value={wizard.lng || 90.4125} onChange={(e) => setWizard({ ...wizard, lng: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="p-4 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 text-center space-y-2">
                <Upload className="w-6 h-6 text-brand mx-auto" />
                <p className="font-bold">Simulated KYC & Compliance Document Upload</p>
                <p className="text-[11px] text-slate-500">Click any document type below to simulate attachment & verification (no sensitive files stored).</p>
                <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                  {(['National ID', 'Trade Licence', 'TIN Certificate', 'VAT Registration', 'Bank Solvency', 'Shop Photo', 'Agreement'] as VerificationDoc['docType'][]).map((dt) => (
                    <button key={dt} type="button" onClick={() => handleDocUploadSim(dt)} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-brand text-[11px] font-semibold">
                      + Upload {dt}
                    </button>
                  ))}
                </div>
              </div>
              <div className="divide-y border rounded-xl">
                {(wizard.documents || []).map((doc) => (
                  <div key={doc.id} className="p-2.5 flex items-center justify-between">
                    <div>
                      <p className="font-bold">{doc.docType} — <span className="font-mono text-slate-500">{doc.maskedNumber}</span></p>
                      <p className="text-[10px] text-slate-400">{doc.fileName} • Uploaded {doc.uploadedAt}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={doc.status} />
                      <button
                        type="button"
                        onClick={() =>
                          setWizard({
                            ...wizard,
                            documents: (wizard.documents || []).map((d) => (d.id === doc.id ? { ...d, status: 'Verified' } : d)),
                          })
                        }
                        className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-bold"
                      >
                        Verify
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="font-semibold block mb-1">Requested Credit Limit (BDT)</label><input type="number" value={wizard.requestedCreditLimit || 0} onChange={(e) => setWizard({ ...wizard, requestedCreditLimit: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold block mb-1">Approved Credit Limit (BDT)</label><input type="number" value={wizard.approvedCreditLimit || 0} onChange={(e) => setWizard({ ...wizard, approvedCreditLimit: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold block mb-1">Security Deposit (BDT)</label><input type="number" value={wizard.securityDeposit || 0} onChange={(e) => setWizard({ ...wizard, securityDeposit: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold block mb-1">Payment Terms (Days)</label><input type="number" value={wizard.paymentTermsDays || 15} onChange={(e) => setWizard({ ...wizard, paymentTermsDays: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold block mb-1">Bank Reference</label><input value={wizard.bankReference || ''} onChange={(e) => setWizard({ ...wizard, bankReference: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold block mb-1">Warehouse Capacity (Sq.Ft.)</label><input type="number" value={wizard.warehouseCapacitySqFt || 2000} onChange={(e) => setWizard({ ...wizard, warehouseCapacitySqFt: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
            </div>
          )}

          {step === 5 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">Assigned Territory</label>
                <select value={wizard.territoryId} onChange={(e) => setWizard({ ...wizard, territoryId: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                  {BD_TERRITORIES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">Assigned Sales Representative</label>
                <select value={wizard.salesRepId} onChange={(e) => setWizard({ ...wizard, salesRepId: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                  {salespersons.map((sp) => <option key={sp.id} value={sp.id}>{sp.name} ({sp.designation})</option>)}
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">Distributor Price List Tier</label>
                <select value={wizard.priceListTier} onChange={(e) => setWizard({ ...wizard, priceListTier: e.target.value as Distributor['priceListTier'] })} className="w-full px-3 py-2 border rounded-lg">
                  <option>Tier A (National)</option>
                  <option>Tier B (Regional)</option>
                  <option>Tier C (Standard)</option>
                </select>
              </div>
              <div><label className="font-semibold block mb-1">Monthly Sales Target (BDT)</label><input type="number" value={wizard.monthlyTarget || 0} onChange={(e) => setWizard({ ...wizard, monthlyTarget: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border space-y-2">
                <h4 className="font-extrabold text-sm text-[#172033]">Application Summary — {wizard.businessName || 'Unnamed Business'}</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div><span className="text-slate-400">Owner:</span> <strong>{wizard.ownerName || '—'}</strong></div>
                  <div><span className="text-slate-400">Mobile:</span> <strong>{wizard.mobile || '—'}</strong></div>
                  <div><span className="text-slate-400">District:</span> <strong>{BD_DISTRICTS.find((d) => d.id === wizard.districtId)?.name}</strong></div>
                  <div><span className="text-slate-400">Credit Limit:</span> <strong className="text-brand">{formatBDT(wizard.approvedCreditLimit)}</strong></div>
                  <div><span className="text-slate-400">Security Deposit:</span> <strong>{formatBDT(wizard.securityDeposit)}</strong></div>
                  <div><span className="text-slate-400">Monthly Target:</span> <strong>{formatBDT(wizard.monthlyTarget)}</strong></div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button type="button" onClick={() => submitWizard(false)} className="px-4 py-2 rounded-xl border border-slate-300 font-bold hover:bg-slate-50">
                  Submit to Verification Pipeline
                </button>
                <button type="button" onClick={() => submitWizard(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700">
                  <ShieldCheck className="w-4 h-4" /> Approve & Activate Distributor Now
                </button>
              </div>
            </div>
          )}

          {/* Step Navigation Footer */}
          <div className="flex justify-between pt-3 border-t">
            <button type="button" disabled={step === 1} onClick={() => setStep((s) => Math.max(1, s - 1))} className="px-4 py-2 rounded-lg border disabled:opacity-40">
              Previous
            </button>
            {step < 6 && (
              <button type="button" onClick={() => setStep((s) => Math.min(6, s + 1))} className="px-4 py-2 rounded-lg bg-brand text-white font-bold">
                Next Step →
              </button>
            )}
          </div>
        </div>
      </Modal>

      {/* DISTRIBUTOR 360-DEGREE PROFILE MODAL */}
      <Modal
        open={Boolean(profileDist)}
        onClose={() => setProfileDist(null)}
        title={profileDist?.businessName || 'Distributor 360°'}
        subtitle={`${profileDist?.distributorCode} • ${profileDist?.priceListTier} • Credit Limit: ${formatBDT(profileDist?.approvedCreditLimit)}`}
        maxWidth="max-w-5xl"
      >
        {profileDist && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Card className="p-3"><p className="text-slate-400">Achieved Sales</p><p className="text-lg font-extrabold text-emerald-600">{formatCompactBDT(profileDist.achievedSales)}</p></Card>
              <Card className="p-3"><p className="text-slate-400">Outstanding</p><p className="text-lg font-extrabold text-brand">{formatBDT(profileDist.currentBalance)}</p></Card>
              <Card className="p-3"><p className="text-slate-400">Assigned Retailers</p><p className="text-lg font-extrabold text-blue-600">{retailers.filter((r) => r.distributorId === profileDist.id).length}</p></Card>
              <Card className="p-3"><p className="text-slate-400">Target Achievement</p><p className="text-lg font-extrabold">{profileDist.monthlyTarget > 0 ? Math.round((profileDist.achievedSales / profileDist.monthlyTarget) * 100) : 0}%</p></Card>
            </div>

            <div className="flex flex-wrap gap-1.5 border-b pb-2">
              {(['overview', 'retailers', 'orders', 'invoices', 'documents', 'timeline'] as const).map((t) => (
                <button key={t} onClick={() => setProfileTab(t)} className={`px-3 py-1.5 rounded-lg font-bold capitalize ${profileTab === t ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600'}`}>
                  {t}
                </button>
              ))}
              <button onClick={() => setAgreementDist(profileDist)} className="ml-auto px-3 py-1.5 rounded-lg border border-brand text-brand font-bold">
                Print Agreement
              </button>
            </div>

            {profileTab === 'overview' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border">
                <p><strong>Owner:</strong> {profileDist.ownerName}</p>
                <p><strong>Mobile / WhatsApp:</strong> {profileDist.mobile}</p>
                <p><strong>Showroom:</strong> {profileDist.address}</p>
                <p><strong>Warehouse:</strong> {profileDist.warehouseAddress}</p>
                <p><strong>Bank Ref:</strong> {profileDist.bankReference}</p>
                <p><strong>Security Deposit:</strong> {formatBDT(profileDist.securityDeposit)}</p>
              </div>
            )}

            {profileTab === 'retailers' && (
              <div className="max-h-72 overflow-y-auto divide-y border rounded-xl">
                {retailers.filter((r) => r.distributorId === profileDist.id).map((r) => (
                  <div key={r.id} className="p-2.5 flex justify-between items-center">
                    <div>
                      <p className="font-bold">{r.shopName} ({r.retailerCode})</p>
                      <p className="text-[11px] text-slate-500">{r.ownerName} • {r.phone}</p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                ))}
              </div>
            )}

            {profileTab === 'orders' && (
              <div className="max-h-72 overflow-y-auto divide-y border rounded-xl">
                {orders.filter((o) => o.distributorId === profileDist.id).slice(0, 20).map((o) => (
                  <div key={o.id} className="p-2.5 flex justify-between items-center">
                    <div>
                      <p className="font-bold">{o.orderNo} ({o.orderLevel})</p>
                      <p className="text-[11px] text-slate-500">{formatDate(o.orderDate)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{formatBDT(o.grandTotal)}</p>
                      <StatusBadge status={o.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {profileTab === 'invoices' && (
              <div className="max-h-72 overflow-y-auto divide-y border rounded-xl">
                {invoices.filter((i) => i.distributorId === profileDist.id).slice(0, 20).map((i) => (
                  <div key={i.id} className="p-2.5 flex justify-between items-center">
                    <div>
                      <p className="font-bold">{i.invoiceNo}</p>
                      <p className="text-[11px] text-slate-500">{formatDate(i.invoiceDate)} • Due: {formatDate(i.dueDate)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{formatBDT(i.grandTotal)}</p>
                      <StatusBadge status={i.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {profileTab === 'documents' && (
              <div className="divide-y border rounded-xl">
                {profileDist.documents.map((doc) => (
                  <div key={doc.id} className="p-3 flex items-center justify-between">
                    <div>
                      <p className="font-bold">{doc.docType} ({doc.maskedNumber})</p>
                      <p className="text-[11px] text-slate-400">{doc.fileName}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={doc.status} />
                      {doc.status !== 'Verified' && (
                        <button
                          onClick={async () => {
                            const updatedDocs = profileDist.documents.map((x) => (x.id === doc.id ? { ...x, status: 'Verified' as const } : x));
                            await db.distributors.update(profileDist.id, { documents: updatedDocs });
                            setProfileDist({ ...profileDist, documents: updatedDocs });
                          }}
                          className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-bold"
                        >
                          Mark Verified
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {profileTab === 'timeline' && (
              <div className="space-y-2">
                {profileDist.timeline.map((t) => (
                  <div key={t.id} className="p-3 rounded-xl bg-slate-50 border flex items-center justify-between">
                    <div>
                      <p className="font-bold">{t.stage} — {t.action}</p>
                      <p className="text-[11px] text-slate-500">By {t.by} {t.note ? `• ${t.note}` : ''}</p>
                    </div>
                    <span className="text-[11px] text-slate-400">{formatDateTime(t.at)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {agreementDist && (
        <A4DocumentModal
          open={Boolean(agreementDist)}
          onClose={() => setAgreementDist(null)}
          docType="DISTRIBUTOR AGREEMENT"
          docNumber={`AGR-${agreementDist.distributorCode}`}
          date={agreementDist.createdAt}
          partyTitle="Authorized Distributor"
          partyName={agreementDist.businessName}
          partyAddress={agreementDist.address}
          partyPhone={agreementDist.mobile}
          terms={`Territory: ${BD_TERRITORIES.find((t) => t.id === agreementDist.territoryId)?.name}. Approved Credit Limit: ${formatBDT(agreementDist.approvedCreditLimit)}. Security Deposit: ${formatBDT(agreementDist.securityDeposit)}. Payment Terms: Net ${agreementDist.paymentTermsDays} days.`}
          notes="This agreement binds the authorized distributor to Halima Group Bangladesh retail distribution standards and pricing tiers."
        />
      )}
    </div>
  );
}
