import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SWRConfig } from 'swr';
import { ensureSeeded } from '@/db/seedData';
import { useAppStore } from '@/store/useAppStore';
import { ROLE_META } from '@/data/demoAccounts';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/pages/LoginPage';
import { ExecutiveDashboard } from '@/pages/dashboards/ExecutiveDashboard';
import {
  DistributionDashboard,
  FanClubDashboard,
  FinanceDashboard,
  InventoryDashboard,
  SalesDashboard,
} from '@/pages/dashboards/RoleDashboards';
import { CustomersModule, LeadsModule, SuppliersModule } from '@/pages/crm/LeadsAndCustomers';
import { DistributorModule } from '@/pages/distributors/DistributorModule';
import { RetailerModule } from '@/pages/retailers/RetailerModule';
import { InventoryModule, ProductModule } from '@/pages/products/ProductInventoryModule';
import {
  InvoicesModule,
  PurchaseOrdersModule,
  QuotationsModule,
  ReturnsModule,
  SalesOrdersModule,
} from '@/pages/sales/SalesAndPurchaseModule';
import { FinanceModule } from '@/pages/finance/FinanceModule';
import {
  DeliveryModule,
  ExpenseModule,
  SalesTeamModule,
  SupportAndApprovalsModule,
} from '@/pages/operations/OperationsModule';
import { WhatsAppInboxPage } from '@/pages/fanclub/WhatsAppInboxPage';
import { ChatbotFlowBuilderPage, WhatsAppCampaignsPage } from '@/pages/fanclub/ChatbotAndCampaigns';
import { FanClubMembersModule, PromotionsModule, RewardsModule } from '@/pages/fanclub/LoyaltyAndPromotions';
import { ReportsModule } from '@/pages/reports/ReportsModule';
import { AdministrationModule, SettingsModule } from '@/pages/admin/AdminAndSettingsModule';
import {
  DistributorPortal,
  DriverPortal,
  RetailerPortal,
  SalespersonPortal,
  WhatsAppAgentPortal,
} from '@/pages/portals/RolePortals';

function ProtectedShell() {
  const { currentUser, isSessionValid } = useAppStore();
  if (!currentUser || !isSessionValid()) {
    return <Navigate to="/login" replace />;
  }
  return <AppLayout />;
}

