import React, { useEffect, useMemo, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { getMenusForRole, SIDEBAR_MENU } from '@/config/navigation';
import { DEMO_USERS, ROLE_META } from '@/data/demoAccounts';
import { BD_BRANCHES, BD_WAREHOUSES } from '@/data/bdLocations';
import { useAppStore } from '@/store/useAppStore';
import { api } from '@/services/api';
import { cn, formatBDT, formatDateTime } from '@/utils/formatters';
import { Modal } from '@/components/ui/Primitives';
import Swal from 'sweetalert2';

const QUICK_CREATE_ITEMS = [
  { label: 'New Customer', path: '/customers/new', icon: 'UserPlus' },
  { label: 'New Distributor', path: '/distributors/onboarding', icon: 'Building2' },
  { label: 'New Retailer', path: '/retailers/onboarding', icon: 'Store' },
  { label: 'New Lead', path: '/leads/new', icon: 'Target' },
  { label: 'New Quotation', path: '/sales/quotations/new', icon: 'FileText' },
  { label: 'New Sales Order', path: '/sales/orders/new', icon: 'ShoppingCart' },
  { label: 'New Invoice', path: '/sales/invoices/new', icon: 'FileSpreadsheet' },
  { label: 'New Purchase Order', path: '/purchases/orders/new', icon: 'PackagePlus' },
  { label: 'Record Payment', path: '/finance/payments-received', icon: 'CreditCard' },
  { label: 'New Expense', path: '/expenses/new', icon: 'Receipt' },
  { label: 'New Campaign', path: '/fan-club/campaigns', icon: 'Megaphone' },
  { label: 'New Delivery', path: '/delivery/new', icon: 'Truck' },
];

export const PRESENTATION_SCENARIOS = [
  { id: 1, title: 'Onboard & Approve Distributor', desc: 'Step through 6-step distributor KYC wizard, verify docs & activate territory.', path: '/distributors/onboarding', role: 'super_admin' as const },
  { id: 2, title: 'Register & Map Retailer', desc: 'Register a retailer and map it under the approved distributor hierarchy.', path: '/retailers/onboarding', role: 'super_admin' as const },
  { id: 3, title: 'Retailer Places Portal Order', desc: 'Switch to Retailer Portal, browse catalog, add to cart & submit order.', path: '/portal/retailer/catalog', role: 'retailer' as const },
  { id: 4, title: 'Distributor Consolidates Orders', desc: 'Switch to Distributor Portal, review incoming retailer orders & consolidate.', path: '/portal/distributor/incoming-orders', role: 'distributor' as const },
  { id: 5, title: 'Invoice, FIFO Stock & Delivery', desc: 'Generate invoice, deduct FIFO/EEFO stock & schedule delivery challan.', path: '/sales/invoices', role: 'super_admin' as const },
  { id: 6, title: 'Record Payment & Update Ledger', desc: 'Record cleared BDT receipt and inspect reconciled customer statement.', path: '/finance/payments-received', role: 'super_admin' as const },
  { id: 7, title: 'WhatsApp Fan Club Registration', desc: 'Register member via QR/Bot and test 8-option WhatsApp simulator.', path: '/fan-club/chatbot-flow', role: 'super_admin' as const },
  { id: 8, title: 'WhatsApp Marketing Campaign', desc: 'Build 6-step broadcast with live mobile preview & simulated analytics.', path: '/fan-club/campaigns', role: 'super_admin' as const },
  { id: 9, title: 'Redeem Points & Issue Coupon', desc: 'Redeem loyalty points from reward catalogue with instant coupon code.', path: '/fan-club/rewards', role: 'super_admin' as const },
  { id: 10, title: 'Management Reports & P&L', desc: 'Inspect Executive Dashboard, P&L, Stock Valuation & export to PDF/Excel.', path: '/reports/profit-loss', role: 'managing_director' as const },
];

function DynamicIcon({ name, className }: { name: string; className?: string }) {
  const IconComp = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name] || Icons.Circle;
  return <IconComp className={className} />;
}

