import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ColumnDef } from '@tanstack/react-table';
import { QRCodeSVG } from 'qrcode.react';
import { motion } from 'framer-motion';
import { db } from '@/db/database';
import { FanClubMember, PromotionalOffer, RewardItem, RewardRedemption } from '@/types';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import { Card, Modal, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { DataTable } from '@/components/table/DataTable';
import { formatBDT, formatDate } from '@/utils/formatters';
import { Gift, Plus, QrCode, Tag, Sparkles, Download } from 'lucide-react';
import Swal from 'sweetalert2';

// ================== FAN CLUB MEMBERS, TIERS & QR REGISTRATION ==================
export function FanClubMembersModule({ mode = 'members' }: { mode?: 'members' | 'register' | 'tiers' | 'segmentation' | 'points' | 'points-history' | 'qr' | 'referrals' | 'opt' | 'api-settings' }) {
  const { currentUser } = useAppStore();
  const members = useLiveQuery(() => db.fanClubMembers.toArray(), []) || [];
  const [regOpen, setRegOpen] = useState(mode === 'register');
  const [form, setForm] = useState<Partial<FanClubMember>>({ name: '', whatsapp: '+880 17', memberType: 'Consumer', registrationSource: 'WhatsApp Bot' });

  const downloadQR = (id: string, filename: string) => {
    const svg = document.getElementById(id);
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (mode === 'qr') {
    const qrs = [
      { id: 'qr-join', title: 'Fan Club Joining QR', url: 'https://halimagroup.com/demo/join-fan-club?src=qr', desc: 'Instant +100 bonus points on WhatsApp sign-up' },
      { id: 'qr-war', title: 'Product Warranty Registration QR', url: 'https://halimagroup.com/demo/warranty-register', desc: 'Printed inside charger & power bank boxes' },
      { id: 'qr-ret', title: 'Retailer Referral QR', url: 'https://halimagroup.com/demo/retailer-referral', desc: 'Refer nearby mobile & electrical shops' },
      { id: 'qr-dist', title: 'Distributor Referral QR', url: 'https://halimagroup.com/demo/distributor-apply', desc: 'Direct onboarding lead link' },
      { id: 'qr-red', title: 'Reward Redemption QR', url: 'https://halimagroup.com/demo/redeem-reward', desc: 'Scan at partner showroom to verify coupon' },
    ];
    return (
      <div className="space-y-4">
        <PageHeader title="QR Code Registration Studio" subtitle="Generate & download demo QR codes for Halima Group packaging & POSM displays" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {qrs.map((q) => (
            <Card key={q.id} className="p-5 flex flex-col items-center text-center space-y-3">
              <h4 className="font-bold text-sm">{q.title}</h4>
              <div className="p-3 bg-white rounded-2xl border shadow-sm">
                <QRCodeSVG id={q.id} value={q.url} size={150} fgColor="#172033" />
              </div>
              <p className="text-xs text-slate-500">{q.desc}</p>
              <button onClick={() => downloadQR(q.id, q.id)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-bold">
                <Download className="w-3.5 h-3.5" /> Download QR SVG
              </button>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'tiers' || mode === 'segmentation') {
    const tiers = [
      { name: 'Member', minPts: 0, perks: '100 Joining Bonus • 2 pts / ৳100', color: 'border-slate-300' },
      { name: 'Silver', minPts: 1000, perks: '5% Extra Reward Discount • Birthday +200 pts', color: 'border-slate-400' },
      { name: 'Gold', minPts: 3000, perks: 'Priority Warranty + Free Cable Coupon', color: 'border-amber-400' },
      { name: 'Platinum', minPts: 7500, perks: '10% Cashback Vouchers • Priority Dispatch', color: 'border-blue-400' },
      { name: 'VIP', minPts: 15000, perks: 'Exclusive Executive Hampers & Direct Support', color: 'border-brand' },
    ];
    return (
      <div className="space-y-4">
        <PageHeader title="Membership Tiers & Segmentation" subtitle="Configurable Fan Club tier thresholds & customer segments across 10,000+ members" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {tiers.map((t) => (
            <Card key={t.name} className={`p-4 border-t-4 ${t.color}`}>
              <StatusBadge status={t.name} />
              <p className="text-2xl font-extrabold mt-2">{members.filter((m) => m.tier === t.name).length.toLocaleString()}</p>
              <p className="text-[11px] text-slate-400">Threshold: {t.minPts.toLocaleString()} pts</p>
              <p className="text-xs text-slate-600 mt-2">{t.perks}</p>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const cols: ColumnDef<FanClubMember, unknown>[] = [
    { accessorKey: 'memberCode', header: 'Member ID' },
    {
      accessorKey: 'name',
      header: 'Member Name',
      cell: ({ row }) => (
        <div>
          <p className="font-bold">{row.original.name}</p>
          <p className="text-[11px] text-slate-400">{row.original.whatsapp}</p>
        </div>
      ),
    },
    { accessorKey: 'memberType', header: 'Type' },
    { accessorKey: 'registrationSource', header: 'Source' },
    { accessorKey: 'tier', header: 'Tier', cell: ({ row }) => <StatusBadge status={row.original.tier} /> },
    { accessorKey: 'availablePoints', header: 'Available Pts', cell: ({ row }) => <strong className="text-emerald-600">{row.original.availablePoints.toLocaleString()}</strong> },
    { accessorKey: 'redeemedPoints', header: 'Redeemed Pts' },
    { accessorKey: 'referralCode', header: 'Referral Code' },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="WhatsApp Fan Club Members"
        subtitle="10,000+ registered consumers, retailers & partners with loyalty points & referral codes"
        actions={<button onClick={() => setRegOpen(true)} className="px-3.5 py-2 rounded-xl bg-[#25D366] text-white text-xs font-bold">+ Register Fan Club Member</button>}
      />
      <DataTable title="Fan Club Members" data={members} columns={cols} searchKeys={['memberCode', 'name', 'whatsapp', 'referralCode']} statusFilterKey="tier" statusOptions={['Member', 'Silver', 'Gold', 'Platinum', 'VIP']} />

      <Modal open={regOpen} onClose={() => setRegOpen(false)} title="Register New Fan Club Member">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const m = await api.registerFanClubMember(form, currentUser);
            setRegOpen(false);
            Swal.fire('Welcome to Fan Club!', `${m.name} (${m.memberCode}) registered with +${m.availablePoints} bonus points!`, 'success');
          }}
          className="space-y-3 text-xs"
        >
          <div><label className="font-semibold block mb-1">Full Name *</label><input required value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
          <div><label className="font-semibold block mb-1">WhatsApp Number *</label><input required value={form.whatsapp || ''} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="font-semibold block mb-1">Member Type</label><select value={form.memberType} onChange={(e) => setForm({ ...form, memberType: e.target.value as FanClubMember['memberType'] })} className="w-full px-3 py-2 border rounded-lg"><option>Consumer</option><option>Retailer</option><option>Distributor</option></select></div>
            <div><label className="font-semibold block mb-1">Source</label><select value={form.registrationSource} onChange={(e) => setForm({ ...form, registrationSource: e.target.value as FanClubMember['registrationSource'] })} className="w-full px-3 py-2 border rounded-lg"><option>WhatsApp Bot</option><option>QR Code</option><option>Retailer Referral</option><option>Admin</option></select></div>
          </div>
          <div className="flex justify-end"><button type="submit" className="px-4 py-2 rounded-lg bg-[#25D366] text-white font-bold">Register & Credit +100 Pts</button></div>
        </form>
      </Modal>
    </div>
  );
}

// ================== REWARDS CATALOGUE & ANIMATED REDEMPTION ==================
export function RewardsModule({ mode = 'catalogue' }: { mode?: 'catalogue' | 'redemptions' | 'coupons' }) {
  const { currentUser } = useAppStore();
  const rewards = useLiveQuery(() => db.rewards.toArray(), []) || [];
  const members = useLiveQuery(() => db.fanClubMembers.limit(50).toArray(), []) || [];
  const redemptions = useLiveQuery(() => db.rewardRedemptions.orderBy('redeemedAt').reverse().toArray(), []) || [];

  const [selectedMemberId, setSelectedMemberId] = useState('fc-00001');
  const [celebrate, setCelebrate] = useState<RewardRedemption | null>(null);

  const selectedMember = members.find((m) => m.id === selectedMemberId) || members[0];

  const handleRedeem = async (reward: RewardItem) => {
    if (!selectedMember) return;
    try {
      const red = await api.redeemReward(selectedMember.id, reward.id, currentUser);
      setCelebrate(red);
    } catch (err) {
      Swal.fire('Redemption Blocked', (err as Error).message, 'error');
    }
  };

  if (mode === 'redemptions' || mode === 'coupons') {
    const cols: ColumnDef<RewardRedemption, unknown>[] = [
      { accessorKey: 'redemptionCode', header: 'Redemption #' },
      { accessorKey: 'memberName', header: 'Member' },
      { accessorKey: 'rewardTitle', header: 'Reward' },
      { accessorKey: 'pointsUsed', header: 'Points Deducted', cell: ({ row }) => <span className="font-bold text-brand">-{row.original.pointsUsed} pts</span> },
      { accessorKey: 'couponCode', header: 'Coupon Code', cell: ({ row }) => <span className="font-mono font-bold bg-slate-100 px-2 py-0.5 rounded">{row.original.couponCode}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ];
    return (
      <div className="space-y-4">
        <PageHeader title={mode === 'coupons' ? 'Issued Coupon Codes' : 'Reward Redemption History'} subtitle="Track redeemed loyalty points & generated showroom coupon codes" />
        <DataTable title="Reward Redemptions" data={redemptions} columns={cols} searchKeys={['redemptionCode', 'memberName', 'rewardTitle', 'couponCode']} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Fan Club Reward Catalogue & Redemption"
        subtitle="Select a member and redeem points for accessories, cashback vouchers & coupons (blocks insufficient points)"
      />

      <Card className="p-4 flex flex-wrap items-center justify-between gap-3 bg-brand-light/40 border-brand/20">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold">Redeeming For Member:</span>
          <select value={selectedMemberId} onChange={(e) => setSelectedMemberId(e.target.value)} className="px-3 py-1.5 text-xs border rounded-lg bg-white">
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.memberCode} — {m.name} ({m.availablePoints} pts • {m.tier})
              </option>
            ))}
          </select>
        </div>
        {selectedMember && (
          <div className="text-xs font-bold">
            Available Balance: <span className="text-base text-brand font-extrabold">{selectedMember.availablePoints.toLocaleString()} pts</span>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        {rewards.map((r) => {
          const canAfford = (selectedMember?.availablePoints || 0) >= r.requiredPoints && r.availableQty > 0;
          return (
            <Card key={r.id} className="p-4 flex flex-col justify-between gap-3 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-bold text-slate-400">{r.category}</span>
                  <StatusBadge status={r.minTier} />
                </div>
                <h4 className="font-bold text-sm">{r.title}</h4>
                <p className="text-slate-500 mt-1">{r.description}</p>
              </div>
              <div className="pt-3 border-t flex items-center justify-between">
                <div>
                  <p className="text-base font-extrabold text-brand">{r.requiredPoints} pts</p>
                  <p className="text-[10px] text-slate-400">{r.availableQty} left</p>
                </div>
                <button
                  onClick={() => handleRedeem(r)}
                  className={`px-3 py-1.5 rounded-lg font-bold text-white ${canAfford ? 'bg-brand hover:bg-brand-dark' : 'bg-slate-400'}`}
                >
                  Redeem
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Animated Redemption Confirmation */}
      <Modal open={Boolean(celebrate)} onClose={() => setCelebrate(null)} title="Reward Redeemed Successfully!" maxWidth="max-w-md">
        {celebrate && (
          <motion.div initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center space-y-4 py-3">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <Sparkles className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-[#172033]">{celebrate.rewardTitle}</h3>
              <p className="text-xs text-slate-500 mt-1">Redeemed by {celebrate.memberName} (-{celebrate.pointsUsed} pts)</p>
            </div>
            <div className="p-4 rounded-2xl bg-brand-light border-2 border-dashed border-brand">
              <p className="text-[10px] font-bold uppercase text-brand">Official Redemption Coupon Code</p>
              <p className="text-2xl font-mono font-extrabold tracking-widest text-[#172033] mt-1">{celebrate.couponCode}</p>
            </div>
            <button onClick={() => setCelebrate(null)} className="w-full py-2.5 rounded-xl bg-brand text-white text-xs font-bold">Done</button>
          </motion.div>
        )}
      </Modal>
    </div>
  );
}

// ================== OFFERS & PROMOTIONS MODULE ==================
export function PromotionsModule({ mode = 'active' }: { mode?: string }) {
  const promotions = useLiveQuery(() => db.promotions.toArray(), []) || [];
  const [formOpen, setFormOpen] = useState(mode === 'new');
  const [form, setForm] = useState<Partial<PromotionalOffer>>({
    code: '',
    title: '',
    type: 'Distributor Scheme',
    discountPercent: 8,
    minOrderAmount: 25000,
    applicableTo: 'Distributors',
    status: 'Active',
  });

  const filtered = useMemo(() => {
    if (mode === 'distributor-schemes') return promotions.filter((p) => p.type === 'Distributor Scheme' || p.applicableTo === 'Distributors');
    if (mode === 'retailer-schemes') return promotions.filter((p) => p.type === 'Retailer Scheme' || p.applicableTo === 'Retailers');
    if (mode === 'festivals') return promotions.filter((p) => p.type === 'Festival Campaign');
    return promotions;
  }, [promotions, mode]);

  const cols: ColumnDef<PromotionalOffer, unknown>[] = [
    { accessorKey: 'code', header: 'Promo Code', cell: ({ row }) => <span className="font-mono font-bold text-brand">{row.original.code}</span> },
    { accessorKey: 'title', header: 'Offer Title' },
    { accessorKey: 'type', header: 'Scheme Type' },
    { accessorKey: 'discountPercent', header: 'Discount', cell: ({ row }) => <strong>{row.original.discountPercent}%</strong> },
    { accessorKey: 'minOrderAmount', header: 'Min Order', cell: ({ row }) => formatBDT(row.original.minOrderAmount) },
    { accessorKey: 'applicableTo', header: 'Audience' },
    { accessorKey: 'usageCount', header: 'Redemptions' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Offers, Trade Schemes & Promotions"
        subtitle="50 distributor slabs, retailer Buy X Get Y, cashback & festival campaigns"
        actions={<button onClick={() => setFormOpen(true)} className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold">+ Create Offer</button>}
      />
      <DataTable title="Promotional Offers" data={filtered} columns={cols} searchKeys={['code', 'title', 'type', 'applicableTo']} statusFilterKey="status" statusOptions={['Active', 'Scheduled', 'Expired']} />
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Create Promotional Offer / Scheme">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await db.promotions.put({
              id: `prm-${Date.now()}`,
              code: (form.code || `HALIMA${Date.now().toString().slice(-4)}`).toUpperCase(),
              title: form.title || 'New Trade Offer',
              type: form.type || 'Distributor Scheme',
              discountPercent: Number(form.discountPercent || 5),
              minOrderAmount: Number(form.minOrderAmount || 15000),
              validFrom: new Date().toISOString().slice(0, 10),
              validTo: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
              applicableTo: form.applicableTo || 'All',
              usageCount: 0,
              status: 'Active',
            });
            setFormOpen(false);
            Swal.fire('Offer Activated!', 'Promotional offer is now live.', 'success');
          }}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-2 gap-3">
            <div><label className="font-semibold block mb-1">Offer Title *</label><input required value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="font-semibold block mb-1">Promo Code *</label><input required value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="w-full px-3 py-2 border rounded-lg font-mono" /></div>
            <div><label className="font-semibold block mb-1">Type</label><select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as PromotionalOffer['type'] })} className="w-full px-3 py-2 border rounded-lg"><option>Distributor Scheme</option><option>Retailer Scheme</option><option>Volume Discount</option><option>Buy X Get Y</option><option>Cashback</option><option>Festival Campaign</option><option>Coupon Code</option></select></div>
            <div><label className="font-semibold block mb-1">Discount %</label><input type="number" min={1} max={60} value={form.discountPercent || 5} onChange={(e) => setForm({ ...form, discountPercent: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" /></div>
          </div>
          <div className="flex justify-end"><button type="submit" className="px-4 py-2 rounded-lg bg-brand text-white font-bold">Publish Offer</button></div>
        </form>
      </Modal>
    </div>
  );
}
