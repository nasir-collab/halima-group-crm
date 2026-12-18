import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { db } from '@/db/database';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import { Card, Modal, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { formatBDT, formatCompactBDT, formatDate } from '@/utils/formatters';
import { ShoppingCart, Plus, CheckCircle2, Truck, Phone, Store, Building2, Gift, Layers, ArrowRight, PackageCheck } from 'lucide-react';
import Swal from 'sweetalert2';

// ================== DISTRIBUTOR PORTAL ==================
export function DistributorPortal({ section = 'dashboard' }: { section?: string }) {
  const { currentUser } = useAppStore();
  const navigate = useNavigate();
  const distId = currentUser?.distributorId || 'dist-001';

  const distributor = useLiveQuery(() => db.distributors.get(distId), [distId]);
  const myRetailers = useLiveQuery(() => db.retailers.where('distributorId').equals(distId).toArray(), [distId]) || [];
  const allOrders = useLiveQuery(() => db.salesOrders.where('distributorId').equals(distId).toArray(), [distId]) || [];
  const invoices = useLiveQuery(() => db.invoices.where('distributorId').equals(distId).toArray(), [distId]) || [];
  const products = useLiveQuery(() => db.products.toArray(), []) || [];
  const promotions = useLiveQuery(() => db.promotions.where('status').equals('Active').toArray(), []) || [];

  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);
  const [inviteOpen, setInviteOpen] = useState(section === 'invite-retailer');
  const [retForm, setRetForm] = useState({ shopName: '', ownerName: '', phone: '', address: '', monthlyPurchaseEstimate: 150000 });

  const incomingRetailerOrders = useMemo(
    () => allOrders.filter((o) => o.orderLevel === 'Retailer-to-Distributor'),
    [allOrders]
  );
  const consolidatedOrders = useMemo(
    () => allOrders.filter((o) => o.orderLevel === 'Distributor-Consolidated'),
    [allOrders]
  );

  const handleConsolidate = async () => {
    try {
      const res = await api.consolidateRetailerOrders(selectedOrders, distId, currentUser);
      setSelectedOrders([]);
      Swal.fire(
        'Consolidated Order Sent to Halima Group!',
        `${res.orderNo} (${formatBDT(res.grandTotal)}) combined ${res.consolidatedFromIds?.length} retailer orders and was submitted to Halima Group HQ.`,
        'success'
      );
    } catch (e) {
      Swal.fire('Cannot Consolidate', (e as Error).message, 'warning');
    }
  };

  if (!distributor) return null;

  return (
    <div className="space-y-5">
      <PageHeader
        title={`${distributor.businessName} — Distributor Portal`}
        subtitle={`${distributor.distributorCode} • ${distributor.priceListTier} • Credit Limit: ${formatBDT(distributor.approvedCreditLimit)}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setInviteOpen(true)} className="px-3 py-2 rounded-xl border border-brand text-brand text-xs font-bold">
              + Invite Retailer
            </button>
            <button onClick={() => navigate('/portal/distributor/incoming-orders')} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
              Incoming Retailer Orders ({incomingRetailerOrders.filter((o) => !o.consolidatedIntoOrderId).length})
            </button>
          </div>
        }
      />

      {/* Portal KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4"><p className="text-xs text-slate-500">Assigned Retailers</p><p className="text-2xl font-extrabold text-blue-600 mt-1">{myRetailers.length}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Achieved Sales</p><p className="text-2xl font-extrabold text-emerald-600 mt-1">{formatCompactBDT(distributor.achievedSales)}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Available Credit</p><p className="text-2xl font-extrabold mt-1">{formatCompactBDT(Math.max(0, distributor.approvedCreditLimit - distributor.currentBalance))}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Outstanding Payable</p><p className="text-2xl font-extrabold text-brand mt-1">{formatCompactBDT(distributor.currentBalance)}</p></Card>
      </div>

      {/* Incoming Retailer Orders & Consolidation Engine */}
      {(section === 'dashboard' || section === 'incoming-orders' || section === 'consolidated') && (
        <Card className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Layers className="w-4 h-4 text-brand" /> Retailer Orders & Consolidation Queue
              </h3>
              <p className="text-xs text-slate-500">Select retailer orders to combine into one consolidated replenishment order to Halima Group</p>
            </div>
            <button
              onClick={handleConsolidate}
              disabled={selectedOrders.length === 0}
              className="px-3.5 py-2 rounded-xl bg-brand disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              Consolidate Selected ({selectedOrders.length}) → Halima Group <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y border rounded-xl text-xs max-h-80 overflow-y-auto">
            {incomingRetailerOrders.slice(0, 20).map((ord) => {
              const checked = selectedOrders.includes(ord.id);
              const alreadyConsolidated = Boolean(ord.consolidatedIntoOrderId);
              return (
                <div key={ord.id} className="p-3 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={alreadyConsolidated}
                      checked={checked}
                      onChange={() => setSelectedOrders((p) => (checked ? p.filter((x) => x !== ord.id) : [...p, ord.id]))}
                    />
                    <div>
                      <p className="font-bold">{ord.orderNo} — {ord.customerName}</p>
                      <p className="text-[11px] text-slate-500">
                        {formatDate(ord.orderDate)} • {ord.items.map((i) => `${i.qty}x ${i.sku}`).join(', ')}
                      </p>
                    </div>
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="font-bold">{formatBDT(ord.grandTotal)}</span>
                    <StatusBadge status={alreadyConsolidated ? 'Approved' : ord.status} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Consolidated Orders History */}
      {(section === 'consolidated' || section === 'order-company' || section === 'dashboard') && (
        <Card className="p-4">
          <h3 className="text-sm font-bold mb-2">Consolidated Orders Submitted to Halima Group ({consolidatedOrders.length})</h3>
          <div className="divide-y text-xs">
            {consolidatedOrders.slice(0, 10).map((o) => (
              <div key={o.id} className="py-2 flex justify-between items-center">
                <div>
                  <p className="font-bold">{o.orderNo}</p>
                  <p className="text-[11px] text-slate-500">{o.notes}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-brand">{formatBDT(o.grandTotal)}</p>
                  <StatusBadge status={o.status} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* My Retailers / Invoices / Schemes */}
      {section === 'retailers' && (
        <Card className="p-4">
          <h3 className="text-sm font-bold mb-3">My Mapped Retailers ({myRetailers.length})</h3>
          <div className="divide-y text-xs">
            {myRetailers.map((r) => (
              <div key={r.id} className="py-2 flex justify-between items-center">
                <div>
                  <p className="font-bold">{r.shopName} ({r.retailerCode})</p>
                  <p className="text-[11px] text-slate-500">{r.ownerName} • {r.phone}</p>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        </Card>
      )}

      {(section === 'invoices' || section === 'payments' || section === 'credit') && (
        <Card className="p-4">
          <h3 className="text-sm font-bold mb-3">My Company Invoices & Credit Status</h3>
          <div className="divide-y text-xs">
            {invoices.slice(0, 20).map((inv) => (
              <div key={inv.id} className="py-2 flex justify-between items-center">
                <span><strong>{inv.invoiceNo}</strong> • {formatDate(inv.invoiceDate)}</span>
                <div className="flex items-center gap-3">
                  <span>Total: <strong>{formatBDT(inv.grandTotal)}</strong></span>
                  <span className="text-brand">Due: <strong>{formatBDT(inv.balanceDue)}</strong></span>
                  <StatusBadge status={inv.status} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {section === 'inventory' && (
        <Card className="p-4">
          <h3 className="text-sm font-bold mb-3">Distributor Stock & Price Tier Catalogue</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {products.slice(0, 18).map((p) => (
              <div key={p.id} className="p-3 border rounded-xl flex justify-between items-center">
                <div>
                  <p className="font-bold">{p.name}</p>
                  <p className="text-[10px] text-slate-400">{p.sku} • Dist Price: {formatBDT(p.distributorPrice)}</p>
                </div>
                <span className="font-bold text-emerald-600">{Math.round(p.currentStock * 0.2)} {p.unit}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {section === 'schemes' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {promotions.filter((p) => p.applicableTo === 'Distributors' || p.applicableTo === 'All').slice(0, 8).map((pr) => (
            <Card key={pr.id} className="p-4">
              <span className="text-[10px] font-bold text-brand">{pr.code}</span>
              <h4 className="font-bold text-sm mt-0.5">{pr.title}</h4>
              <p className="text-xs text-slate-500 mt-1">{pr.discountPercent}% Scheme Discount on orders ≥ {formatBDT(pr.minOrderAmount)}</p>
            </Card>
          ))}
        </div>
      )}

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite & Map New Retailer">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await api.saveRetailer(
              {
                ...retForm,
                distributorId: distId,
                registrationSource: 'Distributor Invitation',
                stage: 'Approval',
                status: 'Active',
              },
              currentUser
            );
            setInviteOpen(false);
            Swal.fire('Retailer Added!', 'Retailer mapped under your distribution account.', 'success');
          }}
          className="space-y-3 text-xs"
        >
          <div><label className="font-semibold block mb-1">Shop Name *</label><input required value={retForm.shopName} onChange={(e) => setRetForm({ ...retForm, shopName: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
          <div><label className="font-semibold block mb-1">Owner Name *</label><input required value={retForm.ownerName} onChange={(e) => setRetForm({ ...retForm, ownerName: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
          <div><label className="font-semibold block mb-1">Phone *</label><input required value={retForm.phone} onChange={(e) => setRetForm({ ...retForm, phone: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
          <div><label className="font-semibold block mb-1">Address</label><input value={retForm.address} onChange={(e) => setRetForm({ ...retForm, address: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
          <div className="flex justify-end"><button type="submit" className="px-4 py-2 rounded-lg bg-brand text-white font-bold">Send Invitation & Map</button></div>
        </form>
      </Modal>
    </div>
  );
}

// ================== RETAILER PORTAL (WITH SHOPPING CART -> DISTRIBUTOR ORDER FLOW) ==================
export function RetailerPortal({ section = 'dashboard' }: { section?: string }) {
  const { currentUser, cart, addToCart, updateCartQty, clearCart } = useAppStore();
  const retId = currentUser?.retailerId || 'ret-0001';
  const retailer = useLiveQuery(() => db.retailers.get(retId), [retId]);
  const distributor = useLiveQuery(() => (retailer ? db.distributors.get(retailer.distributorId) : undefined), [retailer?.distributorId]);
  const products = useLiveQuery(() => db.products.toArray(), []) || [];
  const myOrders = useLiveQuery(() => db.salesOrders.where('retailerId').equals(retId).toArray(), [retId]) || [];
  const offers = useLiveQuery(() => db.promotions.where('status').equals('Active').toArray(), []) || [];
  const rewards = useLiveQuery(() => db.rewards.toArray(), []) || [];

  const [searchQ, setSearchQ] = useState('');
  const [selectedOfferCode, setSelectedOfferCode] = useState('');

  const pMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const cartSubtotal = cart.reduce((s, c) => s + (pMap.get(c.productId)?.retailerPrice || 0) * c.qty, 0);
  const appliedOffer = offers.find((o) => o.code === selectedOfferCode && cartSubtotal >= o.minOrderAmount);
  const discount = appliedOffer ? Math.round((cartSubtotal * appliedOffer.discountPercent) / 100) : 0;
  const tax = Math.round((cartSubtotal - discount) * 0.05);
  const cartTotal = cartSubtotal - discount + tax;

  const placeOrderToDistributor = async () => {
    if (!retailer || cart.length === 0) return;
    const availCredit = retailer.creditLimit - retailer.currentBalance;
    if (cartTotal > availCredit) {
      Swal.fire('Credit Limit Warning', `Order total (${formatBDT(cartTotal)}) exceeds available credit (${formatBDT(availCredit)}).`, 'warning');
      return;
    }
    const items = cart.map((c, idx) => {
      const p = pMap.get(c.productId)!;
      return {
        id: `ri-${idx}`,
        productId: p.id,
        productName: p.name,
        sku: p.sku,
        qty: c.qty,
        unitPrice: p.retailerPrice,
        costPrice: p.purchasePrice,
        discountPercent: appliedOffer?.discountPercent || 0,
        taxPercent: 5,
        lineTotal: c.qty * p.retailerPrice,
      };
    });
    const order = await api.saveSalesOrder(
      {
        orderLevel: 'Retailer-to-Distributor',
        customerId: 'cust-001',
        customerName: retailer.shopName,
        retailerId: retailer.id,
        distributorId: retailer.distributorId,
        items,
        subtotal: cartSubtotal,
        discountAmount: discount,
        taxAmount: tax,
        grandTotal: cartTotal,
        status: 'Submitted',
        notes: `Placed via Retailer Portal${appliedOffer ? ` (Offer: ${appliedOffer.code})` : ''}`,
      },
      currentUser
    );
    clearCart();
    Swal.fire(
      'Order Sent to Distributor!',
      `${order.orderNo} (${formatBDT(cartTotal)}) routed to ${distributor?.businessName || 'Assigned Distributor'}.`,
      'success'
    );
  };

  if (!retailer) return null;

  return (
    <div className="space-y-5">
      <PageHeader
        title={`${retailer.shopName} — Retailer Portal`}
        subtitle={`${retailer.retailerCode} • Distributor: ${distributor?.businessName || 'Assigned'} • Loyalty: ${retailer.loyaltyPoints} pts`}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4"><p className="text-xs text-slate-500">Available Credit</p><p className="text-xl font-extrabold text-emerald-600 mt-1">{formatBDT(retailer.creditLimit - retailer.currentBalance)}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">My Orders</p><p className="text-xl font-extrabold mt-1">{myOrders.length}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Loyalty Points</p><p className="text-xl font-extrabold text-brand mt-1">{retailer.loyaltyPoints} pts</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Cart Items</p><p className="text-xl font-extrabold text-blue-600 mt-1">{cart.reduce((s, c) => s + c.qty, 0)} units</p></Card>
      </div>

      {(section === 'dashboard' || section === 'catalog') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 space-y-3">
            <input
              type="text"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Search Halima chargers, power banks, LED bulbs..."
              className="w-full px-3.5 py-2 text-xs bg-white border rounded-xl"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {products
                .filter((p) => !searchQ || p.name.toLowerCase().includes(searchQ.toLowerCase()) || p.sku.toLowerCase().includes(searchQ.toLowerCase()))
                .slice(0, 18)
                .map((p) => (
                  <Card key={p.id} className="p-3.5 flex flex-col justify-between gap-2 text-xs">
                    <div>
                      <span className="text-[10px] font-mono text-brand font-bold">{p.sku}</span>
                      <h4 className="font-bold mt-0.5 line-clamp-2">{p.name}</h4>
                      <p className="text-[10px] text-slate-400">{p.brand} • Stock: {p.currentStock}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t">
                      <span className="font-extrabold text-sm">{formatBDT(p.retailerPrice)}</span>
                      <button onClick={() => addToCart(p.id, 5)} className="px-2.5 py-1 rounded-lg bg-brand text-white font-bold text-[11px]">
                        + Add 5
                      </button>
                    </div>
                  </Card>
                ))}
            </div>
          </div>

          <Card className="lg:col-span-4 p-4 h-fit space-y-3 sticky top-20">
            <h3 className="text-sm font-bold flex items-center gap-2"><ShoppingCart className="w-4 h-4 text-brand" /> Order Cart</h3>
            {cart.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">Add products from the catalog to place an order with {distributor?.businessName}.</p>
            ) : (
              <>
                <div className="divide-y text-xs max-h-60 overflow-y-auto">
                  {cart.map((c) => {
                    const p = pMap.get(c.productId);
                    if (!p) return null;
                    return (
                      <div key={c.productId} className="py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold truncate">{p.name}</p>
                          <p className="text-[10px] text-slate-400">{formatBDT(p.retailerPrice)} / {p.unit}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button onClick={() => updateCartQty(c.productId, c.qty - 5)} className="px-1.5 py-0.5 border rounded">-</button>
                          <span className="w-8 text-center font-bold">{c.qty}</span>
                          <button onClick={() => updateCartQty(c.productId, c.qty + 5)} className="px-1.5 py-0.5 border rounded">+</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div>
                  <label className="text-[11px] font-semibold block mb-1">Apply Offer Scheme</label>
                  <select value={selectedOfferCode} onChange={(e) => setSelectedOfferCode(e.target.value)} className="w-full px-2.5 py-1.5 text-xs border rounded-lg">
                    <option value="">No Offer Applied</option>
                    {offers.slice(0, 8).map((o) => <option key={o.id} value={o.code}>{o.code} — {o.discountPercent}% off (Min {formatBDT(o.minOrderAmount)})</option>)}
                  </select>
                </div>
                <div className="text-xs space-y-1 bg-slate-50 p-3 rounded-xl border">
                  <div className="flex justify-between"><span>Subtotal</span><span>{formatBDT(cartSubtotal)}</span></div>
                  {discount > 0 && <div className="flex justify-between text-emerald-600"><span>Offer Discount</span><span>-{formatBDT(discount)}</span></div>}
                  <div className="flex justify-between"><span>5% VAT</span><span>{formatBDT(tax)}</span></div>
                  <div className="flex justify-between font-extrabold text-sm text-brand pt-1 border-t"><span>Total</span><span>{formatBDT(cartTotal)}</span></div>
                </div>
                <button onClick={placeOrderToDistributor} className="w-full py-2.5 rounded-xl bg-brand text-white text-xs font-bold hover:bg-brand-dark">
                  Submit Order to Distributor
                </button>
              </>
            )}
          </Card>
        </div>
      )}

      {(section === 'orders' || section === 'dashboard') && (
        <Card className="p-4">
          <h3 className="text-sm font-bold mb-2">My Orders & Tracking</h3>
          <div className="divide-y text-xs">
            {myOrders.slice(0, 10).map((o) => (
              <div key={o.id} className="py-2.5 flex justify-between items-center">
                <div>
                  <p className="font-bold">{o.orderNo}</p>
                  <p className="text-[11px] text-slate-400">{formatDate(o.orderDate)} • {o.items.length} items</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold">{formatBDT(o.grandTotal)}</span>
                  <StatusBadge status={o.status} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {section === 'loyalty' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {rewards.slice(0, 9).map((r) => (
            <Card key={r.id} className="p-4 text-xs space-y-2">
              <div className="flex justify-between"><span className="font-bold text-brand">{r.requiredPoints} pts</span><StatusBadge status={r.minTier} /></div>
              <h4 className="font-bold text-sm">{r.title}</h4>
              <p className="text-slate-500">{r.description}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ================== DRIVER MOBILE PORTAL ==================
export function DriverPortal() {
  const { currentUser } = useAppStore();
  const driverId = currentUser?.driverId || 'drv-001';
  const deliveries = useLiveQuery(() => db.deliveries.where('driverId').equals(driverId).toArray(), [driverId]) || [];

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <PageHeader title="Driver Delivery App" subtitle={`Assigned Fleet Schedule for ${currentUser?.name || 'Driver'}`} />
      {deliveries.slice(0, 12).map((d) => (
        <Card key={d.id} className="p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-extrabold text-sm">{d.deliveryNo} / {d.challanNo}</p>
              <p className="text-slate-500">{d.routeName} • {d.vehicleNo}</p>
            </div>
            <StatusBadge status={d.status} />
          </div>
          <div className="space-y-1.5 bg-slate-50 p-3 rounded-xl border">
            {d.stops.map((s) => (
              <div key={s.sequence} className="flex justify-between items-center">
                <div>
                  <p className="font-bold">{s.sequence}. {s.customerName}</p>
                  <p className="text-[11px] text-slate-500">{s.address} • {s.phone}</p>
                </div>
                <span className="font-bold text-brand">{formatBDT(s.balanceDue)}</span>
              </div>
            ))}
          </div>
          {d.status !== 'Delivered' && d.status !== 'Cancelled' && (
            <div className="flex gap-2">
              {d.status === 'Pending' && (
                <button onClick={() => api.updateDeliveryStatus(d.id, 'Dispatched', 0, '', currentUser)} className="flex-1 py-2 rounded-xl bg-blue-600 text-white font-bold">
                  Start Trip (Dispatch)
                </button>
              )}
              <button
                onClick={async () => {
                  const total = d.stops.reduce((s, x) => s + x.balanceDue, 0);
                  await api.updateDeliveryStatus(d.id, 'Delivered', total, 'Driver Mobile POD Confirmed', currentUser);
                  Swal.fire('Delivered!', 'Proof of delivery & cash collection logged.', 'success');
                }}
                className="flex-1 py-2 rounded-xl bg-emerald-600 text-white font-bold"
              >
                Confirm POD & Cash
              </button>
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}

// ================== SALESPERSON & WHATSAPP AGENT PORTALS ==================
export function SalespersonPortal() {
  const { currentUser } = useAppStore();
  const navigate = useNavigate();
  const spId = currentUser?.salespersonId || 'sp-001';
  const myLeads = useLiveQuery(() => db.leads.where('assignedTo').equals(spId).toArray(), [spId]) || [];
  const myCustomers = useLiveQuery(() => db.customers.where('assignedSalespersonId').equals(spId).toArray(), [spId]) || [];
  const myInvoices = useLiveQuery(() => db.invoices.where('salespersonId').equals(spId).toArray(), [spId]) || [];

  return (
    <div className="space-y-4">
      <PageHeader
        title={`Field Sales Portal — ${currentUser?.name}`}
        subtitle="My assigned leads, customers, daily visits & paid-invoice commissions"
        actions={
          <button onClick={() => navigate('/sales/orders/new')} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">
            + Create Field Order
          </button>
        }
      />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4"><p className="text-xs text-slate-500">My Assigned Leads</p><p className="text-2xl font-extrabold mt-1">{myLeads.length}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">My Customers</p><p className="text-2xl font-extrabold text-blue-600 mt-1">{myCustomers.length}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">My Sales</p><p className="text-2xl font-extrabold text-brand mt-1">{formatCompactBDT(myInvoices.reduce((s, i) => s + i.grandTotal, 0))}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Collections</p><p className="text-2xl font-extrabold text-emerald-600 mt-1">{formatCompactBDT(myInvoices.reduce((s, i) => s + i.amountPaid, 0))}</p></Card>
      </div>
    </div>
  );
}

export function WhatsAppAgentPortal() {
  const navigate = useNavigate();
  const convs = useLiveQuery(() => db.whatsappConversations.toArray(), []) || [];
  const tickets = useLiveQuery(() => db.supportTickets.toArray(), []) || [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="WhatsApp Support Agent Desk"
        subtitle="Manage assigned Fan Club chats, quick replies & warranty tickets"
        actions={
          <button onClick={() => navigate('/fan-club/inbox')} className="px-3.5 py-2 rounded-xl bg-[#25D366] text-white text-xs font-bold">
            Launch 3-Column Shared Inbox
          </button>
        }
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="p-4"><p className="text-xs text-slate-500">Unread Chats</p><p className="text-2xl font-extrabold text-[#25D366] mt-1">{convs.filter((c) => c.unreadCount > 0).length}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Open Conversations</p><p className="text-2xl font-extrabold mt-1">{convs.filter((c) => c.status === 'Open').length}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Open Support Tickets</p><p className="text-2xl font-extrabold text-brand mt-1">{tickets.filter((t) => t.status !== 'Resolved').length}</p></Card>
      </div>
    </div>
  );
}
