import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ColumnDef } from '@tanstack/react-table';
import { db } from '@/db/database';
import { BD_WAREHOUSES } from '@/data/bdLocations';
import { Product, ProductBatch, ProductCategory, StockAdjustment, StockMovement } from '@/types';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import { ROLE_META } from '@/data/demoAccounts';
import { Card, Modal, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { DataTable } from '@/components/table/DataTable';
import { formatBDT, formatCompactBDT, formatDate, daysUntil } from '@/utils/formatters';
import { Plus, LayoutGrid, Table as TableIcon, Eye, Barcode, AlertTriangle, CheckCircle2, Trash2 } from 'lucide-react';
import Swal from 'sweetalert2';

// ================== PRODUCT MODULE ==================
export function ProductModule({
  mode = 'catalogue',
}: {
  mode?: 'catalogue' | 'new' | 'categories' | 'brands' | 'variants' | 'uom' | 'price-lists' | 'distributor-pricing' | 'retailer-pricing' | 'barcodes';
}) {
  const { currentUser } = useAppStore();
  const canSeeCost = ROLE_META[currentUser?.role || 'super_admin'].canViewCostPrice;
  const products = useLiveQuery(() => db.products.toArray(), []) || [];
  const categories = useLiveQuery(() => db.categories.toArray(), []) || [];
  const batches = useLiveQuery(() => db.batches.toArray(), []) || [];
  const movements = useLiveQuery(() => db.stockMovements.toArray(), []) || [];

  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [formOpen, setFormOpen] = useState(mode === 'new');
  const [detailPrd, setDetailPrd] = useState<Product | null>(null);
  const [catModal, setCatModal] = useState(false);
  const [catForm, setCatForm] = useState<Partial<ProductCategory>>({ name: '', description: '', sortOrder: 16, status: 'Active' });

  const [form, setForm] = useState<Partial<Product>>({
    name: '',
    sku: '',
    categoryId: 'cat-01',
    brand: 'Halima Telecom',
    unit: 'Pcs',
    purchasePrice: 250,
    sellingPrice: 420,
    distributorPrice: 325,
    retailerPrice: 365,
    minStockLevel: 80,
    taxRate: 5,
    warrantyMonths: 12,
    status: 'Active',
  });

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.sku) {
      Swal.fire('Validation Error', 'Product Name & SKU are required.', 'warning');
      return;
    }
    const cat = categories.find((c) => c.id === form.categoryId);
    const count = await db.products.count();
    await db.products.put({
      id: form.id || `prd-${Date.now()}`,
      sku: form.sku.toUpperCase(),
      productCode: form.productCode || `PRD-${String(count + 1).padStart(4, '0')}`,
      name: form.name,
      categoryId: form.categoryId || 'cat-01',
      categoryName: cat?.name || 'Mobile Chargers',
      brand: form.brand || 'Halima Telecom',
      unit: form.unit || 'Pcs',
      purchasePrice: Number(form.purchasePrice || 0),
      sellingPrice: Number(form.sellingPrice || 0),
      distributorPrice: Number(form.distributorPrice || 0),
      retailerPrice: Number(form.retailerPrice || 0),
      currentStock: Number(form.currentStock || 0),
      quarantineStock: Number(form.quarantineStock || 0),
      minStockLevel: Number(form.minStockLevel || 50),
      taxRate: Number(form.taxRate || 5),
      hasExpiry: Boolean(form.hasExpiry),
      barcode: form.barcode || `8941${Date.now().toString().slice(-9)}`,
      imageUrl: '',
      weightGrams: Number(form.weightGrams || 120),
      warrantyMonths: Number(form.warrantyMonths || 12),
      isVerifiedOfficial: Boolean(form.isVerifiedOfficial),
      description: form.description || '',
      status: form.status || 'Active',
    });
    setFormOpen(false);
    Swal.fire('Saved!', 'Product saved to catalogue.', 'success');
  };

  // Categories view (prevent deleting categories with linked products)
  if (mode === 'categories') {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Product Categories"
          subtitle="Manage product lines (deletion blocked if products are linked)"
          actions={
            <button onClick={() => setCatModal(true)} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
              + Add Category
            </button>
          }
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((c) => {
            const linked = products.filter((p) => p.categoryId === c.id).length;
            return (
              <Card key={c.id} className="p-4 flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-sm">{c.name}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">{c.description}</p>
                  <p className="text-[11px] font-bold text-brand mt-2">{linked} Linked Products</p>
                </div>
                <button
                  onClick={async () => {
                    if (linked > 0) {
                      Swal.fire('Cannot Delete Category', `${c.name} has ${linked} linked products. Reassign products before deleting.`, 'error');
                      return;
                    }
                    await db.categories.delete(c.id);
                    Swal.fire('Deleted', 'Category removed.', 'success');
                  }}
                  className="p-1.5 rounded border text-red-500 hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </Card>
            );
          })}
        </div>
        <Modal open={catModal} onClose={() => setCatModal(false)} title="Add Product Category" maxWidth="max-w-md">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await db.categories.put({
                id: `cat-${Date.now()}`,
                name: catForm.name || '',
                description: catForm.description || '',
                sortOrder: Number(catForm.sortOrder || 16),
                status: 'Active',
              });
              setCatModal(false);
            }}
            className="space-y-3 text-xs"
          >
            <div><label className="font-semibold block mb-1">Category Name *</label><input required value={catForm.name || ''} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Description</label><input value={catForm.description || ''} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div className="flex justify-end gap-2"><button type="submit" className="px-4 py-2 rounded-lg bg-brand text-white font-bold">Save Category</button></div>
          </form>
        </Modal>
      </div>
    );
  }

  // Barcode Generator view
  if (mode === 'barcodes') {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Product Barcode Generator"
          subtitle="Printable EAN-13 style warehouse & retail sticker labels"
          actions={<button onClick={() => window.print()} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">Print Barcode Sheet</button>}
        />
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
          {products.slice(0, 25).map((p) => (
            <Card key={p.id} className="p-3 text-center space-y-1.5">
              <p className="text-[11px] font-bold truncate">{p.name}</p>
              <p className="text-[10px] text-slate-500">{p.sku}</p>
              <div className="h-10 bg-white border rounded flex items-center justify-center gap-0.5 px-2">
                {p.barcode.split('').map((ch, idx) => (
                  <span key={idx} className="inline-block bg-slate-900" style={{ width: Number(ch) % 2 === 0 ? '2px' : '1px', height: '28px' }} />
                ))}
              </div>
              <p className="font-mono text-[10px] tracking-widest">{p.barcode}</p>
              <p className="text-xs font-extrabold text-brand">{formatBDT(p.sellingPrice)}</p>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const columns: ColumnDef<Product, unknown>[] = [
    { accessorKey: 'sku', header: 'SKU', cell: ({ row }) => <span className="font-mono font-bold text-brand">{row.original.sku}</span> },
    {
      accessorKey: 'name',
      header: 'Product',
      cell: ({ row }) => (
        <div>
          <button onClick={() => setDetailPrd(row.original)} className="font-bold text-left hover:text-brand">
            {row.original.name}
          </button>
          <p className="text-[10px] text-slate-400">
            {row.original.brand} • {row.original.categoryName} •{' '}
            <span className={row.original.isVerifiedOfficial ? 'text-emerald-600 font-semibold' : 'text-slate-400'}>
              {row.original.isVerifiedOfficial ? 'Official Website SKU' : 'Demo Catalogue'}
            </span>
          </p>
        </div>
      ),
    },
    ...(canSeeCost
      ? [{ accessorKey: 'purchasePrice', header: 'Cost Price', cell: ({ row }: { row: { original: Product } }) => formatBDT(row.original.purchasePrice) }]
      : []),
    { accessorKey: 'distributorPrice', header: 'Dist. Price', cell: ({ row }) => <span className="font-semibold">{formatBDT(row.original.distributorPrice)}</span> },
    { accessorKey: 'retailerPrice', header: 'Retailer Price', cell: ({ row }) => formatBDT(row.original.retailerPrice) },
    { accessorKey: 'sellingPrice', header: 'MRP', cell: ({ row }) => <span className="font-bold">{formatBDT(row.original.sellingPrice)}</span> },
    {
      accessorKey: 'currentStock',
      header: 'Stock',
      cell: ({ row }) => (
        <span className={`font-bold ${row.original.currentStock <= row.original.minStockLevel ? 'text-red-600' : 'text-emerald-600'}`}>
          {row.original.currentStock} {row.original.unit}
        </span>
      ),
    },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex gap-1">
          <button onClick={() => setDetailPrd(row.original)} className="p-1.5 rounded border hover:bg-slate-50" title="Detail"><Eye className="w-3.5 h-3.5 text-brand" /></button>
          <button onClick={() => { setForm(row.original); setFormOpen(true); }} className="px-2 py-1 text-[11px] rounded border font-semibold">Edit</button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Product Catalogue & Pricing Tiers"
        subtitle="200+ Halima Telecom, HTE, HG Electrical & Halima Mobile SKUs with Distributor, Retailer & MRP pricing"
        actions={
          <div className="flex items-center gap-2">
            <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              <button onClick={() => setViewMode('table')} className={`p-1.5 rounded-lg ${viewMode === 'table' ? 'bg-white shadow text-brand' : 'text-slate-500'}`}><TableIcon className="w-4 h-4" /></button>
              <button onClick={() => setViewMode('grid')} className={`p-1.5 rounded-lg ${viewMode === 'grid' ? 'bg-white shadow text-brand' : 'text-slate-500'}`}><LayoutGrid className="w-4 h-4" /></button>
            </div>
            <button onClick={() => { setForm({ categoryId: 'cat-01', brand: 'Halima Telecom', unit: 'Pcs', status: 'Active' }); setFormOpen(true); }} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
              <Plus className="w-4 h-4" /> Add Product
            </button>
          </div>
        }
      />

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {products.slice(0, 40).map((p) => (
            <Card key={p.id} onClick={() => setDetailPrd(p)} className="p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between text-[10px] mb-1">
                  <span className="font-mono font-bold text-brand">{p.sku}</span>
                  <span className={`px-1.5 py-0.5 rounded font-semibold ${p.isVerifiedOfficial ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    {p.isVerifiedOfficial ? 'Official SKU' : 'Demo'}
                  </span>
                </div>
                <h4 className="text-sm font-bold line-clamp-2">{p.name}</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">{p.brand} • {p.categoryName}</p>
              </div>
              <div className="pt-2 border-t flex items-center justify-between text-xs">
                <div>
                  <p className="text-[10px] text-slate-400">Dist: {formatBDT(p.distributorPrice)}</p>
                  <p className="font-extrabold text-[#172033] dark:text-white">MRP {formatBDT(p.sellingPrice)}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${p.currentStock <= p.minStockLevel ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'}`}>
                  {p.currentStock} {p.unit}
                </span>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <DataTable
          title="Product Catalogue"
          data={products}
          columns={columns}
          searchKeys={['sku', 'productCode', 'name', 'categoryName', 'brand', 'barcode']}
          statusFilterKey="brand"
          statusOptions={['Halima Telecom', 'HTE', 'HG Electrical', 'Halima Mobile', 'TIP Accessories', 'Halima Home']}
        />
      )}

      {/* Add/Edit Product Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={form.id ? 'Edit Product' : 'Add Product'} maxWidth="max-w-3xl">
        <form onSubmit={handleSaveProduct} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className="font-semibold block mb-1">Product Name *</label><input required value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">SKU (Auto-Uppercase) *</label><input required value={form.sku || ''} onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })} className="w-full px-3 py-2 border rounded-lg font-mono" /></div>
            <div>
              <label className="font-semibold block mb-1">Category</label>
              <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Brand</label>
              <select value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value as Product['brand'] })} className="w-full px-3 py-2 border rounded-lg">
                {['Halima Telecom', 'HTE', 'HG Electrical', 'Halima Mobile', 'TIP Accessories', 'Halima Home'].map((b) => <option key={b}>{b}</option>)}
              </select>
            </div>
            {canSeeCost && <div><label className="font-semibold block mb-1">Purchase Cost (BDT)</label><input type="number" value={form.purchasePrice || 0} onChange={(e) => setForm({ ...form, purchasePrice: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>}
            <div><label className="font-semibold block mb-1">Distributor Price (BDT)</label><input type="number" value={form.distributorPrice || 0} onChange={(e) => setForm({ ...form, distributorPrice: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Retailer Price (BDT)</label><input type="number" value={form.retailerPrice || 0} onChange={(e) => setForm({ ...form, retailerPrice: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Selling MRP (BDT)</label><input type="number" value={form.sellingPrice || 0} onChange={(e) => setForm({ ...form, sellingPrice: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Min Stock Alert</label><input type="number" value={form.minStockLevel || 50} onChange={(e) => setForm({ ...form, minStockLevel: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Warranty (Months)</label><input type="number" value={form.warrantyMonths || 12} onChange={(e) => setForm({ ...form, warrantyMonths: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 rounded-lg border">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand text-white font-bold">Save Product</button>
          </div>
        </form>
      </Modal>

      {/* Product Detail Modal */}
      <Modal open={Boolean(detailPrd)} onClose={() => setDetailPrd(null)} title={detailPrd?.name || 'Product Detail'} subtitle={`${detailPrd?.sku} • ${detailPrd?.brand}`} maxWidth="max-w-3xl">
        {detailPrd && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Card className="p-3"><p className="text-slate-400">Available Stock</p><p className="text-lg font-extrabold text-emerald-600">{detailPrd.currentStock} {detailPrd.unit}</p></Card>
              <Card className="p-3"><p className="text-slate-400">Distributor Price</p><p className="text-lg font-extrabold">{formatBDT(detailPrd.distributorPrice)}</p></Card>
              <Card className="p-3"><p className="text-slate-400">MRP</p><p className="text-lg font-extrabold text-brand">{formatBDT(detailPrd.sellingPrice)}</p></Card>
              {canSeeCost && <Card className="p-3"><p className="text-slate-400">Margin</p><p className="text-lg font-extrabold text-blue-600">{Math.round(((detailPrd.sellingPrice - detailPrd.purchasePrice) / detailPrd.sellingPrice) * 100)}%</p></Card>}
            </div>
            <div>
              <p className="font-bold mb-1.5">Active & Expiring Batches</p>
              <div className="divide-y border rounded-xl max-h-40 overflow-y-auto">
                {batches.filter((b) => b.productId === detailPrd.id).map((b) => (
                  <div key={b.id} className="p-2 flex justify-between">
                    <span><strong>{b.batchNo}</strong> • {BD_WAREHOUSES.find((w) => w.id === b.warehouseId)?.name}</span>
                    <span>Qty: <strong>{b.qtyRemaining}</strong> • {b.expiryDate ? `Exp: ${formatDate(b.expiryDate)}` : 'No Expiry'}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="font-bold mb-1.5">Recent Stock Movements</p>
              <div className="divide-y border rounded-xl max-h-40 overflow-y-auto">
                {movements.filter((m) => m.productId === detailPrd.id).slice(0, 10).map((m) => (
                  <div key={m.id} className="p-2 flex justify-between">
                    <span><StatusBadge status={m.type} /> {m.referenceNo}</span>
                    <span className="font-bold">{m.quantity} units</span>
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

// ================== INVENTORY & BATCHES MODULE ==================
export function InventoryModule({
  mode = 'stock',
}: {
  mode?: 'overview' | 'stock' | 'warehouses' | 'stock-in' | 'stock-out' | 'transfers' | 'adjustments' | 'batches' | 'expiry' | 'low-stock' | 'damaged' | 'movements' | 'valuation';
}) {
  const { currentUser } = useAppStore();
  const products = useLiveQuery(() => db.products.toArray(), []) || [];
  const batches = useLiveQuery(() => db.batches.toArray(), []) || [];
  const adjustments = useLiveQuery(() => db.stockAdjustments.toArray(), []) || [];
  const movements = useLiveQuery(() => db.stockMovements.orderBy('createdAt').reverse().limit(300).toArray(), []) || [];

  const [adjOpen, setAdjOpen] = useState(false);
  const [adjForm, setAdjForm] = useState<Partial<StockAdjustment>>({
    warehouseId: 'wh-cml-main',
    productId: 'prd-001',
    type: 'Addition',
    reason: 'Correction',
    quantity: 10,
    notes: '',
  });

  const handleAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.createAndProcessAdjustment(adjForm, true, currentUser);
      setAdjOpen(false);
      Swal.fire('Stock Adjusted!', `${res.adjustmentNo} applied safely.`, 'success');
    } catch (err) {
      Swal.fire('Adjustment Rejected', (err as Error).message, 'error');
    }
  };

  if (mode === 'batches' || mode === 'expiry') {
    const batchList = mode === 'expiry' ? batches.filter((b) => Boolean(b.expiryDate)) : batches;
    const cols: ColumnDef<ProductBatch, unknown>[] = [
      { accessorKey: 'batchNo', header: 'Batch #' },
      { accessorKey: 'sku', header: 'SKU' },
      { accessorKey: 'productName', header: 'Product' },
      { accessorKey: 'qtyRemaining', header: 'Remaining Qty', cell: ({ row }) => <strong>{row.original.qtyRemaining} / {row.original.qtyReceived}</strong> },
      { accessorKey: 'mfgDate', header: 'Mfg Date', cell: ({ row }) => formatDate(row.original.mfgDate) },
      {
        accessorKey: 'expiryDate',
        header: 'Expiry Alert',
        cell: ({ row }) => {
          if (!row.original.expiryDate) return <span className="text-slate-400">Non-Expiring</span>;
          const d = daysUntil(row.original.expiryDate) ?? 999;
          const cls =
            d < 0
              ? 'bg-red-100 text-red-800 border-red-300'
              : d <= 7
              ? 'bg-red-50 text-red-700 border-red-200'
              : d <= 30
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : d <= 90
              ? 'bg-yellow-50 text-yellow-700 border-yellow-200'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200';
          const label = d < 0 ? 'Expired' : d <= 7 ? `Within 7d (${d}d)` : d <= 30 ? `Within 30d (${d}d)` : d <= 90 ? `Within 90d (${d}d)` : `Healthy (${d}d)`;
          return <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${cls}`}>{label}</span>;
        },
      },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ];
    return (
      <div className="space-y-4">
        <PageHeader title={mode === 'expiry' ? 'Batch Expiry Tracking' : 'Product Batches (FIFO / Earliest-Expiry)'} subtitle="Automated batch depletion and color-coded expiry risk monitoring" />
        <DataTable title="Product Batches" data={batchList} columns={cols} searchKeys={['batchNo', 'sku', 'productName']} statusFilterKey="status" statusOptions={['Active', 'Depleted', 'Expired']} />
      </div>
    );
  }

  if (mode === 'adjustments') {
    const cols: ColumnDef<StockAdjustment, unknown>[] = [
      { accessorKey: 'adjustmentNo', header: 'Adj #' },
      { accessorKey: 'productName', header: 'Product' },
      { accessorKey: 'type', header: 'Type', cell: ({ row }) => <StatusBadge status={row.original.type === 'Addition' ? 'Approved' : 'Overdue'} className="" /> },
      { accessorKey: 'reason', header: 'Reason' },
      { accessorKey: 'quantity', header: 'Qty' },
      { accessorKey: 'costValue', header: 'Value', cell: ({ row }) => formatBDT(row.original.costValue) },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ];
    return (
      <div className="space-y-4">
        <PageHeader
          title="Stock Adjustments"
          subtitle="Cycle counts, damage write-offs & opening stock (strictly prevents negative inventory)"
          actions={
            <button onClick={() => setAdjOpen(true)} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
              + New Stock Adjustment
            </button>
          }
        />
        <DataTable title="Stock Adjustments" data={adjustments} columns={cols} searchKeys={['adjustmentNo', 'productName', 'reason']} statusFilterKey="status" statusOptions={['Pending', 'Approved', 'Rejected']} />
        <Modal open={adjOpen} onClose={() => setAdjOpen(false)} title="Create Stock Adjustment (Negative-Stock Protected)">
          <form onSubmit={handleAdjustment} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">Product *</label>
                <select value={adjForm.productId} onChange={(e) => setAdjForm({ ...adjForm, productId: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                  {products.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name} (Stock: {p.currentStock})</option>)}
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">Warehouse</label>
                <select value={adjForm.warehouseId} onChange={(e) => setAdjForm({ ...adjForm, warehouseId: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                  {BD_WAREHOUSES.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">Adjustment Type</label>
                <select value={adjForm.type} onChange={(e) => setAdjForm({ ...adjForm, type: e.target.value as StockAdjustment['type'] })} className="w-full px-3 py-2 border rounded-lg">
                  <option>Addition</option>
                  <option>Subtraction</option>
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">Reason</label>
                <select value={adjForm.reason} onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value as StockAdjustment['reason'] })} className="w-full px-3 py-2 border rounded-lg">
                  <option>Correction</option><option>Damage</option><option>Return</option><option>Theft</option><option>Opening Stock</option><option>Other</option>
                </select>
              </div>
              <div><label className="font-semibold block mb-1">Quantity *</label><input type="number" min={1} required value={adjForm.quantity || 1} onChange={(e) => setAdjForm({ ...adjForm, quantity: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold block mb-1">Notes</label><input value={adjForm.notes || ''} onChange={(e) => setAdjForm({ ...adjForm, notes: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t">
              <button type="button" onClick={() => setAdjOpen(false)} className="px-4 py-2 rounded-lg border">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-brand text-white font-bold">Approve & Apply</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (mode === 'movements' || mode === 'stock-in' || mode === 'stock-out') {
    const list = mode === 'stock-in' ? movements.filter((m) => m.type === 'IN' || m.type === 'ADJUST_ADD') : mode === 'stock-out' ? movements.filter((m) => m.type === 'OUT' || m.type === 'ADJUST_SUB') : movements;
    const cols: ColumnDef<StockMovement, unknown>[] = [
      { accessorKey: 'movementNo', header: 'Movement #' },
      { accessorKey: 'sku', header: 'SKU' },
      { accessorKey: 'productName', header: 'Product' },
      { accessorKey: 'type', header: 'Type', cell: ({ row }) => <StatusBadge status={row.original.type} /> },
      { accessorKey: 'quantity', header: 'Qty' },
      { accessorKey: 'referenceNo', header: 'Reference' },
      { accessorKey: 'createdBy', header: 'User' },
      { accessorKey: 'createdAt', header: 'Date', cell: ({ row }) => formatDate(row.original.createdAt) },
    ];
    return (
      <div className="space-y-4">
        <PageHeader title="Stock Movement Audit Ledger" subtitle="Every stock inflow, invoice deduction, adjustment & quarantine movement" />
        <DataTable title="Stock Movements" data={list} columns={cols} searchKeys={['movementNo', 'sku', 'productName', 'referenceNo']} />
      </div>
    );
  }

  if (mode === 'warehouses') {
    return (
      <div className="space-y-4">
        <PageHeader title="Warehouse Management" subtitle="5 Regional Distribution Depots across Bangladesh" />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {BD_WAREHOUSES.map((w) => {
            const whBatches = batches.filter((b) => b.warehouseId === w.id && b.status === 'Active');
            const units = whBatches.reduce((s, b) => s + b.qtyRemaining, 0);
            return (
              <Card key={w.id} className="p-4 space-y-2">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-[11px] font-bold text-brand">{w.code}</p>
                    <h4 className="text-sm font-bold">{w.name}</h4>
                  </div>
                  <StatusBadge status={w.status} />
                </div>
                <p className="text-xs text-slate-500">{w.address}</p>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t text-xs">
                  <div><p className="text-[10px] text-slate-400">Stored Stock</p><p className="font-bold">{units.toLocaleString()} units</p></div>
                  <div><p className="text-[10px] text-slate-400">Depot Manager</p><p className="font-semibold">{w.managerName}</p></div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  // Default: Stock / Low Stock / Damaged / Valuation
  const stockList =
    mode === 'low-stock'
      ? products.filter((p) => p.currentStock <= p.minStockLevel)
      : mode === 'damaged'
      ? products.filter((p) => p.quarantineStock > 0)
      : products;

  const stockCols: ColumnDef<Product, unknown>[] = [
    { accessorKey: 'sku', header: 'SKU' },
    { accessorKey: 'name', header: 'Product Name' },
    { accessorKey: 'categoryName', header: 'Category' },
    { accessorKey: 'currentStock', header: 'Available Stock', cell: ({ row }) => <span className={`font-bold ${row.original.currentStock <= row.original.minStockLevel ? 'text-red-600' : 'text-emerald-600'}`}>{row.original.currentStock} {row.original.unit}</span> },
    { accessorKey: 'quarantineStock', header: 'Damaged / Quarantine', cell: ({ row }) => <span className="text-amber-600 font-semibold">{row.original.quarantineStock}</span> },
    { accessorKey: 'minStockLevel', header: 'Reorder Level' },
    { accessorKey: 'purchasePrice', header: 'Unit Cost', cell: ({ row }) => formatBDT(row.original.purchasePrice) },
    { id: 'valuation', header: 'Stock Value', cell: ({ row }) => <span className="font-bold">{formatBDT(row.original.currentStock * row.original.purchasePrice)}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={mode === 'low-stock' ? 'Low Stock Alerts' : mode === 'valuation' ? 'Stock Valuation Report' : mode === 'damaged' ? 'Damaged & Quarantine Stock' : 'Current Inventory Stock'}
        subtitle={`Total Valuation: ${formatCompactBDT(products.reduce((s, p) => s + p.currentStock * p.purchasePrice, 0))}`}
        actions={
          <button onClick={() => setAdjOpen(true)} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
            + Quick Adjustment
          </button>
        }
      />
      <DataTable title="Inventory Stock" data={stockList} columns={stockCols} searchKeys={['sku', 'name', 'categoryName']} />
      <Modal open={adjOpen} onClose={() => setAdjOpen(false)} title="Create Stock Adjustment">
        <form onSubmit={handleAdjustment} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Product</label>
              <select value={adjForm.productId} onChange={(e) => setAdjForm({ ...adjForm, productId: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                {products.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name} ({p.currentStock})</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Type</label>
              <select value={adjForm.type} onChange={(e) => setAdjForm({ ...adjForm, type: e.target.value as StockAdjustment['type'] })} className="w-full px-3 py-2 border rounded-lg">
                <option>Addition</option><option>Subtraction</option>
              </select>
            </div>
            <div><label className="font-semibold block mb-1">Quantity</label><input type="number" min={1} value={adjForm.quantity || 1} onChange={(e) => setAdjForm({ ...adjForm, quantity: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Reason</label><select value={adjForm.reason} onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value as StockAdjustment['reason'] })} className="w-full px-3 py-2 border rounded-lg"><option>Correction</option><option>Damage</option><option>Opening Stock</option></select></div>
          </div>
          <div className="flex justify-end gap-2"><button type="submit" className="px-4 py-2 rounded-lg bg-brand text-white font-bold">Apply Adjustment</button></div>
        </form>
      </Modal>
    </div>
  );
}