export function App() {
  const [ready, setReady] = useState(false);
  const { currentUser, darkMode } = useAppStore();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    ensureSeeded().then(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F6FA] gap-4">
        <img src="/assets/brand/halima-logo-original.png" alt="Halima Group" className="h-14 w-auto animate-pulse" />
        <div className="text-xs font-bold text-slate-600">Initializing Halima Group Enterprise IndexedDB (14,000+ Demo Records)...</div>
        <div className="w-48 h-1.5 bg-slate-200 rounded-full overflow-hidden">
          <div className="h-full bg-[#ED1C24] w-2/3 animate-pulse rounded-full" />
        </div>
      </div>
    );
  }

  const defaultHome = currentUser ? ROLE_META[currentUser.role].defaultRoute : '/login';

  return (
    <SWRConfig value={{ dedupingInterval: 180000, revalidateOnFocus: false }}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<Navigate to={defaultHome} replace />} />

          <Route element={<ProtectedShell />}>
            {/* 01. DASHBOARD */}
            <Route path="/dashboard/executive" element={<ExecutiveDashboard />} />
            <Route path="/dashboard/sales" element={<SalesDashboard />} />
            <Route path="/dashboard/distribution" element={<DistributionDashboard />} />
            <Route path="/dashboard/finance" element={<FinanceDashboard />} />
            <Route path="/dashboard/inventory" element={<InventoryDashboard />} />
            <Route path="/dashboard/fan-club" element={<FanClubDashboard />} />

            {/* 02. LEAD MANAGEMENT */}
            <Route path="/leads/all" element={<LeadsModule mode="all" />} />
            <Route path="/leads/new" element={<LeadsModule mode="new" />} />
            <Route path="/leads/pipeline" element={<LeadsModule mode="pipeline" />} />
            <Route path="/leads/sources" element={<LeadsModule mode="sources" />} />
            <Route path="/leads/assignment" element={<LeadsModule mode="assignment" />} />
            <Route path="/leads/follow-ups" element={<LeadsModule mode="follow-ups" />} />
            <Route path="/leads/activities" element={<LeadsModule mode="activities" />} />
            <Route path="/leads/converted" element={<LeadsModule mode="converted" />} />
            <Route path="/leads/lost" element={<LeadsModule mode="lost" />} />

            {/* 03. CUSTOMER MANAGEMENT */}
            <Route path="/customers/all" element={<CustomersModule mode="all" />} />
            <Route path="/customers/new" element={<CustomersModule mode="new" />} />
            <Route path="/customers/groups" element={<CustomersModule mode="groups" />} />
            <Route path="/customers/ledger" element={<CustomersModule mode="ledger" />} />
            <Route path="/customers/credit-limits" element={<CustomersModule mode="credit-limits" />} />
            <Route path="/customers/outstanding" element={<CustomersModule mode="outstanding" />} />
            <Route path="/customers/blocked" element={<CustomersModule mode="blocked" />} />
            <Route path="/customers/statement" element={<CustomersModule mode="statement" />} />

            {/* 04. DISTRIBUTOR MANAGEMENT */}
            <Route path="/distributors/dashboard" element={<DistributionDashboard />} />
            <Route path="/distributors/all" element={<DistributorModule mode="all" />} />
            <Route path="/distributors/onboarding" element={<DistributorModule mode="onboarding" />} />
            <Route path="/distributors/applications" element={<DistributorModule mode="applications" />} />
            <Route path="/distributors/pipeline" element={<DistributorModule mode="pipeline" />} />
            <Route path="/distributors/kyc" element={<DistributorModule mode="kyc" />} />
            <Route path="/distributors/documents" element={<DistributorModule mode="documents" />} />
            <Route path="/distributors/approvals" element={<DistributorModule mode="approvals" />} />
            <Route path="/distributors/territory" element={<DistributorModule mode="territory" />} />
            <Route path="/distributors/mapping" element={<DistributorModule mode="mapping" />} />
            <Route path="/distributors/retailers" element={<RetailerModule mode="assignment" />} />
            <Route path="/distributors/orders" element={<SalesOrdersModule mode="list" />} />
            <Route path="/distributors/inventory" element={<InventoryModule mode="stock" />} />
            <Route path="/distributors/credit" element={<DistributorModule mode="credit" />} />
            <Route path="/distributors/targets" element={<DistributorModule mode="targets" />} />
            <Route path="/distributors/performance" element={<DistributorModule mode="performance" />} />
            <Route path="/distributors/ledger" element={<CustomersModule mode="ledger" />} />
            <Route path="/distributors/agreements" element={<DistributorModule mode="agreements" />} />
            <Route path="/distributors/suspended" element={<DistributorModule mode="suspended" />} />

            {/* 05. RETAILER MANAGEMENT */}
            <Route path="/retailers/dashboard" element={<RetailerModule mode="dashboard" />} />
            <Route path="/retailers/all" element={<RetailerModule mode="all" />} />
            <Route path="/retailers/onboarding" element={<RetailerModule mode="onboarding" />} />
            <Route path="/retailers/applications" element={<RetailerModule mode="applications" />} />
            <Route path="/retailers/pipeline" element={<RetailerModule mode="pipeline" />} />
            <Route path="/retailers/assignment" element={<RetailerModule mode="assignment" />} />
            <Route path="/retailers/verification" element={<RetailerModule mode="verification" />} />
            <Route path="/retailers/locations" element={<RetailerModule mode="locations" />} />
            <Route path="/retailers/orders" element={<SalesOrdersModule mode="list" />} />
            <Route path="/retailers/history" element={<RetailerModule mode="history" />} />
            <Route path="/retailers/loyalty" element={<RetailerModule mode="loyalty" />} />
            <Route path="/retailers/credit" element={<RetailerModule mode="credit" />} />
            <Route path="/retailers/inactive" element={<RetailerModule mode="inactive" />} />
            <Route path="/retailers/performance" element={<RetailerModule mode="performance" />} />

            {/* 06. SUPPLIER MANAGEMENT */}
            <Route path="/suppliers/all" element={<SuppliersModule mode="all" />} />
            <Route path="/suppliers/new" element={<SuppliersModule mode="new" />} />
            <Route path="/suppliers/categories" element={<SuppliersModule mode="categories" />} />
            <Route path="/suppliers/ledger" element={<SuppliersModule mode="ledger" />} />
            <Route path="/suppliers/payables" element={<SuppliersModule mode="payables" />} />
            <Route path="/suppliers/statement" element={<SuppliersModule mode="statement" />} />

            {/* 07. SALES MANAGEMENT */}
            <Route path="/sales/quotations" element={<QuotationsModule mode="list" />} />
            <Route path="/sales/quotations/new" element={<QuotationsModule mode="new" />} />
            <Route path="/sales/orders" element={<SalesOrdersModule mode="list" />} />
            <Route path="/sales/orders/new" element={<SalesOrdersModule mode="new" />} />
            <Route path="/sales/invoices" element={<InvoicesModule mode="all" />} />
            <Route path="/sales/invoices/new" element={<InvoicesModule mode="new" />} />
            <Route path="/sales/invoices/unpaid" element={<InvoicesModule mode="unpaid" />} />
            <Route path="/sales/invoices/overdue" element={<InvoicesModule mode="overdue" />} />
            <Route path="/sales/returns" element={<ReturnsModule kind="sales" />} />
            <Route path="/sales/credit-notes" element={<ReturnsModule kind="credit-notes" />} />
            <Route path="/sales/history" element={<InvoicesModule mode="history" />} />

            {/* 08. PURCHASE MANAGEMENT */}
            <Route path="/purchases/orders" element={<PurchaseOrdersModule mode="orders" />} />
            <Route path="/purchases/orders/new" element={<PurchaseOrdersModule mode="new" />} />
            <Route path="/purchases/goods-received" element={<PurchaseOrdersModule mode="received" />} />
            <Route path="/purchases/pending" element={<PurchaseOrdersModule mode="pending" />} />
            <Route path="/purchases/returns" element={<ReturnsModule kind="purchase" />} />
            <Route path="/purchases/debit-notes" element={<ReturnsModule kind="debit-notes" />} />
            <Route path="/purchases/history" element={<PurchaseOrdersModule mode="history" />} />

            {/* 09. PRODUCT MANAGEMENT */}
            <Route path="/products/catalogue" element={<ProductModule mode="catalogue" />} />
            <Route path="/products/new" element={<ProductModule mode="new" />} />
            <Route path="/products/categories" element={<ProductModule mode="categories" />} />
            <Route path="/products/brands" element={<ProductModule mode="brands" />} />
            <Route path="/products/variants" element={<ProductModule mode="variants" />} />
            <Route path="/products/uom" element={<ProductModule mode="uom" />} />
            <Route path="/products/price-lists" element={<ProductModule mode="price-lists" />} />
            <Route path="/products/distributor-pricing" element={<ProductModule mode="distributor-pricing" />} />
            <Route path="/products/retailer-pricing" element={<ProductModule mode="retailer-pricing" />} />
            <Route path="/products/barcodes" element={<ProductModule mode="barcodes" />} />

            {/* 10. INVENTORY MANAGEMENT */}
            <Route path="/inventory/overview" element={<InventoryDashboard />} />
            <Route path="/inventory/stock" element={<InventoryModule mode="stock" />} />
            <Route path="/inventory/warehouses" element={<InventoryModule mode="warehouses" />} />
            <Route path="/inventory/stock-in" element={<InventoryModule mode="stock-in" />} />
            <Route path="/inventory/stock-out" element={<InventoryModule mode="stock-out" />} />
            <Route path="/inventory/transfers" element={<InventoryModule mode="transfers" />} />
            <Route path="/inventory/adjustments" element={<InventoryModule mode="adjustments" />} />
            <Route path="/inventory/batches" element={<InventoryModule mode="batches" />} />
            <Route path="/inventory/expiry" element={<InventoryModule mode="expiry" />} />
            <Route path="/inventory/low-stock" element={<InventoryModule mode="low-stock" />} />
            <Route path="/inventory/damaged" element={<InventoryModule mode="damaged" />} />
            <Route path="/inventory/movements" element={<InventoryModule mode="movements" />} />
            <Route path="/inventory/valuation" element={<InventoryModule mode="valuation" />} />

            {/* 11. ACCOUNTS & FINANCE */}
            <Route path="/finance/overview" element={<FinanceDashboard />} />
            <Route path="/finance/payments-received" element={<FinanceModule mode="payments-received" />} />
            <Route path="/finance/payments-made" element={<FinanceModule mode="payments-made" />} />
            <Route path="/finance/receivable" element={<FinanceModule mode="receivable" />} />
            <Route path="/finance/payable" element={<FinanceModule mode="payable" />} />
            <Route path="/finance/customer-ledger" element={<CustomersModule mode="ledger" />} />
            <Route path="/finance/supplier-ledger" element={<SuppliersModule mode="ledger" />} />
            <Route path="/finance/cash-book" element={<FinanceModule mode="cash-book" />} />
            <Route path="/finance/bank-accounts" element={<FinanceModule mode="bank-accounts" />} />
            <Route path="/finance/cheques" element={<FinanceModule mode="cheques" />} />
            <Route path="/finance/credit-notes" element={<ReturnsModule kind="credit-notes" />} />
            <Route path="/finance/debit-notes" element={<ReturnsModule kind="debit-notes" />} />
            <Route path="/finance/statements" element={<ReportsModule reportType="profit-loss" />} />

            {/* 12. DELIVERY & LOGISTICS */}
            <Route path="/delivery/dashboard" element={<DeliveryModule mode="dashboard" />} />
            <Route path="/delivery/new" element={<DeliveryModule mode="new" />} />
            <Route path="/delivery/schedule" element={<DeliveryModule mode="schedule" />} />
            <Route path="/delivery/pending" element={<DeliveryModule mode="pending" />} />
            <Route path="/delivery/dispatched" element={<DeliveryModule mode="dispatched" />} />
            <Route path="/delivery/completed" element={<DeliveryModule mode="completed" />} />
            <Route path="/delivery/routes" element={<DeliveryModule mode="routes" />} />
            <Route path="/delivery/drivers" element={<DeliveryModule mode="drivers" />} />
            <Route path="/delivery/vehicles" element={<DeliveryModule mode="vehicles" />} />
            <Route path="/delivery/challans" element={<DeliveryModule mode="challans" />} />
            <Route path="/delivery/cash-collection" element={<DeliveryModule mode="cash" />} />
            <Route path="/delivery/failed" element={<DeliveryModule mode="failed" />} />
            <Route path="/delivery/tracking" element={<DeliveryModule mode="tracking" />} />

            {/* 13. EXPENSE MANAGEMENT */}
            <Route path="/expenses/dashboard" element={<ExpenseModule mode="dashboard" />} />
            <Route path="/expenses/all" element={<ExpenseModule mode="all" />} />
            <Route path="/expenses/new" element={<ExpenseModule mode="new" />} />
            <Route path="/expenses/categories" element={<ExpenseModule mode="categories" />} />
            <Route path="/expenses/budgets" element={<ExpenseModule mode="budgets" />} />
            <Route path="/expenses/approvals" element={<ExpenseModule mode="approvals" />} />
            <Route path="/expenses/reports" element={<ExpenseModule mode="reports" />} />

            {/* 14. SALES TEAM MANAGEMENT */}
            <Route path="/sales-team/dashboard" element={<SalesTeamModule mode="dashboard" />} />
            <Route path="/sales-team/all" element={<SalesTeamModule mode="all" />} />
            <Route path="/sales-team/territories" element={<SalesTeamModule mode="territories" />} />
            <Route path="/sales-team/targets" element={<SalesTeamModule mode="targets" />} />
            <Route path="/sales-team/visit-plans" element={<SalesTeamModule mode="visit-plans" />} />
            <Route path="/sales-team/field-tracking" element={<SalesTeamModule mode="field-tracking" />} />
            <Route path="/sales-team/attendance" element={<SalesTeamModule mode="attendance" />} />
            <Route path="/sales-team/customer-assignment" element={<SalesTeamModule mode="customer-assignment" />} />
            <Route path="/sales-team/performance" element={<SalesTeamModule mode="performance" />} />
            <Route path="/sales-team/commissions" element={<SalesTeamModule mode="commissions" />} />
            <Route path="/sales-team/payouts" element={<SalesTeamModule mode="payouts" />} />
            <Route path="/sales-team/incentives" element={<SalesTeamModule mode="incentives" />} />

            {/* 15. WHATSAPP FAN CLUB */}
            <Route path="/fan-club/dashboard" element={<FanClubDashboard />} />
            <Route path="/fan-club/inbox" element={<WhatsAppInboxPage />} />
            <Route path="/fan-club/members" element={<FanClubMembersModule mode="members" />} />
            <Route path="/fan-club/register" element={<FanClubMembersModule mode="register" />} />
            <Route path="/fan-club/tiers" element={<FanClubMembersModule mode="tiers" />} />
            <Route path="/fan-club/segmentation" element={<FanClubMembersModule mode="segmentation" />} />
            <Route path="/fan-club/points" element={<FanClubMembersModule mode="points" />} />
            <Route path="/fan-club/points-history" element={<FanClubMembersModule mode="points-history" />} />
            <Route path="/fan-club/rewards" element={<RewardsModule mode="catalogue" />} />
            <Route path="/fan-club/redemptions" element={<RewardsModule mode="redemptions" />} />
            <Route path="/fan-club/coupons" element={<RewardsModule mode="coupons" />} />
            <Route path="/fan-club/qr-registration" element={<FanClubMembersModule mode="qr" />} />
            <Route path="/fan-club/referrals" element={<FanClubMembersModule mode="referrals" />} />
            <Route path="/fan-club/campaigns" element={<WhatsAppCampaignsPage />} />
            <Route path="/fan-club/broadcast" element={<WhatsAppCampaignsPage />} />
            <Route path="/fan-club/templates" element={<WhatsAppCampaignsPage />} />
            <Route path="/fan-club/chatbot-flow" element={<ChatbotFlowBuilderPage />} />
            <Route path="/fan-club/automated-responses" element={<ChatbotFlowBuilderPage />} />
            <Route path="/fan-club/surveys" element={<WhatsAppCampaignsPage />} />
            <Route path="/fan-club/analytics" element={<FanClubDashboard />} />
            <Route path="/fan-club/opt-management" element={<FanClubMembersModule mode="opt" />} />
            <Route path="/fan-club/api-settings" element={<SettingsModule section="whatsapp" />} />

            {/* 16. OFFERS & PROMOTIONS */}
            <Route path="/promotions/active" element={<PromotionsModule mode="active" />} />
            <Route path="/promotions/new" element={<PromotionsModule mode="new" />} />
            <Route path="/promotions/discount-rules" element={<PromotionsModule mode="discount-rules" />} />
            <Route path="/promotions/distributor-schemes" element={<PromotionsModule mode="distributor-schemes" />} />
            <Route path="/promotions/retailer-schemes" element={<PromotionsModule mode="retailer-schemes" />} />
            <Route path="/promotions/volume-discounts" element={<PromotionsModule mode="volume-discounts" />} />
            <Route path="/promotions/buy-x-get-y" element={<PromotionsModule mode="buy-x-get-y" />} />
            <Route path="/promotions/cashback" element={<PromotionsModule mode="cashback" />} />
            <Route path="/promotions/coupons" element={<PromotionsModule mode="coupons" />} />
            <Route path="/promotions/festivals" element={<PromotionsModule mode="festivals" />} />
            <Route path="/promotions/performance" element={<PromotionsModule mode="performance" />} />

            {/* 17. CUSTOMER SUPPORT */}
            <Route path="/support/dashboard" element={<SupportAndApprovalsModule area="support" />} />
            <Route path="/support/tickets" element={<SupportAndApprovalsModule area="support" />} />
            <Route path="/support/tickets/new" element={<SupportAndApprovalsModule area="support" />} />
            <Route path="/support/complaints" element={<SupportAndApprovalsModule area="support" />} />
            <Route path="/support/warranty" element={<SupportAndApprovalsModule area="support" filterType="warranty" />} />
            <Route path="/support/warranty-registration" element={<SupportAndApprovalsModule area="support" filterType="warranty" />} />
            <Route path="/support/replacements" element={<SupportAndApprovalsModule area="support" />} />
            <Route path="/support/service-history" element={<SupportAndApprovalsModule area="support" />} />
            <Route path="/support/escalations" element={<SupportAndApprovalsModule area="support" filterType="escalations" />} />
            <Route path="/support/feedback" element={<SupportAndApprovalsModule area="support" />} />

            {/* 18. APPROVAL CENTER */}
            <Route path="/approvals/my-approvals" element={<SupportAndApprovalsModule area="approvals" filterType="ALL" />} />
            <Route path="/approvals/distributors" element={<SupportAndApprovalsModule area="approvals" filterType="Distributor Approval" />} />
            <Route path="/approvals/retailers" element={<SupportAndApprovalsModule area="approvals" filterType="Retailer Approval" />} />
            <Route path="/approvals/credit-limits" element={<SupportAndApprovalsModule area="approvals" filterType="Credit Limit" />} />
            <Route path="/approvals/sales-returns" element={<SupportAndApprovalsModule area="approvals" filterType="Sales Return" />} />
            <Route path="/approvals/purchase-returns" element={<SupportAndApprovalsModule area="approvals" filterType="Purchase Return" />} />
            <Route path="/approvals/stock-adjustments" element={<SupportAndApprovalsModule area="approvals" filterType="Stock Adjustment" />} />
            <Route path="/approvals/expenses" element={<SupportAndApprovalsModule area="approvals" filterType="Expense Approval" />} />
            <Route path="/approvals/discounts" element={<SupportAndApprovalsModule area="approvals" filterType="Discount Approval" />} />
            <Route path="/approvals/approved" element={<SupportAndApprovalsModule area="approvals" filterType="Approved" />} />
            <Route path="/approvals/rejected" element={<SupportAndApprovalsModule area="approvals" filterType="Rejected" />} />
            <Route path="/approvals/history" element={<SupportAndApprovalsModule area="approvals" filterType="ALL" />} />

            {/* 19. REPORTS & ANALYTICS */}
            <Route path="/reports/:reportType" element={<ReportRouteWrapper />} />

            {/* 20. ADMINISTRATION */}
            <Route path="/admin/:section" element={<AdminRouteWrapper />} />

            {/* 21. SETTINGS */}
            <Route path="/settings/:section" element={<SettingsRouteWrapper />} />

            {/* DEDICATED PARTNER & FIELD PORTALS */}
            <Route path="/portal/distributor" element={<DistributorPortal section="dashboard" />} />
            <Route path="/portal/distributor/:section" element={<DistributorPortalWrapper />} />
            <Route path="/portal/retailer" element={<RetailerPortal section="dashboard" />} />
            <Route path="/portal/retailer/:section" element={<RetailerPortalWrapper />} />
            <Route path="/portal/driver" element={<DriverPortal />} />
            <Route path="/portal/driver/:section" element={<DriverPortal />} />
            <Route path="/portal/salesperson" element={<SalespersonPortal />} />
            <Route path="/portal/whatsapp-agent" element={<WhatsAppAgentPortal />} />

            <Route path="*" element={<Navigate to={defaultHome} replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </SWRConfig>
  );
}

import { useParams } from 'react-router-dom';
function ReportRouteWrapper() {
  const { reportType } = useParams();
  return <ReportsModule reportType={reportType} />;
}
function AdminRouteWrapper() {
  const { section } = useParams();
  return <AdministrationModule section={section} />;
}
function SettingsRouteWrapper() {
  const { section } = useParams();
  return <SettingsModule section={section} />;
}
function DistributorPortalWrapper() {
  const { section } = useParams();
  return <DistributorPortal section={section} />;
}
function RetailerPortalWrapper() {
  const { section } = useParams();
  return <RetailerPortal section={section} />;
}

export default App;
