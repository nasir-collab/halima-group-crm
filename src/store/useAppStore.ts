import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DemoUser, UserRole } from '@/types';
import { DEMO_USERS } from '@/data/demoAccounts';

interface AppState {
  currentUser: DemoUser | null;
  loginAt: number | null;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  darkMode: boolean;
  selectedBranchId: string;
  selectedWarehouseId: string;
  selectedFinancialYear: string;
  language: 'en' | 'bn';
  presentationMode: boolean;
  activeScenarioId: number | null;
  globalSearchOpen: boolean;
  cart: { productId: string; qty: number }[];
  login: (user: DemoUser) => void;
  switchRole: (role: UserRole) => void;
  logout: () => void;
  toggleSidebar: () => void;
  setMobileMenuOpen: (open: boolean) => void;
  toggleDarkMode: () => void;
  setBranchId: (id: string) => void;
  setWarehouseId: (id: string) => void;
  setFinancialYear: (fy: string) => void;
  setLanguage: (lang: 'en' | 'bn') => void;
  setPresentationMode: (enabled: boolean) => void;
  setActiveScenarioId: (id: number | null) => void;
  setGlobalSearchOpen: (open: boolean) => void;
  addToCart: (productId: string, qty?: number) => void;
  updateCartQty: (productId: string, qty: number) => void;
  clearCart: () => void;
  isSessionValid: () => boolean;
}

const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      loginAt: null,
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      darkMode: false,
      selectedBranchId: 'ALL',
      selectedWarehouseId: 'ALL',
      selectedFinancialYear: 'FY 2026-2027',
      language: 'en',
      presentationMode: false,
      activeScenarioId: null,
      globalSearchOpen: false,
      cart: [],

      login: (user) =>
        set({
          currentUser: { ...user, lastLoginAt: new Date().toISOString() },
          loginAt: Date.now(),
        }),

      switchRole: (role) => {
        const found = DEMO_USERS.find((u) => u.role === role) || DEMO_USERS[0];
        set({
          currentUser: { ...found, lastLoginAt: new Date().toISOString() },
          loginAt: Date.now(),
        });
      },

      logout: () =>
        set({
          currentUser: null,
          loginAt: null,
          presentationMode: false,
          activeScenarioId: null,
        }),

      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
      toggleDarkMode: () =>
        set((s) => {
          const next = !s.darkMode;
          if (typeof document !== 'undefined') {
            document.documentElement.classList.toggle('dark', next);
          }
          return { darkMode: next };
        }),
      setBranchId: (id) => set({ selectedBranchId: id }),
      setWarehouseId: (id) => set({ selectedWarehouseId: id }),
      setFinancialYear: (fy) => set({ selectedFinancialYear: fy }),
      setLanguage: (lang) => set({ language: lang }),
      setPresentationMode: (enabled) => set({ presentationMode: enabled }),
      setActiveScenarioId: (id) => set({ activeScenarioId: id }),
      setGlobalSearchOpen: (open) => set({ globalSearchOpen: open }),

      addToCart: (productId, qty = 1) =>
        set((s) => {
          const existing = s.cart.find((c) => c.productId === productId);
          if (existing) {
            return {
              cart: s.cart.map((c) => (c.productId === productId ? { ...c, qty: c.qty + qty } : c)),
            };
          }
          return { cart: [...s.cart, { productId, qty }] };
        }),

      updateCartQty: (productId, qty) =>
        set((s) => ({
          cart: qty <= 0 ? s.cart.filter((c) => c.productId !== productId) : s.cart.map((c) => (c.productId === productId ? { ...c, qty } : c)),
        })),

      clearCart: () => set({ cart: [] }),

      isSessionValid: () => {
        const { currentUser, loginAt } = get();
        if (!currentUser || !loginAt) return false;
        return Date.now() - loginAt < TWELVE_HOURS_MS;
      },
    }),
    {
      name: 'halima-crm-prefs-v1',
      partialize: (state) => ({
        currentUser: state.currentUser,
        loginAt: state.loginAt,
        sidebarCollapsed: state.sidebarCollapsed,
        darkMode: state.darkMode,
        selectedBranchId: state.selectedBranchId,
        selectedWarehouseId: state.selectedWarehouseId,
        selectedFinancialYear: state.selectedFinancialYear,
        language: state.language,
        cart: state.cart,
      }),
    }
  )
);