export function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    currentUser,
    sidebarCollapsed,
    mobileMenuOpen,
    darkMode,
    selectedBranchId,
    selectedWarehouseId,
    selectedFinancialYear,
    presentationMode,
    activeScenarioId,
    globalSearchOpen,
    toggleSidebar,
    setMobileMenuOpen,
    toggleDarkMode,
    setBranchId,
    setWarehouseId,
    setFinancialYear,
    switchRole,
    logout,
    setPresentationMode,
    setActiveScenarioId,
    setGlobalSearchOpen,
  } = useAppStore();

  const [menuSearch, setMenuSearch] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ dashboard: true, distributors: true });
  const [quickOpen, setQuickOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [scenariosOpen, setScenariosOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');

  // Live counters from IndexedDB
  const badgeCounts = useLiveQuery(async () => {
    const [lowStock, unreadWa, pendingApprovals, unreadNotifs] = await Promise.all([
      db.products.filter((p) => p.currentStock <= p.minStockLevel).count(),
      db.whatsappConversations.filter((c) => c.unreadCount > 0).count(),
      db.approvals.where('status').equals('Pending').count(),
      db.notifications.filter((n) => !n.read).count(),
    ]);
    return { lowStock, unreadWa, pendingApprovals, unreadNotifs };
  }, []) || { lowStock: 0, unreadWa: 0, pendingApprovals: 0, unreadNotifs: 0 };

  const notifications = useLiveQuery(() => db.notifications.orderBy('createdAt').reverse().limit(15).toArray(), []) || [];

  // Global Ctrl+K listener
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setGlobalSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [setGlobalSearchOpen]);

  // Keep active group expanded when navigating
  const roleMenus = useMemo(() => getMenusForRole(currentUser?.role || 'super_admin'), [currentUser?.role]);

  useEffect(() => {
    for (const g of roleMenus) {
      if (g.items.some((it) => location.pathname === it.path)) {
        setOpenGroups((prev) => ({ ...prev, [g.id]: true }));
        break;
      }
    }
    setMobileMenuOpen(false);
    setQuickOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }, [location.pathname, roleMenus, setMobileMenuOpen]);

  // Filtered sidebar groups
  const filteredMenus = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return roleMenus;
    return roleMenus
      .map((g) => ({
        ...g,
        items: g.items.filter((it) => it.label.toLowerCase().includes(q) || g.label.toLowerCase().includes(q)),
      }))
      .filter((g) => g.items.length > 0);
  }, [roleMenus, menuSearch]);

  // Global search live query
  const searchResults = useLiveQuery(async () => {
    const q = globalQuery.trim().toLowerCase();
    if (!globalSearchOpen || q.length < 2) return null;
    const [customers, distributors, retailers, products, invoices, orders, suppliers, members, tickets] = await Promise.all([
      db.customers.filter((x) => x.businessName.toLowerCase().includes(q) || x.customerCode.toLowerCase().includes(q)).limit(5).toArray(),
      db.distributors.filter((x) => x.businessName.toLowerCase().includes(q) || x.distributorCode.toLowerCase().includes(q)).limit(5).toArray(),
      db.retailers.filter((x) => x.shopName.toLowerCase().includes(q) || x.retailerCode.toLowerCase().includes(q)).limit(5).toArray(),
      db.products.filter((x) => x.name.toLowerCase().includes(q) || x.sku.toLowerCase().includes(q)).limit(5).toArray(),
      db.invoices.filter((x) => x.invoiceNo.toLowerCase().includes(q) || x.customerName.toLowerCase().includes(q)).limit(5).toArray(),
      db.salesOrders.filter((x) => x.orderNo.toLowerCase().includes(q) || x.customerName.toLowerCase().includes(q)).limit(5).toArray(),
      db.suppliers.filter((x) => x.companyName.toLowerCase().includes(q)).limit(4).toArray(),
      db.fanClubMembers.filter((x) => x.name.toLowerCase().includes(q) || x.memberCode.toLowerCase().includes(q)).limit(5).toArray(),
      db.supportTickets.filter((x) => x.ticketNo.toLowerCase().includes(q) || x.customerName.toLowerCase().includes(q)).limit(4).toArray(),
    ]);
    const modules = SIDEBAR_MENU.flatMap((g) => g.items.map((it) => ({ group: g.label, ...it })))
      .filter((m) => m.label.toLowerCase().includes(q))
      .slice(0, 6);
    return { customers, distributors, retailers, products, invoices, orders, suppliers, members, tickets, modules };
  }, [globalQuery, globalSearchOpen]);

  // Breadcrumbs
  const breadcrumbs = useMemo(() => {
    for (const g of roleMenus) {
      const match = g.items.find((it) => it.path === location.pathname);
      if (match) return [g.label, match.label];
    }
    return ['Halima Group CRM', location.pathname.replace('/', '') || 'Workspace'];
  }, [location.pathname, roleMenus]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleResetDemo = async () => {
    const res = await Swal.fire({
      title: 'Reset Demo Database?',
      text: 'This restores all seeded Halima Group records (distributors, retailers, invoices, stock & Fan Club) to their initial state.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ED1C24',
      confirmButtonText: 'Yes, Reset Demo Data',
    });
    if (res.isConfirmed) {
      await api.resetDemoData(currentUser);
      Swal.fire('Restored!', 'Demo database reset successfully.', 'success');
    }
  };

  const runScenario = (sc: (typeof PRESENTATION_SCENARIOS)[0]) => {
    setActiveScenarioId(sc.id);
    if (currentUser?.role !== sc.role) {
      switchRole(sc.role);
    }
    navigate(sc.path);
    setScenariosOpen(false);
  };

  const user = currentUser || DEMO_USERS[0];
  const roleMeta = ROLE_META[user.role];

  const SidebarInner = (
    <div className="flex flex-col h-full bg-[#161922] text-slate-300 select-none">
      {/* Brand Header */}
      <div className="h-16 px-3.5 flex items-center justify-between border-b border-[#262B38] shrink-0">
        {!sidebarCollapsed ? (
          <Link to={roleMeta.defaultRoute} className="flex items-center gap-2.5 overflow-hidden py-1">
            <img
              src="/assets/brand/halima-logo-white.png"
              alt="Halima Group"
              className="h-10 w-auto object-contain"
            />
          </Link>
        ) : (
          <Link to={roleMeta.defaultRoute} className="mx-auto">
            <div className="w-9 h-9 rounded-lg bg-brand text-white font-extrabold flex items-center justify-center text-sm shadow">
              HG
            </div>
          </Link>
        )}
      </div>

      {/* Menu Search */}
      {!sidebarCollapsed && (
        <div className="p-3 border-b border-[#262B38]">
          <div className="relative">
            <Icons.Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              placeholder="Search 21 modules..."
              className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#1F2430] border border-[#2D3343] rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:border-brand"
            />
          </div>
        </div>
      )}

      {/* Menu List */}
      <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-1">
        {filteredMenus.map((group) => {
          const isOpen = Boolean(openGroups[group.id] || menuSearch.trim().length > 0);
          const groupActive = group.items.some((i) => location.pathname === i.path);
          return (
            <div key={group.id}>
              <button
                onClick={() => {
                  if (sidebarCollapsed) {
                    navigate(group.items[0].path);
                  } else {
                    setOpenGroups((p) => ({ ...p, [group.id]: !p[group.id] }));
                  }
                }}
                title={group.label}
                className={cn(
                  'w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors',
                  groupActive
                    ? 'bg-brand/15 text-white border-l-2 border-brand'
                    : 'text-slate-300 hover:bg-[#1F2430] hover:text-white'
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <DynamicIcon
                    name={group.icon}
                    className={cn('w-4 h-4 shrink-0', groupActive ? 'text-brand' : 'text-slate-400')}
                  />
                  {!sidebarCollapsed && (
                    <span className="truncate">
                      <span className="text-[10px] text-slate-500 mr-1.5">{group.code}</span>
                      {group.label}
                    </span>
                  )}
                </div>
                {!sidebarCollapsed && (
                  <Icons.ChevronDown
                    className={cn('w-3.5 h-3.5 text-slate-500 transition-transform', isOpen && 'rotate-180')}
                  />
                )}
              </button>

              {!sidebarCollapsed && isOpen && (
                <div className="mt-0.5 ml-4 pl-3 border-l border-[#2A3040] space-y-0.5">
                  {group.items.map((item) => {
                    const active = location.pathname === item.path;
                    const badgeVal =
                      item.badgeKey === 'lowStock'
                        ? badgeCounts.lowStock
                        : item.badgeKey === 'unreadWa'
                        ? badgeCounts.unreadWa
                        : item.badgeKey === 'pendingApprovals'
                        ? badgeCounts.pendingApprovals
                        : 0;
                    return (
                      <Link
                        key={item.id}
                        to={item.path}
                        className={cn(
                          'flex items-center justify-between px-2.5 py-1.5 rounded-md text-[11.5px] transition-colors',
                          active
                            ? 'bg-brand text-white font-semibold shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-[#1F2430]'
                        )}
                      >
                        <span className="truncate">{item.label}</span>
                        {badgeVal > 0 && (
                          <span
                            className={cn(
                              'ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold',
                              active ? 'bg-white text-brand' : 'bg-brand/90 text-white'
                            )}
                          >
                            {badgeVal}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom User & Quick Logout */}
      <div className="p-3 border-t border-[#262B38] bg-[#13161E] shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-brand text-white font-bold text-xs flex items-center justify-center shrink-0">
            {user.avatarInitials}
          </div>
          {!sidebarCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">{user.name}</p>
              <p className="text-[10px] text-slate-400 truncate">{roleMeta.label}</p>
            </div>
          )}
          {!sidebarCollapsed && (
            <div className="flex items-center gap-1">
              {user.role === 'super_admin' && (
                <button
                  onClick={() => navigate('/settings/company')}
                  title="Settings"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1F2430]"
                >
                  <Icons.Settings className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                title="Logout"
                className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-[#1F2430]"
              >
                <Icons.LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F6FA] dark:bg-slate-950 text-[#172033] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 transition-all duration-200 border-r border-slate-200 dark:border-slate-800 no-print sticky top-0 h-screen',
          sidebarCollapsed ? 'w-16' : 'w-64'
        )}
      >
        {SidebarInner}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 h-full">{SidebarInner}</div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Presentation Mode Banner */}
        {presentationMode && (
          <div className="bg-gradient-to-r from-[#8B0E14] via-[#ED1C24] to-[#C4141B] text-white px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2 no-print">
            <div className="flex items-center gap-2">
              <Icons.Presentation className="w-4 h-4" />
              <span className="font-bold">CLIENT PRESENTATION MODE</span>
              <span className="hidden sm:inline text-white/85">
                {activeScenarioId
                  ? `Running Scenario ${activeScenarioId}: ${PRESENTATION_SCENARIOS.find((s) => s.id === activeScenarioId)?.title}`
                  : 'Guided Halima Group Walkthrough Active'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setScenariosOpen(true)}
                className="px-2.5 py-1 rounded bg-white text-brand font-bold hover:bg-slate-100"
              >
                10 Demo Scenarios
              </button>
              <button
                onClick={handleResetDemo}
                className="px-2.5 py-1 rounded bg-black/25 hover:bg-black/40 font-semibold"
              >
                Reset Demo
              </button>
              <button
                onClick={() => {
                  setPresentationMode(false);
                  setActiveScenarioId(null);
                }}
                className="px-2 py-1 rounded bg-white/15 hover:bg-white/25"
              >
                Exit
              </button>
            </div>
          </div>
        )}

        {/* Top Header */}
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-5 flex items-center justify-between gap-2 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Icons.Menu className="w-5 h-5" />
            </button>
            <button
              onClick={toggleSidebar}
              className="hidden lg:inline-flex p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              title="Toggle Sidebar"
            >
              <Icons.PanelLeft className="w-4 h-4" />
            </button>

            <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-500 truncate">
              <span className="font-semibold text-brand">{roleMeta.portalName}</span>
              <span>/</span>
              <span>{breadcrumbs[0]}</span>
              <span>/</span>
              <span className="font-semibold text-[#172033] dark:text-white truncate">{breadcrumbs[1]}</span>
            </div>
          </div>

          {/* Center/Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Global Search Trigger */}
            <button
              onClick={() => setGlobalSearchOpen(true)}
              className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-slate-500 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-brand/50"
            >
              <Icons.Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search anything...</span>
              <kbd className="hidden md:inline px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-slate-700 rounded border border-slate-200 dark:border-slate-600">
                Ctrl+K
              </kbd>
            </button>

            {/* Selectors (Hidden on very small screens) */}
            <select
              value={selectedFinancialYear}
              onChange={(e) => setFinancialYear(e.target.value)}
              className="hidden xl:block text-[11px] font-semibold px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            >
              <option>FY 2026-2027</option>
              <option>FY 2025-2026</option>
            </select>
            <select
              value={selectedBranchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="hidden xl:block text-[11px] font-semibold px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg max-w-[140px]"
            >
              <option value="ALL">All Branches (10)</option>
              {BD_BRANCHES.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <select
              value={selectedWarehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
              className="hidden 2xl:block text-[11px] font-semibold px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg max-w-[150px]"
            >
              <option value="ALL">All Depots (5)</option>
              {BD_WAREHOUSES.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>

            {/* Quick Create */}
            <div className="relative">
              <button
                onClick={() => setQuickOpen((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold hover:bg-brand-dark shadow-sm"
              >
                <Icons.Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Quick Create</span>
              </button>
              {quickOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-1.5 z-50">
                  {QUICK_CREATE_ITEMS.map((qc) => (
                    <button
                      key={qc.label}
                      onClick={() => {
                        setQuickOpen(false);
                        navigate(qc.path);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-brand-light hover:text-brand rounded-lg text-left"
                    >
                      <DynamicIcon name={qc.icon} className="w-3.5 h-3.5" />
                      <span>{qc.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* WhatsApp Inbox Indicator */}
            <button
              onClick={() => navigate('/fan-club/inbox')}
              className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="WhatsApp Shared Inbox"
            >
              <Icons.MessageCircle className="w-4 h-4 text-[#25D366]" />
              {badgeCounts.unreadWa > 0 && (
                <span className="absolute -top-0.5 -right-0.5 px-1 min-w-[16px] h-4 rounded-full bg-[#25D366] text-white text-[9px] font-bold flex items-center justify-center">
                  {badgeCounts.unreadWa}
                </span>
              )}
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                title="Notifications"
              >
                <Icons.Bell className="w-4 h-4" />
                {badgeCounts.unreadNotifs > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 px-1 min-w-[16px] h-4 rounded-full bg-brand text-white text-[9px] font-bold flex items-center justify-center">
                    {badgeCounts.unreadNotifs}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden">
                  <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-bold">Notifications ({badgeCounts.unreadNotifs} unread)</span>
                    <button
                      onClick={async () => {
                        const all = await db.notifications.toArray();
                        await db.notifications.bulkPut(all.map((n) => ({ ...n, read: true })));
                      }}
                      className="text-[11px] text-brand font-semibold hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        onClick={async () => {
                          await db.notifications.update(n.id, { read: true });
                          setNotifOpen(false);
                          navigate(n.route);
                        }}
                        className={cn(
                          'w-full text-left px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors',
                          !n.read && 'bg-brand-light/40'
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#172033] dark:text-white">{n.title}</span>
                          {!n.read && <span className="w-2 h-2 rounded-full bg-brand shrink-0" />}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                        <p className="text-[10px] text-slate-400 mt-1">{formatDateTime(n.createdAt)}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={toggleFullscreen}
              className="hidden sm:inline-flex p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Fullscreen"
            >
              <Icons.Maximize2 className="w-4 h-4" />
            </button>
            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Toggle Light / Dark Mode"
            >
              {darkMode ? <Icons.Sun className="w-4 h-4 text-amber-400" /> : <Icons.Moon className="w-4 h-4" />}
            </button>

            {/* User Profile & Role Switcher */}
            <div className="relative">
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <div className="w-7 h-7 rounded-full bg-brand text-white text-xs font-bold flex items-center justify-center">
                  {user.avatarInitials}
                </div>
                <div className="hidden md:block text-left">
                  <p className="text-xs font-bold leading-tight">{user.name}</p>
                  <p className="text-[10px] text-slate-500 leading-tight">{roleMeta.label}</p>
                </div>
                <Icons.ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl p-2 z-50 space-y-1">
                  <div className="px-2.5 py-2 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-bold">{user.name}</p>
                    <p className="text-[11px] text-slate-500">{user.email}</p>
                  </div>
                  <button
                    onClick={() => {
                      setPresentationMode(!presentationMode);
                      setScenariosOpen(true);
                      setProfileOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-semibold text-brand bg-brand-light rounded-lg"
                  >
                    <Icons.Presentation className="w-4 h-4" />
                    {presentationMode ? 'Open 10 Presentation Scenarios' : 'Launch Presentation Mode'}
                  </button>
                  <div className="px-2.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Switch Demo Role
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-0.5">
                    {DEMO_USERS.map((du) => (
                      <button
                        key={du.id}
                        onClick={() => {
                          switchRole(du.role);
                          setProfileOpen(false);
                          navigate(ROLE_META[du.role].defaultRoute);
                        }}
                        className={cn(
                          'w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded-lg',
                          user.role === du.role ? 'bg-slate-100 dark:bg-slate-800 font-bold text-brand' : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                        )}
                      >
                        <span>{ROLE_META[du.role].label}</span>
                        <span className="text-[10px] text-slate-400">{du.avatarInitials}</span>
                      </button>
                    ))}
                  </div>
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-1">
                    <button
                      onClick={() => {
                        logout();
                        navigate('/login');
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg"
                    >
                      <Icons.LogOut className="w-3.5 h-3.5" /> Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main View */}
        <main className="flex-1 p-4 sm:p-6 pb-20 lg:pb-8 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>

        {/* Mobile Bottom Bar */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-around py-2 z-30 no-print">
          <button onClick={() => navigate(roleMeta.defaultRoute)} className="flex flex-col items-center text-[10px] text-slate-600">
            <Icons.LayoutDashboard className="w-4 h-4 text-brand" />
            <span>Home</span>
          </button>
          <button onClick={() => navigate('/distributors/pipeline')} className="flex flex-col items-center text-[10px] text-slate-600">
            <Icons.Building2 className="w-4 h-4" />
            <span>Distributors</span>
          </button>
          <button onClick={() => navigate('/sales/orders')} className="flex flex-col items-center text-[10px] text-slate-600">
            <Icons.ShoppingBag className="w-4 h-4" />
            <span>Orders</span>
          </button>
          <button onClick={() => navigate('/fan-club/inbox')} className="flex flex-col items-center text-[10px] text-slate-600">
            <Icons.MessageCircle className="w-4 h-4 text-[#25D366]" />
            <span>WhatsApp</span>
          </button>
          <button onClick={() => setMobileMenuOpen(true)} className="flex flex-col items-center text-[10px] text-slate-600">
            <Icons.Menu className="w-4 h-4" />
            <span>All Menus</span>
          </button>
        </nav>
      </div>

      {/* Global Search Ctrl+K Modal */}
      <Modal
        open={globalSearchOpen}
        onClose={() => setGlobalSearchOpen(false)}
        title="Global Enterprise Search"
        subtitle="Search across Customers, Distributors, Retailers, Products, Invoices, Orders, Fan Club & Modules"
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="relative">
            <Icons.Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              autoFocus
              type="text"
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Type e.g. GaN65, INV-, Dhaka Mobile, HGFC, TKT-..."
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand/30"
            />
          </div>

          {searchResults ? (
            <div className="space-y-3 max-h-96 overflow-y-auto text-xs">
              {searchResults.modules.length > 0 && (
                <div>
                  <p className="font-bold text-slate-400 uppercase text-[10px] mb-1">Modules</p>
                  {searchResults.modules.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => {
                        setGlobalSearchOpen(false);
                        navigate(m.path);
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-brand-light flex justify-between"
                    >
                      <span className="font-semibold">{m.label}</span>
                      <span className="text-slate-400">{m.group}</span>
                    </button>
                  ))}
                </div>
              )}
              {searchResults.distributors.length > 0 && (
                <div>
                  <p className="font-bold text-slate-400 uppercase text-[10px] mb-1">Distributors</p>
                  {searchResults.distributors.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => {
                        setGlobalSearchOpen(false);
                        navigate('/distributors/all');
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-slate-50 flex justify-between"
                    >
                      <span className="font-semibold">{d.businessName}</span>
                      <span className="text-slate-500">{d.distributorCode}</span>
                    </button>
                  ))}
                </div>
              )}
              {searchResults.products.length > 0 && (
                <div>
                  <p className="font-bold text-slate-400 uppercase text-[10px] mb-1">Products</p>
                  {searchResults.products.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setGlobalSearchOpen(false);
                        navigate('/products/catalogue');
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-slate-50 flex justify-between"
                    >
                      <span className="font-semibold">{p.name}</span>
                      <span className="text-brand font-bold">{formatBDT(p.sellingPrice)}</span>
                    </button>
                  ))}
                </div>
              )}
              {searchResults.invoices.length > 0 && (
                <div>
                  <p className="font-bold text-slate-400 uppercase text-[10px] mb-1">Invoices</p>
                  {searchResults.invoices.map((inv) => (
                    <button
                      key={inv.id}
                      onClick={() => {
                        setGlobalSearchOpen(false);
                        navigate('/sales/invoices');
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-slate-50 flex justify-between"
                    >
                      <span className="font-semibold">{inv.invoiceNo} — {inv.customerName}</span>
                      <span className="font-bold">{formatBDT(inv.grandTotal)}</span>
                    </button>
                  ))}
                </div>
              )}
              {searchResults.retailers.length > 0 && (
                <div>
                  <p className="font-bold text-slate-400 uppercase text-[10px] mb-1">Retailers</p>
                  {searchResults.retailers.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => {
                        setGlobalSearchOpen(false);
                        navigate('/retailers/all');
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-slate-50 flex justify-between"
                    >
                      <span className="font-semibold">{r.shopName}</span>
                      <span className="text-slate-500">{r.retailerCode}</span>
                    </button>
                  ))}
                </div>
              )}
              {searchResults.members.length > 0 && (
                <div>
                  <p className="font-bold text-slate-400 uppercase text-[10px] mb-1">Fan Club Members</p>
                  {searchResults.members.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => {
                        setGlobalSearchOpen(false);
                        navigate('/fan-club/members');
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-slate-50 flex justify-between"
                    >
                      <span className="font-semibold">{m.name}</span>
                      <span className="text-emerald-600 font-bold">{m.availablePoints} pts</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-400 text-center py-6">Enter at least 2 characters to search across the entire Halima Group database.</p>
          )}
        </div>
      </Modal>

      {/* Guided Presentation Mode Scenarios Modal */}
      <Modal
        open={scenariosOpen}
        onClose={() => setScenariosOpen(false)}
        title="Client Presentation Walkthrough — 10 Guided Scenarios"
        subtitle="Click any scenario to jump directly to the live working screen and role"
        maxWidth="max-w-3xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PRESENTATION_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              onClick={() => runScenario(sc)}
              className={cn(
                'text-left p-3.5 rounded-xl border transition-all hover:border-brand hover:bg-brand-light/40',
                activeScenarioId === sc.id ? 'border-brand bg-brand-light' : 'border-slate-200'
              )}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand">
                  Scenario {sc.id}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">
                  {ROLE_META[sc.role].label}
                </span>
              </div>
              <p className="text-xs font-bold text-[#172033]">{sc.title}</p>
              <p className="text-[11px] text-slate-500 mt-1">{sc.desc}</p>
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
