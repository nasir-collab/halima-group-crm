import React, { useCallback, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  Connection,
  Edge,
  Node,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import { Card, Modal, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { formatBDT } from '@/utils/formatters';
import { Bot, Megaphone, Plus, Send, Smartphone, Sparkles } from 'lucide-react';
import Swal from 'sweetalert2';

const INITIAL_NODES: Node[] = [
  { id: '1', position: { x: 240, y: 10 }, data: { label: '🟢 Welcome to Halima Group Fan Club!' }, style: { border: '2px solid #25D366', borderRadius: 12, fontSize: 11, fontWeight: 700, padding: 8, background: '#fff' } },
  { id: '2', position: { x: 220, y: 105 }, data: { label: '📋 8-Option Main Menu (1-8)' }, style: { border: '2px solid #ED1C24', borderRadius: 12, fontSize: 11, fontWeight: 700, padding: 8, background: '#FFF0F1' } },
  { id: '3', position: { x: 10, y: 220 }, data: { label: '1️⃣ Join Fan Club (+100 Pts)' }, style: { borderRadius: 10, fontSize: 11, padding: 6 } },
  { id: '4', position: { x: 185, y: 220 }, data: { label: '2️⃣ Explore Products' }, style: { borderRadius: 10, fontSize: 11, padding: 6 } },
  { id: '5', position: { x: 350, y: 220 }, data: { label: '3️⃣ Check Reward Points' }, style: { borderRadius: 10, fontSize: 11, padding: 6 } },
  { id: '6', position: { x: 520, y: 220 }, data: { label: '4️⃣ Redeem Rewards' }, style: { borderRadius: 10, fontSize: 11, padding: 6 } },
  { id: '7', position: { x: 40, y: 315 }, data: { label: '5️⃣ Latest Offers' }, style: { borderRadius: 10, fontSize: 11, padding: 6 } },
  { id: '8', position: { x: 195, y: 315 }, data: { label: '6️⃣ Register Warranty' }, style: { borderRadius: 10, fontSize: 11, padding: 6 } },
  { id: '9', position: { x: 355, y: 315 }, data: { label: '7️⃣ Find Nearest Retailer' }, style: { borderRadius: 10, fontSize: 11, padding: 6 } },
  { id: '10', position: { x: 520, y: 315 }, data: { label: '8️⃣ Transfer to Agent' }, style: { borderRadius: 10, fontSize: 11, padding: 6 } },
];

const INITIAL_EDGES: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e2-3', source: '2', target: '3' },
  { id: 'e2-4', source: '2', target: '4' },
  { id: 'e2-5', source: '2', target: '5' },
  { id: 'e2-6', source: '2', target: '6' },
  { id: 'e2-7', source: '2', target: '7' },
  { id: 'e2-8', source: '2', target: '8' },
  { id: 'e2-9', source: '2', target: '9' },
  { id: 'e2-10', source: '2', target: '10' },
];

const PALETTE_NODES = [
  'Welcome Message',
  'Text Message',
  'Image',
  'Product Catalogue',
  'Button Menu',
  'List Menu',
  'Question',
  'Condition',
  'Customer Registration',
  'OTP Simulation',
  'Check Loyalty Points',
  'Redeem Reward',
  'Create Order',
  'API Simulation',
  'Transfer to Human Agent',
  'End Conversation',
];

export function ChatbotFlowBuilderPage() {
  const { currentUser } = useAppStore();
  const [nodes, setNodes, onNodesChange] = useNodesState(INITIAL_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState(INITIAL_EDGES);
  const onConnect = useCallback((params: Connection | Edge) => setEdges((eds) => addEdge(params, eds)), [setEdges]);

  const products = useLiveQuery(() => db.products.limit(5).toArray(), []) || [];
  const rewards = useLiveQuery(() => db.rewards.limit(4).toArray(), []) || [];
  const offers = useLiveQuery(() => db.promotions.where('status').equals('Active').limit(3).toArray(), []) || [];
  const retailers = useLiveQuery(() => db.retailers.where('status').equals('Active').limit(3).toArray(), []) || [];

  // Mobile Simulator State
  const [simMessages, setSimMessages] = useState<{ from: 'bot' | 'user'; text: string }[]>([
    {
      from: 'bot',
      text:
        'Welcome to Halima Group Fan Club!\n\nPlease choose an option (reply 1-8):\n1. Join Fan Club\n2. Explore Products\n3. Check Reward Points\n4. Redeem Rewards\n5. Latest Offers\n6. Register Product Warranty\n7. Find Nearest Retailer\n8. Talk to Support',
    },
  ]);
  const [simInput, setSimInput] = useState('');

  const addFlowNode = (label: string) => {
    const id = String(Date.now());
    setNodes((nds) => [
      ...nds,
      {
        id,
        position: { x: 100 + (nds.length % 4) * 140, y: 380 + Math.floor(nds.length / 4) * 70 },
        data: { label: `✨ ${label}` },
        style: { borderRadius: 10, fontSize: 11, fontWeight: 600, padding: 8, border: '1px solid #cbd5e1' },
      },
    ]);
  };

  const runSimChoice = async (choice: string) => {
    const trimmed = choice.trim();
    if (!trimmed) return;
    setSimMessages((m) => [...m, { from: 'user', text: trimmed }]);
    setSimInput('');

    let reply = '';
    if (trimmed === '1' || trimmed.toLowerCase().includes('join')) {
      const m = await api.registerFanClubMember(
        { name: `Demo Fan #${Math.floor(100 + Math.random() * 899)}`, whatsapp: '+880 17XX-998811', registrationSource: 'WhatsApp Bot' },
        currentUser
      );
      reply = `🎉 Welcome ${m.name}! Your Member ID is ${m.memberCode}. You received +100 Joining Bonus Points! Referral code: ${m.referralCode}`;
    } else if (trimmed === '2' || trimmed.toLowerCase().includes('product')) {
      reply = `📱 Popular Halima Group SKUs:\n${products.map((p) => `• ${p.name} (${p.sku}) — ${formatBDT(p.sellingPrice)}`).join('\n')}`;
    } else if (trimmed === '3' || trimmed.toLowerCase().includes('point')) {
      reply = '⭐ Member Balance: 1,450 Available Points (Gold Tier). You are 550 pts away from Platinum!';
    } else if (trimmed === '4' || trimmed.toLowerCase().includes('redeem')) {
      reply = `🎁 Top Rewards Available:\n${rewards.map((r) => `• ${r.title} (${r.requiredPoints} pts)`).join('\n')}\nVisit Reward Catalogue to claim your coupon!`;
    } else if (trimmed === '5' || trimmed.toLowerCase().includes('offer')) {
      reply = `🔥 Active Promotions:\n${offers.map((o) => `• ${o.title} (${o.code}) — ${o.discountPercent}% OFF`).join('\n')}`;
    } else if (trimmed === '6' || trimmed.toLowerCase().includes('warranty')) {
      reply = '🛡️ Product Warranty Registered! Serial SN-HG-998421 covered for 12 months official replacement warranty across Halima service points.';
    } else if (trimmed === '7' || trimmed.toLowerCase().includes('retailer')) {
      reply = `📍 Nearest Authorized Retailers:\n${retailers.map((r) => `• ${r.shopName} — ${r.address} (${r.phone})`).join('\n')}`;
    } else if (trimmed === '8' || trimmed.toLowerCase().includes('support')) {
      reply = '👩‍💻 Connecting you to Sadia Afrin (WhatsApp Support Desk)... Ticket #TKT-2026-NEW created in Shared Inbox!';
    } else {
      reply = 'Reply with 1-8 to test any Halima Group Fan Club journey step!';
    }
    setTimeout(() => {
      setSimMessages((m) => [...m, { from: 'bot', text: reply }]);
    }, 300);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="WhatsApp Chatbot Flow Builder & Live Simulator"
        subtitle="Drag & wire automated Fan Club flows with React Flow and test the 8-option customer journey live"
        actions={
          <button
            onClick={() => Swal.fire('Flow Published (Simulated)', `${nodes.length} nodes & ${edges.length} connections saved to WhatsApp Bot engine.`, 'success')}
            className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-bold"
          >
            Publish Flow
          </button>
        }
      />

      {/* Node Palette */}
      <Card className="p-3">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Click to Add Chatbot Nodes to Canvas</p>
        <div className="flex flex-wrap gap-1.5">
          {PALETTE_NODES.map((n) => (
            <button key={n} onClick={() => addFlowNode(n)} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-brand-light hover:text-brand text-[11px] font-semibold border border-slate-200">
              + {n}
            </button>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* React Flow Canvas */}
        <Card className="lg:col-span-8 h-[540px] overflow-hidden">
          <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} fitView>
            <Background />
            <Controls />
            <MiniMap />
          </ReactFlow>
        </Card>

        {/* Live Mobile WhatsApp Simulator */}
        <Card className="lg:col-span-4 p-4 flex flex-col h-[540px] bg-slate-900 text-white border-4 border-slate-800 rounded-[28px]">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-700">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-[#25D366] flex items-center justify-center"><Bot className="w-4 h-4 text-white" /></div>
              <div>
                <p className="text-xs font-bold">Halima Fan Club Bot</p>
                <p className="text-[10px] text-[#25D366]">● Simulator Ready</p>
              </div>
            </div>
            <Smartphone className="w-4 h-4 text-slate-400" />
          </div>

          <div className="flex-1 overflow-y-auto py-3 space-y-2 text-[11px]">
            {simMessages.map((m, i) => (
              <div key={i} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[88%] rounded-xl px-3 py-2 whitespace-pre-line ${m.from === 'user' ? 'bg-[#005C4B] text-white' : 'bg-slate-800 text-slate-100'}`}>
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          {/* Quick 1-8 Buttons */}
          <div className="grid grid-cols-4 gap-1 py-2 border-t border-slate-800">
            {['1', '2', '3', '4', '5', '6', '7', '8'].map((n) => (
              <button key={n} onClick={() => runSimChoice(n)} className="py-1 rounded bg-slate-800 hover:bg-[#25D366] text-[11px] font-bold">
                Opt {n}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSimChoice(simInput);
            }}
            className="flex gap-1.5 pt-1"
          >
            <input
              value={simInput}
              onChange={(e) => setSimInput(e.target.value)}
              placeholder="Reply 1-8..."
              className="flex-1 px-3 py-1.5 rounded-xl bg-slate-800 text-xs text-white focus:outline-none"
            />
            <button type="submit" className="px-3 py-1.5 rounded-xl bg-[#25D366] text-white">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
}

// ================== 6-STEP WHATSAPP MARKETING CAMPAIGN BUILDER ==================
export function WhatsAppCampaignsPage() {
  const { currentUser } = useAppStore();
  const campaigns = useLiveQuery(() => db.whatsappCampaigns.toArray(), []) || [];
  const members = useLiveQuery(() => db.fanClubMembers.toArray(), []) || [];

  const [builderOpen, setBuilderOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: 'Eid-ul-Fitr Retailer & Fan Club Mega Cashback',
    type: 'Festival Promo' as const,
    audienceFilter: 'All Opted-in Members',
    audienceCount: 9700,
    templateTitle: 'halima_eid_promo_2026',
    messageBody:
      'Assalamu Alaikum {{name}}! Celebrate with Halima Group: Earn 2x Fan Club points + 10% instant cashback voucher on GaN65 Chargers & HT-5 Power Banks.',
    ctaButtonText: 'Claim Offer Now',
    scheduledAt: new Date().toISOString().slice(0, 10),
  });

  const launchSimulatedCampaign = async () => {
    const camp = await api.launchWhatsAppCampaign(form, currentUser);
    setBuilderOpen(false);
    setStep(1);
    Swal.fire(
      'Campaign Broadcast Simulated!',
      `${camp.name} simulated to ${camp.metrics.sent.toLocaleString()} recipients (${camp.metrics.delivered.toLocaleString()} delivered, ${camp.metrics.read.toLocaleString()} read).`,
      'success'
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="WhatsApp Marketing Campaigns & Analytics"
        subtitle="6-step broadcast builder with live mobile preview & simulated conversion tracking"
        actions={
          <button onClick={() => setBuilderOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#25D366] text-white text-xs font-bold">
            <Plus className="w-4 h-4" /> Launch 6-Step Campaign
          </button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {campaigns.map((c) => (
          <Card key={c.id} className="p-4 space-y-3 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase text-[#25D366]">{c.type}</span>
                <h4 className="font-bold text-sm mt-0.5">{c.name}</h4>
                <p className="text-[11px] text-slate-400">Audience: {c.audienceFilter} ({c.audienceCount.toLocaleString()})</p>
              </div>
              <StatusBadge status={c.status} />
            </div>
            <div className="grid grid-cols-4 gap-2 bg-slate-50 dark:bg-slate-800 p-2.5 rounded-xl text-center">
              <div><p className="text-[10px] text-slate-400">Sent</p><p className="font-bold">{c.metrics.sent.toLocaleString()}</p></div>
              <div><p className="text-[10px] text-slate-400">Delivered</p><p className="font-bold text-emerald-600">{c.metrics.delivered.toLocaleString()}</p></div>
              <div><p className="text-[10px] text-slate-400">Read</p><p className="font-bold text-blue-600">{c.metrics.read.toLocaleString()}</p></div>
              <div><p className="text-[10px] text-slate-400">Converted</p><p className="font-bold text-brand">{c.metrics.conversions}</p></div>
            </div>
          </Card>
        ))}
      </div>

      {/* 6-Step Campaign Wizard + Live Mobile Preview */}
      <Modal open={builderOpen} onClose={() => setBuilderOpen(false)} title="6-Step WhatsApp Campaign Builder" maxWidth="max-w-4xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-6 gap-1">
              {['1. Details', '2. Audience', '3. Template', '4. Media/CTA', '5. Schedule', '6. Launch'].map((lbl, idx) => (
                <button
                  key={lbl}
                  onClick={() => setStep(idx + 1)}
                  className={`py-1.5 px-1 rounded text-[10px] font-bold border ${step === idx + 1 ? 'bg-[#25D366] text-white border-[#25D366]' : 'bg-slate-50 text-slate-500'}`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {step === 1 && (
              <div className="space-y-3">
                <div><label className="font-semibold block mb-1">Campaign Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
                <div>
                  <label className="font-semibold block mb-1">Campaign Type</label>
                  <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as typeof form.type })} className="w-full px-3 py-2 border rounded-lg">
                    <option>Festival Promo</option><option>New Product Launch</option><option>Loyalty Reminder</option><option>Distributor Scheme</option><option>Reactivation</option>
                  </select>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <label className="font-semibold block mb-1">Target Audience Segment</label>
                <select
                  value={form.audienceFilter}
                  onChange={(e) => {
                    const f = e.target.value;
                    const cnt = f === 'All Opted-in Members' ? members.filter((m) => m.optedIn).length : f === 'Gold & VIP Tiers' ? members.filter((m) => m.tier === 'Gold' || m.tier === 'VIP').length : 1500;
                    setForm({ ...form, audienceFilter: f, audienceCount: cnt });
                  }}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option>All Opted-in Members</option>
                  <option>Gold & VIP Tiers</option>
                  <option>Active Retailers</option>
                  <option>Distributors</option>
                  <option>Birthday Customers</option>
                  <option>Inactive Customers</option>
                </select>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 font-semibold text-emerald-800">
                  Estimated Opted-in Reach: {form.audienceCount.toLocaleString()} WhatsApp numbers
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-3">
                <div><label className="font-semibold block mb-1">Approved Template Key</label><input value={form.templateTitle} onChange={(e) => setForm({ ...form, templateTitle: e.target.value })} className="w-full px-3 py-2 border rounded-lg font-mono" /></div>
                <div><label className="font-semibold block mb-1">Message Copy</label><textarea rows={4} value={form.messageBody} onChange={(e) => setForm({ ...form, messageBody: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-3">
                <div><label className="font-semibold block mb-1">Interactive CTA Button Text</label><input value={form.ctaButtonText} onChange={(e) => setForm({ ...form, ctaButtonText: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-3">
                <div><label className="font-semibold block mb-1">Schedule Date</label><input type="date" value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
              </div>
            )}

            {step === 6 && (
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-slate-50 border space-y-1">
                  <p className="font-bold text-sm">{form.name}</p>
                  <p>Audience: <strong>{form.audienceFilter}</strong> ({form.audienceCount.toLocaleString()} contacts)</p>
                  <p>Scheduled: <strong>{form.scheduledAt}</strong></p>
                </div>
                <button onClick={launchSimulatedCampaign} className="w-full py-2.5 rounded-xl bg-[#25D366] text-white font-bold">
                  Simulate Broadcast Sending Now
                </button>
              </div>
            )}

            <div className="flex justify-between pt-3 border-t">
              <button disabled={step === 1} onClick={() => setStep((s) => s - 1)} className="px-3 py-1.5 border rounded-lg disabled:opacity-40">Back</button>
              {step < 6 && <button onClick={() => setStep((s) => s + 1)} className="px-3 py-1.5 bg-brand text-white rounded-lg font-bold">Next Step →</button>}
            </div>
          </div>

          {/* Live WhatsApp Mobile Preview */}
          <div className="lg:col-span-5 bg-[#EFEAE2] rounded-2xl border-4 border-slate-800 p-4 flex flex-col justify-between min-h-[340px]">
            <div className="bg-[#075E54] text-white -m-4 mb-3 p-3 rounded-t-xl flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-white text-brand font-extrabold text-[10px] flex items-center justify-center">HG</div>
              <div>
                <p className="text-xs font-bold">Halima Group Official</p>
                <p className="text-[9px] text-emerald-200">Verified Business Preview</p>
              </div>
            </div>
            <div className="bg-white rounded-xl p-3 shadow-sm space-y-2">
              <div className="h-20 rounded-lg bg-gradient-to-r from-[#ED1C24] to-[#8B0E14] text-white flex items-center justify-center font-extrabold text-xs">
                HALIMA GROUP PROMO BANNER
              </div>
              <p className="text-[11px] leading-relaxed text-slate-800">{form.messageBody.replace('{{name}}', 'Tanvir')}</p>
              <div className="pt-2 border-t text-center text-[11px] font-bold text-[#00A884]">{form.ctaButtonText}</div>
            </div>
            <p className="text-[10px] text-center text-slate-500 mt-3">Simulated Preview — No external WhatsApp messages dispatched</p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
