import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { db } from '@/db/database';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import { Card, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { formatBDT } from '@/utils/formatters';
import {
  Search,
  Send,
  Paperclip,
  Smile,
  CheckCheck,
  ShoppingBag,
  Ticket,
  CalendarClock,
  Tag,
  Sparkles,
} from 'lucide-react';
import Swal from 'sweetalert2';

const QUICK_TEMPLATES = [
  'Assalamu Alaikum! Welcome to Halima Group Fan Club. Your current reward points are active.',
  'Great news! GaN65 65W Charger and HT-5 10000mAh Power Bank are in stock for immediate dispatch.',
  'You can redeem your loyalty points directly in the Fan Club Reward Catalogue for instant coupons!',
  'Our Cumilla HQ warranty team has logged your request. You will receive an update within 24 hours.',
];

export function WhatsAppInboxPage() {
  const { currentUser } = useAppStore();
  const navigate = useNavigate();
  const conversations = useLiveQuery(() => db.whatsappConversations.orderBy('lastMessageAt').reverse().toArray(), []) || [];
  const products = useLiveQuery(() => db.products.limit(20).toArray(), []) || [];

  const [filterTab, setFilterTab] = useState<'ALL' | 'UNREAD' | 'MINE' | 'UNASSIGNED' | 'CLOSED'>('ALL');
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState<string>('wac-001');
  const [draft, setDraft] = useState('');
  const [showTemplates, setShowTemplates] = useState(false);
  const [showProducts, setShowProducts] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');

  const filteredConvs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations.filter((c) => {
      if (filterTab === 'UNREAD' && c.unreadCount === 0) return false;
      if (filterTab === 'MINE' && c.assignedAgentId !== 'usr-14') return false;
      if (filterTab === 'UNASSIGNED' && c.assignedAgentId) return false;
      if (filterTab === 'CLOSED' && c.status !== 'Closed') return false;
      if (q && !c.customerName.toLowerCase().includes(q) && !c.whatsapp.includes(q)) return false;
      return true;
    });
  }, [conversations, filterTab, search]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeId) || filteredConvs[0],
    [conversations, activeId, filteredConvs]
  );

  const activeMember = useLiveQuery(
    () => (activeConv ? db.fanClubMembers.get(activeConv.memberId) : undefined),
    [activeConv?.memberId]
  );

  const handleSend = async (e?: React.FormEvent, prodCard?: { id: string; name: string; price: number; sku: string }) => {
    if (e) e.preventDefault();
    if (!activeConv) return;
    const msgText = prodCard ? `Recommended Product: ${prodCard.name} (${formatBDT(prodCard.price)})` : draft.trim();
    if (!msgText) return;
    setDraft('');
    setShowProducts(false);
    await api.sendWhatsAppMessage(activeConv.id, msgText, currentUser, prodCard);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="WhatsApp Fan Club — Shared Team Inbox (Simulated)"
        subtitle="Three-column omnichannel support & sales workspace (demo simulation — no external messages sent)"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm min-h-[640px]">
        {/* LEFT PANEL: Conversations */}
        <div className="lg:col-span-3 border-r border-slate-200 dark:border-slate-800 flex flex-col">
          <div className="p-3 border-b space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search chat or phone..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border rounded-lg"
              />
            </div>
            <div className="flex flex-wrap gap-1 text-[10px]">
              {(['ALL', 'UNREAD', 'MINE', 'UNASSIGNED', 'CLOSED'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setFilterTab(t)}
                  className={`px-2 py-1 rounded-md font-bold ${filterTab === t ? 'bg-[#25D366] text-white' : 'bg-slate-100 text-slate-600'}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 max-h-[560px]">
            {filteredConvs.slice(0, 40).map((c) => {
              const lastMsg = c.messages[c.messages.length - 1];
              const isSelected = activeConv?.id === c.id;
              return (
                <button
                  key={c.id}
                  onClick={async () => {
                    setActiveId(c.id);
                    if (c.unreadCount > 0) await db.whatsappConversations.update(c.id, { unreadCount: 0 });
                  }}
                  className={`w-full text-left p-3 flex items-start gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${
                    isSelected ? 'bg-emerald-50/70 dark:bg-slate-800 border-l-4 border-[#25D366]' : ''
                  }`}
                >
                  <div className="w-9 h-9 rounded-full bg-brand text-white text-xs font-bold flex items-center justify-center shrink-0 relative">
                    {c.customerName.slice(0, 2).toUpperCase()}
                    {c.online && <span className="w-2.5 h-2.5 rounded-full bg-[#25D366] border-2 border-white absolute -bottom-0.5 -right-0.5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-bold truncate">{c.customerName}</p>
                      <span className="text-[10px] text-slate-400">
                        {lastMsg ? new Date(lastMsg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">{lastMsg?.text || 'No messages'}</p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 font-semibold">{c.tier}</span>
                      {c.unreadCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full bg-[#25D366] text-white text-[10px] font-bold">{c.unreadCount}</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* CENTER PANEL: Live Chat Thread */}
        <div className="lg:col-span-6 flex flex-col bg-[#EFEAE2] dark:bg-slate-950">
          {activeConv ? (
            <>
              <div className="px-4 py-3 bg-white dark:bg-slate-900 border-b flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#25D366] text-white font-bold text-xs flex items-center justify-center">
                    {activeConv.customerName.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-xs font-bold">{activeConv.customerName}</p>
                    <p className="text-[10px] text-emerald-600 font-semibold">
                      {activeConv.online ? '● Online (Simulated)' : 'Last seen recently'} • {activeConv.whatsapp}
                    </p>
                  </div>
                </div>
                <StatusBadge status={activeConv.status} />
              </div>

              {/* Messages */}
              <div className="flex-1 p-4 space-y-2.5 overflow-y-auto max-h-[460px]">
                {activeConv.messages.map((m) => {
                  const isOut = m.sender === 'agent' || m.sender === 'bot';
                  return (
                    <div key={m.id} className={`flex ${isOut ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-xs shadow-sm space-y-1.5 ${
                          isOut ? 'bg-[#D9FDD3] text-[#172033] rounded-tr-none' : 'bg-white text-[#172033] rounded-tl-none'
                        }`}
                      >
                        {m.productCard && (
                          <div className="p-2 rounded-lg bg-white/80 border border-emerald-200">
                            <p className="text-[10px] font-mono text-brand font-bold">{m.productCard.sku}</p>
                            <p className="font-bold">{m.productCard.name}</p>
                            <p className="font-extrabold text-emerald-700">{formatBDT(m.productCard.price)}</p>
                          </div>
                        )}
                        <p className="leading-relaxed">{m.text}</p>
                        <div className="flex items-center justify-end gap-1 text-[9px] text-slate-500">
                          <span>{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          {isOut && <CheckCheck className="w-3 h-3 text-blue-500" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Quick Templates & Product Picker Drawers */}
              {showTemplates && (
                <div className="bg-white border-t p-2.5 space-y-1 text-xs">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Quick Message Templates</p>
                  {QUICK_TEMPLATES.map((tpl, i) => (
                    <button key={i} onClick={() => { setDraft(tpl); setShowTemplates(false); }} className="w-full text-left px-2.5 py-1.5 rounded hover:bg-slate-50 border text-[11px]">
                      {tpl}
                    </button>
                  ))}
                </div>
              )}

              {showProducts && (
                <div className="bg-white border-t p-2.5 grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto text-xs">
                  {products.slice(0, 8).map((p) => (
                    <button
                      key={p.id}
                      onClick={() => handleSend(undefined, { id: p.id, name: p.name, price: p.sellingPrice, sku: p.sku })}
                      className="text-left p-2 rounded-lg border hover:border-brand text-[11px]"
                    >
                      <p className="font-bold truncate">{p.name}</p>
                      <p className="text-brand font-bold">{formatBDT(p.sellingPrice)}</p>
                    </button>
                  ))}
                </div>
              )}

              {/* Input Bar */}
              <form onSubmit={handleSend} className="p-3 bg-white dark:bg-slate-900 border-t flex items-center gap-2">
                <button type="button" onClick={() => setShowTemplates((v) => !v)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500" title="Message Templates">
                  <Sparkles className="w-4 h-4 text-brand" />
                </button>
                <button type="button" onClick={() => setShowProducts((v) => !v)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500" title="Send Product Card">
                  <ShoppingBag className="w-4 h-4 text-blue-600" />
                </button>
                <button type="button" onClick={() => setDraft((d) => `${d} 👍`)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500" title="Emoji">
                  <Smile className="w-4 h-4" />
                </button>
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Type a simulated WhatsApp reply..."
                  className="flex-1 px-3 py-2 text-xs bg-slate-100 dark:bg-slate-800 rounded-xl focus:outline-none"
                />
                <button type="submit" className="px-3.5 py-2 rounded-xl bg-[#25D366] text-white text-xs font-bold inline-flex items-center gap-1 hover:opacity-90">
                  <Send className="w-3.5 h-3.5" /> Send
                </button>
              </form>
            </>
          ) : null}
        </div>

        {/* RIGHT PANEL: CRM & Fan Club Context */}
        <div className="lg:col-span-3 border-l border-slate-200 dark:border-slate-800 p-4 space-y-4 text-xs overflow-y-auto">
          {activeConv && (
            <>
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Fan Club Member Profile</p>
                <h4 className="text-sm font-extrabold">{activeConv.customerName}</h4>
                <p className="text-slate-500">{activeMember?.memberCode || 'HGFC-00001'} • {activeConv.customerType}</p>
                <div className="flex items-center gap-1.5 pt-1">
                  <StatusBadge status={activeConv.tier} />
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                    {activeMember?.availablePoints?.toLocaleString() || 450} pts
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border">
                  <p className="text-[10px] text-slate-400">Total Purchases</p>
                  <p className="font-bold">{formatBDT(activeMember?.totalPurchaseValue || 18500)}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border">
                  <p className="text-[10px] text-slate-400">Assigned Agent</p>
                  <p className="font-bold truncate">{activeConv.assignedAgentName || 'Unassigned'}</p>
                </div>
              </div>

              <div>
                <p className="font-bold mb-1.5 flex items-center gap-1"><Tag className="w-3.5 h-3.5 text-brand" /> Tags</p>
                <div className="flex flex-wrap gap-1">
                  {activeConv.tags.map((t) => (
                    <span key={t} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">{t}</span>
                  ))}
                </div>
              </div>

              <div>
                <p className="font-bold mb-1">Internal Agent Notes</p>
                <textarea
                  rows={3}
                  value={noteDraft || activeConv.internalNotes}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  className="w-full p-2 border rounded-lg text-[11px] bg-slate-50"
                />
                <button
                  onClick={async () => {
                    await db.whatsappConversations.update(activeConv.id, { internalNotes: noteDraft || activeConv.internalNotes });
                    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Note saved', showConfirmButton: false, timer: 1200 });
                  }}
                  className="mt-1 px-2.5 py-1 rounded bg-slate-800 text-white text-[10px] font-bold"
                >
                  Save Note
                </button>
              </div>

              <div className="space-y-1.5 pt-2 border-t">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Quick CRM Actions</p>
                <button onClick={() => navigate('/support/tickets')} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border hover:bg-slate-50 font-semibold">
                  <Ticket className="w-3.5 h-3.5 text-brand" /> Create Support Ticket
                </button>
                <button onClick={() => navigate('/sales/orders/new')} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border hover:bg-slate-50 font-semibold">
                  <ShoppingBag className="w-3.5 h-3.5 text-blue-600" /> Create Sales Order
                </button>
                <button onClick={() => navigate('/leads/follow-ups')} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border hover:bg-slate-50 font-semibold">
                  <CalendarClock className="w-3.5 h-3.5 text-emerald-600" /> Schedule Follow-up
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
